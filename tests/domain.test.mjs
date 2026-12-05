import { describe, expect, it } from 'vitest'
import { checkout, productInput, quoteFor } from '../server/domain.mjs'

const first = { id: 1, sku: 'A1', name: 'Shirt', size: 'M', color: 'Black', condition: 'Good', price: 12345, stock: 1, status: 'published' }
const second = { ...first, id: 2, stock: 3, price: 2345 }

describe('stock and quotes', () => {
  it('calculates integer totals and normalizes order independent of cart ordering', () => {
    const lines = [{ id: 2, quantity: 3 }, { id: 1, quantity: 1 }]
    const result = quoteFor(lines, [first, second])
    expect(result.total).toBe(19380)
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
  it('requires confirmation for an initial quantity above one', () => {
    const input = { sku: 'DEMO', name: 'Shirt', category_id: 1, size: 'M', color: 'Black', condition: 'Good', description: 'Sample', flaws: 'None', price: 999, stock: 2, status: 'draft' }
    expect(productInput.safeParse(input).success).toBe(false)
    expect(productInput.safeParse({ ...input, identical: 'yes' }).success).toBe(true)
  })
})
