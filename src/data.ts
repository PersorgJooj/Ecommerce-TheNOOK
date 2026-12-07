import { useCallback, useEffect, useState } from 'react'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type User = { id: string; email: string; name: string; role: 'owner' | 'customer' }
export type Category = { id: number; name: string }
export type Product = {
  id: number; sku: string; name: string; category_id: number; category: string; brand: string;
  size: string; color: string; condition: string; measurements: string; description: string;
  flaws: string; price: number; stock: number; physical_stock: number; reserved_stock: number; front: string; back: string; details: string[];
  status: 'draft' | 'published' | 'archived'
}
export type Line = { id: number; quantity: number }
export type Item = Line & Pick<Product, 'sku' | 'name' | 'size' | 'color' | 'condition' | 'price'>
export type Order = {
  id: string; total: number; status: string; created_at: string; contact: string; phone: string;
  notes: string; code?: string; legacy_stock_deducted: boolean; reservation_expires_at: string | null;
  simulated_payment_acknowledged_at: string | null; simulated_payment_confirmed_at: string | null; pickup_location: string; items: Item[]
}
export type Quote = { rows: Item[]; total: number; quote: string }
export const pesos = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', minimumFractionDigits: 0, maximumFractionDigits: 2 })
export const money = (centavos: number) => pesos.format(centavos / 100)
export const statusName = (status: string) => status.replaceAll('_', ' ')
export const date = (value: string) => new Intl.DateTimeFormat('en-PH', { dateStyle: 'medium' }).format(new Date(value))
export function labelStock(stock: number, reserved = 0) {
  if (stock === 0) return reserved ? 'Temporarily reserved' : 'Sold out'
  return stock === 1 ? 'Only 1 available' : stock + ' available'
}

export class ApiError extends Error {
  constructor(message: string, public status: number, public code?: string, public fields?: Record<string, string>) {
    super(message)
  }
}

export async function request<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const form = body instanceof FormData
  const unavailable = 'NOOK could not reach its local API. Start NOOK and check /api/health on this address, then try again.'
  let response: Response
  try {
    response = await fetch('/api' + path, {
      method, credentials: 'same-origin',
      headers: body && !form ? { 'Content-Type': 'application/json' } : undefined,
      body: body === undefined ? undefined : form ? body : JSON.stringify(body)
    })
  } catch {
    throw new Error(unavailable)
  }
  if (!response.headers.get('content-type')?.includes('application/json')) throw new Error(unavailable)
  const data = await response.json().catch(() => { throw new Error(unavailable) })
  if (!response.ok) throw new ApiError(data?.error || 'The API request failed. Check /api/health and try again.', response.status, data?.code, data?.fields)
  return data
}
export const errorMessage = (error: unknown) => error instanceof Error ? error.message : 'The request failed.'

export function useQuery<T>(path: string) {
  const [data, setData] = useState<T>()
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)
  const refresh = useCallback(() => setRevision(value => value + 1), [])
  useEffect(() => {
    let active = true
    setData(undefined)
    setError('')
    request<T>(path).then(result => {
      if (active) setData(result)
    }).catch(error => {
      if (active) setError(errorMessage(error))
    })
    return () => { active = false }
  }, [path, revision])
  return { data, error, refresh }
}
export const useSession = create<{
  user: User | null | undefined; error: string; setUser: (user: User | null) => void;
  check: () => Promise<void>
}>(set => ({
  user: undefined, error: '',
  setUser: user => set({ user, error: '' }),
  check: async () => {
    set({ user: undefined, error: '' })
    try {
      const user = await request<User | null>('/session')
      set(state => state.user === undefined ? { user } : state)
    } catch (error) {
      set(state => state.user === undefined ? { error: errorMessage(error) } : state)
    }
  }
}))

// Each listing is one garment, so a bag line always holds one piece.
type Cart = { lines: Line[]; add: (id: number) => void; remove: (id: number) => void; clear: () => void }
export const useCart = create<Cart>()(persist(set => ({
  lines: [],
  add: id => set(({ lines }) => ({ lines: [...lines.filter(line => line.id !== id), { id, quantity: 1 }] })),
  remove: id => set(({ lines }) => ({ lines: lines.filter(line => line.id !== id) })),
  clear: () => set({ lines: [] })
}), {
  name: 'nook-cart-v1',
  // Version 0 bags could hold several units of one listing; keep each listing once.
  version: 1,
  migrate: saved => ({ lines: ((saved as Partial<Cart>).lines || []).map(({ id }) => ({ id, quantity: 1 })) }) as Cart
}))
