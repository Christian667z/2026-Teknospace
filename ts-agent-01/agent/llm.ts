/**
 * [TSA:FICHIER] llm.ts
 * RÔLE      : Client LLM sobre pour TS-Agent 01 supportant un fournisseur compatible OpenAI (fetch) et Gemini (@google/genai) selon les variables d'environnement.
 * MODIFIER SI : « je veux changer de fournisseur LLM, de modèle de secours ou le délai d'attente » → éditer les constantes [TSA:EDIT-HERE].
 * DÉPEND DE : @google/genai
 */
import type { Content, FunctionDeclaration, Part } from '@google/genai'
import {
  createGeminiClient,
  FAST_GEMINI_MODEL,
  isGeminiConfigured,
  loadGenAiSdk,
  resolveGeminiModel,
  resolveThinkingLevel,
} from '../../server/gemini.js'

// [TSA:EDIT-HERE] Délai maximal (ms) d'un appel LLM avant interruption propre.
const LLM_TIMEOUT_MS = 28_000

export interface ToolDefinitionSpec {
  name: string
  description: string
  parameters: Record<string, unknown>
}

export interface LlmToolCall {
  id: string
  name: string
  args: Record<string, unknown>
}

export type LlmMessage =
  | { role: 'user'; content: string }
  | { role: 'assistant'; content: string; toolCalls?: LlmToolCall[]; rawParts?: unknown[] }
  | { role: 'tool'; toolCallId: string; name: string; content: string }

export interface LlmTurnInput {
  systemPrompt: string
  messages: LlmMessage[]
  tools: ToolDefinitionSpec[]
  model: string
  maxTokens: number
  signal?: AbortSignal
}

export interface LlmTurnOutput {
  text: string
  toolCalls: LlmToolCall[]
  rawParts?: unknown[]
  provider: string
  modelUsed: string
}

export type LlmAdapter = (input: LlmTurnInput) => Promise<LlmTurnOutput>

// Détermine quel fournisseur est actif uniquement à partir des variables d'environnement serveur.
export function resolveLlmProvider(): 'openai' | 'gemini' | 'none' {
  const forced = String(process.env.LLM_PROVIDER || 'auto').trim().toLowerCase()
  const hasOpenAi = Boolean(String(process.env.LLM_API_KEY || '').trim())
  const hasGemini = isGeminiConfigured()

  if (forced === 'openai' && hasOpenAi) return 'openai'
  if (forced === 'gemini' && hasGemini) return 'gemini'
  if (hasOpenAi) return 'openai'
  if (hasGemini) return 'gemini'
  return 'none'
}

// Exécute un tour de conversation auprès d'une API compatible OpenAI (OpenAI, Mistral, Groq, OpenRouter, vLLM, etc.).
async function callOpenAiCompatible(input: LlmTurnInput): Promise<LlmTurnOutput> {
  const apiKey = String(process.env.LLM_API_KEY || '').trim()
  const baseUrl = String(process.env.LLM_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, '')
  const model = String(process.env.LLM_MODEL || input.model || 'gpt-4o-mini').trim()

  const messagesPayload: Array<Record<string, unknown>> = [{ role: 'system', content: input.systemPrompt }]
  for (const msg of input.messages) {
    if (msg.role === 'user') {
      messagesPayload.push({ role: 'user', content: msg.content })
    } else if (msg.role === 'assistant') {
      const base: Record<string, unknown> = { role: 'assistant', content: msg.content || '' }
      if (msg.toolCalls && msg.toolCalls.length > 0) {
        base.tool_calls = msg.toolCalls.map((call) => ({
          id: call.id,
          type: 'function',
          function: {
            name: call.name,
            arguments: JSON.stringify(call.args || {}),
          },
        }))
      }
      messagesPayload.push(base)
    } else if (msg.role === 'tool') {
      messagesPayload.push({
        role: 'tool',
        tool_call_id: msg.toolCallId,
        content: msg.content,
      })
    }
  }

  const toolsPayload = input.tools.map((tool) => ({
    type: 'function',
    function: {
      name: tool.name,
      description: tool.description,
      parameters: tool.parameters,
    },
  }))

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), LLM_TIMEOUT_MS)
  const onParentAbort = () => controller.abort()
  input.signal?.addEventListener('abort', onParentAbort, { once: true })

  try {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: messagesPayload,
        tools: toolsPayload.length > 0 ? toolsPayload : undefined,
        tool_choice: toolsPayload.length > 0 ? 'auto' : undefined,
        max_tokens: input.maxTokens,
        temperature: 0.55,
      }),
      signal: controller.signal,
    })

    if (!response.ok) {
      const errText = await response.text().catch(() => '')
      throw new Error(`Erreur fournisseur LLM (${response.status}) : ${errText.slice(0, 160)}`)
    }

    const data = (await response.json()) as {
      choices?: Array<{
        message?: {
          content?: string | null
          tool_calls?: Array<{
            id?: string
            function?: { name?: string; arguments?: string }
          }>
        }
      }>
    }

    const choiceMsg = data.choices?.[0]?.message
    const toolCalls: LlmToolCall[] = []
    for (const call of choiceMsg?.tool_calls || []) {
      const name = call.function?.name || ''
      if (!name) continue
      let parsedArgs: Record<string, unknown> = {}
      try {
        parsedArgs = call.function?.arguments ? (JSON.parse(call.function.arguments) as Record<string, unknown>) : {}
      } catch {
        parsedArgs = {}
      }
      toolCalls.push({
        id: call.id || `tc_${toolCalls.length + 1}`,
        name,
        args: parsedArgs,
      })
    }

    return {
      text: String(choiceMsg?.content || '').trim(),
      toolCalls,
      provider: 'openai-compatible',
      modelUsed: model,
    }
  } finally {
    clearTimeout(timer)
    input.signal?.removeEventListener('abort', onParentAbort)
  }
}

// Exécute un tour via le SDK @google/genai (chargé paresseusement pour économiser ~21 Mo de RAM hors appels Gemini).
async function callGeminiSdk(input: LlmTurnInput): Promise<LlmTurnOutput> {
  const [{ ThinkingLevel }, ai] = await Promise.all([loadGenAiSdk(), createGeminiClient()])
  const primaryModel = resolveGeminiModel(input.model)

  const contents: Content[] = []
  for (const msg of input.messages) {
    if (msg.role === 'user') {
      contents.push({ role: 'user', parts: [{ text: msg.content }] })
    } else if (msg.role === 'assistant') {
      if (Array.isArray(msg.rawParts) && msg.rawParts.length > 0) {
        contents.push({ role: 'model', parts: msg.rawParts as Part[] })
      } else {
        const parts: Part[] = []
        if (msg.content) parts.push({ text: msg.content })
        if (msg.toolCalls) {
          for (const call of msg.toolCalls) {
            parts.push({ functionCall: { name: call.name, args: call.args } })
          }
        }
        if (parts.length > 0) contents.push({ role: 'model', parts })
      }
    } else if (msg.role === 'tool') {
      let parsedResponse: Record<string, unknown> = { data: msg.content }
      try {
        parsedResponse = JSON.parse(msg.content) as Record<string, unknown>
      } catch {
        parsedResponse = { data: msg.content }
      }
      const part: Part = {
        functionResponse: {
          name: msg.name,
          response: parsedResponse,
        },
      }
      const last = contents[contents.length - 1]
      if (last && last.role === 'user' && last.parts?.every((p) => Boolean((p as Part).functionResponse))) {
        last.parts.push(part)
      } else {
        contents.push({ role: 'user', parts: [part] })
      }
    }
  }

  const functionDeclarations: FunctionDeclaration[] = input.tools.map((tool) => ({
    name: tool.name,
    description: tool.description,
    parametersJsonSchema: tool.parameters,
  }))

  const runOnce = async (targetModel: string, timeoutMs: number): Promise<LlmTurnOutput> => {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)
    const onParentAbort = () => controller.abort()
    input.signal?.addEventListener('abort', onParentAbort, { once: true })

    const thinkingLevel = resolveThinkingLevel(targetModel, ThinkingLevel)

    try {
      const response = await ai.models.generateContent({
        model: targetModel,
        contents,
        config: {
          systemInstruction: input.systemPrompt,
          maxOutputTokens: input.maxTokens,
          ...(thinkingLevel ? { thinkingConfig: { thinkingLevel } } : {}),
          abortSignal: controller.signal,
          ...(functionDeclarations.length > 0 ? { tools: [{ functionDeclarations }] } : {}),
        },
      })

      const parts = response.candidates?.[0]?.content?.parts || []
      const toolCalls: LlmToolCall[] = (response.functionCalls || []).map((call, idx) => ({
        id: call.id || `gem_${idx + 1}`,
        name: String(call.name || ''),
        args: (call.args as Record<string, unknown>) || {},
      }))

      const textFromParts = parts
        .map((p) => (typeof (p as { text?: string }).text === 'string' ? (p as { text: string }).text : ''))
        .join('')
        .trim()

      return {
        text: textFromParts || String(response.text || '').trim(),
        toolCalls: toolCalls.filter((c) => Boolean(c.name)),
        ...(parts.length > 0 ? { rawParts: parts } : {}),
        provider: 'gemini',
        modelUsed: targetModel,
      }
    } finally {
      clearTimeout(timer)
      input.signal?.removeEventListener('abort', onParentAbort)
    }
  }

  try {
    const primaryTimeout = primaryModel === FAST_GEMINI_MODEL ? LLM_TIMEOUT_MS : 12_000
    return await runOnce(primaryModel, primaryTimeout)
  } catch (err) {
    if (input.signal?.aborted || primaryModel === FAST_GEMINI_MODEL) {
      throw err
    }
    const status = Number((err as { status?: unknown })?.status || 0)
    const msg = err instanceof Error ? err.message : ''
    const isTransient =
      (err instanceof Error && err.name === 'AbortError') ||
      status === 503 ||
      status === 429 ||
      /UNAVAILABLE|RESOURCE_EXHAUSTED|503|429|aborted|timeout|high demand/i.test(msg)
    if (!isTransient) {
      throw err
    }
    return runOnce(FAST_GEMINI_MODEL, LLM_TIMEOUT_MS)
  }
}

// Point d'entrée unique d'appel au modèle côté serveur.
export async function callLlmTurn(input: LlmTurnInput, customAdapter?: LlmAdapter): Promise<LlmTurnOutput> {
  if (customAdapter) {
    return customAdapter(input)
  }
  const provider = resolveLlmProvider()
  if (provider === 'openai') {
    return callOpenAiCompatible(input)
  }
  if (provider === 'gemini') {
    return callGeminiSdk(input)
  }
  throw new Error('NO_LLM_CONFIGURED')
}
