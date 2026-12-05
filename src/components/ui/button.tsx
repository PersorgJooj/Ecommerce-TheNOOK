import type { ComponentProps } from 'react'
import { Slot } from '@radix-ui/react-slot'
import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

type Props = ComponentProps<'button'> & { asChild?: boolean; variant?: 'primary' | 'secondary' }
export function Button({ asChild, variant = 'primary', className, ...props }: Props) {
  const Component = asChild ? Slot : 'button'
  return <Component className={twMerge(clsx('button', variant === 'secondary' && 'secondary', className))} {...props} />
}
