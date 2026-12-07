import { contactInput, fieldErrors, inventoryInput } from '../shared/validation.mjs'
import { allowsOrigin, webConfig } from '../server/local-config.mjs'
import { describe, expect, it } from 'vitest'
import { checkout, lineItems, productInput, quoteFor } from '../server/domain.mjs'

const first = { id: 1, sku: 'A1', name: 'Shirt', size: 'M', color: 'Black', condition: 'Good', price: 12345, stock: 1, status: 'published' }
const second = { ...first, id: 2, stock: 3, price: 2345 }

describe('stock and quotes', () => {
  it('calculates integer totals and normalizes order independent of cart ordering', () => {
    const lines = [{ id: 2, quantity: 1 }, { id: 1, quantity: 1 }]
    const result = quoteFor(lines, [first, second])
    expect(result.total).toBe(14690)
    expect(result.quote).toBe(quoteFor([...lines].reverse(), [second, first]).quote)
    expect(result.quote).not.toBe(quoteFor(lines, [{ ...first, price: 12300 }, second]).quote)
  })
  it.each([undefined, { ...first, stock: 0 }, { ...first, status: 'archived' }])('rejects missing, inactive, or exhausted items', product => {
    expect(() => quoteFor([{ id: 1, quantity: 1 }], product ? [product] : [])).toThrow(/stock|unavailable/)
  })
  it('rejects duplicate lines and requires checkout acknowledgement', () => {
    const input = { quote: 'a'.repeat(64), contact: 'Test', phone: '09171234567', key: crypto.randomUUID() }
    expect(checkout.safeParse({ ...input, acknowledged: false, lines: [{ id: 1, quantity: 1 }] }).success).toBe(false)
    expect(checkout.safeParse({ ...input, acknowledged: true, lines: [{ id: 1, quantity: 1 }, { id: 1, quantity: 1 }] }).success).toBe(false)
  })
})

describe('single-piece listings', () => {
  const input = { sku: 'DEMO', name: 'Shirt', category_id: 1, size: 'M', color: 'Black', condition: 'Good', description: 'Sample', flaws: 'None', price: 999, status: 'draft' }
  it.each([undefined, 1, '1'])('accepts a new listing with stock %s', stock => {
    expect(productInput.safeParse({ ...input, stock }).success).toBe(true)
  })
  it.each([0, 2, '2', 1000])('rejects initial stock %s, even when pieces are claimed identical', stock => {
    const result = productInput.safeParse({ ...input, stock, identical: 'yes' })
    expect(result.success).toBe(false)
    expect(fieldErrors(result.error).stock).toMatch(/one garment/)
  })
  it('rejects more than one unit of a listing while allowing distinct listings', () => {
    expect(lineItems.safeParse([{ id: 1, quantity: 1 }, { id: 2, quantity: 1 }]).success).toBe(true)
    expect(lineItems.safeParse([{ id: 1, quantity: 2 }]).success).toBe(false)
    expect(lineItems.safeParse([{ id: 1, quantity: 0 }]).success).toBe(false)
  })
  it('caps inventory adjustments at adding one piece', () => {
    expect(inventoryInput.safeParse({ delta: 1 }).success).toBe(true)
    expect(inventoryInput.safeParse({ delta: -3 }).success).toBe(true)
    expect(inventoryInput.safeParse({ delta: 2 }).success).toBe(false)
  })
})

describe('local web configuration', () => {
  it('uses the built server port by default and accepts same-port loopback aliases', () => {
    const { origin } = webConfig({ PORT: '3110' })
    expect(origin.origin).toBe('http://localhost:3110')
    expect(allowsOrigin('http://127.0.0.1:3110', '127.0.0.1:3110', origin)).toBe(true)
    expect(allowsOrigin('http://127.0.0.1:3110', 'localhost:3110', origin)).toBe(false)
    expect(allowsOrigin('http://localhost:5173', 'localhost:5173', origin)).toBe(false)
    expect(allowsOrigin('http://foreign.test:3110', 'foreign.test:3110', origin)).toBe(false)
    expect(allowsOrigin(null, 'localhost:3110', origin)).toBe(false)
  })
  it('preserves the explicitly configured development origin and requires HTTPS for secure cookies', () => {
    const { origin } = webConfig({ APP_ORIGIN: 'http://localhost:5173' })
    expect(allowsOrigin('http://localhost:5173', 'localhost:5173', origin)).toBe(true)
    expect(allowsOrigin('http://localhost:3100', 'localhost:3100', origin)).toBe(false)
    expect(() => webConfig({ COOKIE_SECURE: 'true' })).toThrow(/HTTPS/)
  })
})

describe('pickup contact validation', () => {
  it.each(['09171234567', '+639171234567', '+63 917 123 4567'])('normalizes %s', phone => {
    expect(contactInput.parse({ contact: ' Demo Buyer ', phone }).phone).toBe('+639171234567')
  })
  it.each(['12345', '+12025550123', '0917', '0987654321a'])('rejects %s with readable field feedback', phone => {
    const result = contactInput.safeParse({ contact: 'Demo Buyer', phone })
    expect(result.success).toBe(false)
    expect(fieldErrors(result.error).phone).toMatch(/Philippine mobile number/)
  })
})
