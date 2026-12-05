/**
 * [TSA:FICHIER] agent.js
 * RÔLE      : Passerelle serverless Vercel/Node qui délègue /api/agent vers ts-agent-01/api/agent.ts.
 * MODIFIER SI : « je veux déplacer le point d'entrée backend de TS-Agent 01 » → mettre à jour le chemin importé ci-dessous.
 * DÉPEND DE : ../ts-agent-01/api/agent.ts
 */
import agentHandler from '../ts-agent-01/api/agent.ts'

export default agentHandler
