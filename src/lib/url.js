/* Validation stricte d'URL côté interface pour empêcher les liens javascript:, data: ou // */

function hasControlChars(str) {
  for (let i = 0; i < str.length; i += 1) {
    const code = str.charCodeAt(i)
    if (code < 0x20 || code === 0x7f) return true
  }
  return false
}

export function safeHttpUrl(rawUrl, { allowRelative = false } = {}) {
  const value = String(rawUrl || '').trim()
  if (!value || value.length > 1000) return ''
  if (hasControlChars(value)) return ''
  if (allowRelative && value.startsWith('/') && !value.startsWith('//')) {
    return value
  }
  if (/\s/.test(value)) return ''
  try {
    const parsed = new URL(value)
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString()
    }
    return ''
  } catch {
    return ''
  }
}

export default safeHttpUrl
