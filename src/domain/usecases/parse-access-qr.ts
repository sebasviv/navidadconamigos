const ACCESS_QR_PREFIX = 'ROOFTOP:'
const ACCESS_TOKEN_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export function parseAccessQr(value: string): string | null {
  if (!value.startsWith(ACCESS_QR_PREFIX)) return null

  const accessToken = value.slice(ACCESS_QR_PREFIX.length)
  return ACCESS_TOKEN_PATTERN.test(accessToken) ? accessToken.toLowerCase() : null
}
