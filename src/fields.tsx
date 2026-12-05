import { useEffect, useId, useRef, useState } from 'react'
import type { FocusEvent, ChangeEvent } from 'react'
import type { ZodType } from 'zod'
import { fieldErrors } from '../shared/validation.mjs'
import { ApiError } from './data'

type Errors = Record<string, string>
const formValues = (form: HTMLFormElement) => Object.fromEntries(new FormData(form))

export function useFields<T>(schema: ZodType<T>, values: (form: HTMLFormElement) => unknown = formValues) {
  const prefix = useId()
  const formRef = useRef<HTMLFormElement>(null)
  const remote = useRef(new Set<string>())
  const [errors, setErrors] = useState<Errors>({})
  const [shouldFocus, setShouldFocus] = useState(false)

  useEffect(() => {
    if (!shouldFocus || !formRef.current) return
    formRef.current.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
    setShouldFocus(false)
  }, [shouldFocus, errors])

  const show = (next: Errors) => {
    setErrors(next)
    setShouldFocus(true)
  }
  const validate = (form: HTMLFormElement) => {
    remote.current.clear()
    const result = schema.safeParse(values(form))
    if (result.success) setErrors({})
    else show(fieldErrors(result.error))
    return result
  }
  const updateField = (form: HTMLFormElement, name: string) => {
    const result = schema.safeParse(values(form))
    const next = result.success ? {} : fieldErrors(result.error)
    setErrors(previous => {
      const updated = { ...previous }
      if (next[name]) updated[name] = next[name]
      else delete updated[name]
      return updated
    })
  }
  const field = (name: string, hint?: string) => ({
    name,
    'aria-invalid': errors[name] ? true : undefined,
    'aria-describedby': [hint, errors[name] && prefix + name].filter(Boolean).join(' ') || undefined,
    onBlur: (event: FocusEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      const { form } = event.currentTarget
      const target = event.relatedTarget
      // Let submission validate all fields without moving the clicked button on blur.
      if (target instanceof HTMLButtonElement && target.type === 'submit' && target.form === form) return
      if (form && !remote.current.has(name)) updateField(form, name)
    },
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      remote.current.delete(name)
      if (errors[name] && event.currentTarget.form) updateField(event.currentTarget.form, name)
    }
  })
  const feedback = (name: string) => errors[name] ? <span className="field-error" id={prefix + name}>{errors[name]}</span> : null
  const fromApi = (error: unknown, names?: string[]) => {
    if (!(error instanceof ApiError) || !error.fields) return false
    const matching = Object.fromEntries(Object.entries(error.fields).filter(([name]) =>
      names ? names.includes(name) : Boolean(formRef.current?.elements.namedItem(name))))
    if (!Object.keys(matching).length) return false
    remote.current = new Set(Object.keys(matching))
    show(matching)
    return true
  }
  return { validate, field, feedback, fromApi, formRef, clear: () => { remote.current.clear(); setErrors({}) } }
}
