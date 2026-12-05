import 'dotenv/config'
import { pathToFileURL } from 'node:url'

const loopback = new Set(['localhost', '127.0.0.1', '[::1]'])

export function webConfig(env = process.env) {
  const port = Number(env.PORT || 3100)
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT must be between 1 and 65535.')
  const origin = new URL(env.APP_ORIGIN || 'http://localhost:' + port)
  if (!['http:', 'https:'].includes(origin.protocol) || origin.href !== origin.origin + '/') {
    throw new Error('APP_ORIGIN must be an HTTP(S) origin, for example http://localhost:3100.')
  }
  const secure = env.COOKIE_SECURE === 'true'
  if (secure && origin.protocol !== 'https:') throw new Error('COOKIE_SECURE=true requires an HTTPS APP_ORIGIN.')
  const host = env.HOST || '127.0.0.1'
  const probeHost = host === '0.0.0.0' ? '127.0.0.1' : host === '::' ? '[::1]' : host.includes(':') ? '[' + host + ']' : host
  const localUrl = 'http://' + probeHost + ':' + port
  return { port, host, origin, secure, localUrl }
}

export function allowsOrigin(value, host, configured) {
  if (value === configured.origin) return true
  try {
    const candidate = new URL(value)
    return value === candidate.origin && candidate.host === host &&
      candidate.protocol === 'http:' && configured.protocol === 'http:' &&
      candidate.port === configured.port && loopback.has(candidate.hostname) && loopback.has(configured.hostname)
  } catch {
    return false
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const command = process.argv[2]
  if (command === 'web') {
    const { port, localUrl, origin } = webConfig()
    console.log(JSON.stringify({ port, url: localUrl, origin: origin.origin }))
  } else if (command === 'database-target') {
    const url = new URL(process.env.DATABASE_ADMIN_URL || 'invalid:')
    if (!['postgres:', 'postgresql:'].includes(url.protocol) || !url.hostname) throw new Error('Set DATABASE_ADMIN_URL in .env.')
    console.log(url.hostname + ':' + (url.port || 5432) + url.pathname)
  } else {
    throw new Error('Choose web or database-target.')
  }
}
