import { z } from 'zod'

export const text = (max, label = 'This field') => z.string().trim().max(max, label + ' must have ' + max + ' characters or fewer.')
export const required = (max, label = 'This field') => text(max, label).min(1, 'Enter ' + label.toLowerCase() + '.')

const email = z.string().trim().max(254, 'Enter an email address with 254 characters or fewer.')
  .pipe(z.email('Enter a valid email address.')).transform(value => value.toLowerCase())
const password = z.string().min(1, 'Enter your password.')
  .refine(value => new TextEncoder().encode(value).length <= 72, 'Use a password of 72 UTF-8 bytes or fewer.')
export const signInInput = z.object({ email, password })
export const newAccountInput = signInInput.extend({
  name: required(100, 'Your name'),
  password: password.refine(value => value.length >= 10, 'Use at least 10 characters.')
})
export const profileInput = z.object({ name: required(100, 'Your name') })
export const categoryInput = z.object({ name: required(60, 'A category name') })

export const contactInput = z.object({
  contact: required(120, 'A pickup contact name'),
  phone: z.string().trim().max(24, 'Enter a Philippine mobile number.')
    .transform(value => value.replace(/[ -]/g, ''))
    .refine(value => /^(?:09\d{9}|\+639\d{9})$/.test(value), 'Enter a Philippine mobile number such as 09171234567 or +639171234567.')
    .transform(value => value.startsWith('0') ? '+63' + value.slice(1) : value),
  notes: text(500, 'Pickup notes').default('')
})

export const conditions = ['Like new','Very good','Good','Fair']
export const orderStatuses = ['pending','confirmed','preparing','ready_for_pickup','completed','cancelled','rejected','expired']
export const pickupCodeInput = z.object({
  code: z.string().trim().toUpperCase().regex(/^[A-F0-9]{24}$/, 'Enter the 24-character pickup code shown on the customer receipt.')
})
export const reportInput = z.object({
  from: z.iso.date('Enter a valid start date.').optional(),
  through: z.iso.date('Enter a valid end date.').optional(),
  status: z.enum(orderStatuses).optional()
}).refine(value => !value.from || !value.through || value.from <= value.through, {
  path: ['through'], message: 'The end date must be on or after the start date.'
})

export const inventoryInput = z.object({
  delta: z.number('Enter a whole number.').int('Enter a whole number.').min(-1000, 'Enter an adjustment from −1000 to 1000.').max(1000, 'Enter an adjustment from −1000 to 1000.'),
  identical: z.boolean()
})
export const centavosInput = z.number().int().min(1, 'Enter a price of at least ₱0.01.').max(10000000, 'Enter a price of ₱100,000 or less.')
export const productInput = z.object({
  sku: required(40, 'An item SKU'), name: required(120, 'A garment name'),
  category_id: z.coerce.number().int().positive('Select a category.').max(2147483647),
  brand: text(80, 'Brand').default(''), size: required(40, 'The actual size'), color: required(40, 'A color'),
  condition: z.enum(conditions), measurements: text(250, 'Measurements').default(''),
  description: required(1000, 'A description'), flaws: required(500, 'A note about imperfections'),
  price: z.coerce.number().pipe(centavosInput),
  stock: z.union([z.number(), z.string().trim().min(1, 'Enter the initial quantity.')]).pipe(
    z.coerce.number().int('Enter a whole number.').min(0, 'Enter a quantity of zero or more.').max(1000, 'Enter a quantity of 1000 or less.')
  ),
  identical: z.enum(['yes','no']).default('no'),
  status: z.enum(['draft','published','archived'])
}).refine(value => value.stock <= 1 || value.identical === 'yes', { path: ['identical'], message: 'Confirm that the pieces are identical.' })

export function fieldErrors(error) {
  /** @type {Record<string, string>} */
  const fields = {}
  for (const issue of error.issues) {
    const field = issue.path[0]
    if (typeof field !== 'string' || Object.hasOwn(fields, field)) continue
    const message = /^(Invalid (input|option|string|value)|Too (small|big))/.test(issue.message)
      ? 'Check this value.' : issue.message
    Object.defineProperty(fields, field, { value: message, enumerable: true })
  }
  return fields
}
