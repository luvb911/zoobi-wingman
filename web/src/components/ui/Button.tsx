import { forwardRef } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../../lib/utils'

const buttonStyles = cva(
  'inline-flex items-center justify-center gap-2 rounded-full font-medium transition active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45',
  {
    variants: {
      variant: {
        primary: 'bg-punch text-white hover:bg-punch-soft shadow-[0_10px_30px_-12px_rgba(168,85,247,0.9)]',
        solid: 'bg-white text-ink hover:bg-mist',
        outline: 'border border-line bg-transparent text-white hover:border-punch/70 hover:bg-white/5',
        ghost: 'bg-transparent text-mist hover:text-white',
        danger: 'border border-red-500/40 text-red-300 hover:bg-red-500/10',
      },
      size: {
        sm: 'h-9 px-4 text-sm',
        md: 'h-11 px-5 text-[15px]',
        lg: 'h-14 px-7 text-base',
        icon: 'h-10 w-10',
      },
      full: { true: 'w-full', false: '' },
    },
    defaultVariants: { variant: 'primary', size: 'md', full: false },
  },
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonStyles> {}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, full, ...props }, ref) => (
    <button ref={ref} className={cn(buttonStyles({ variant, size, full }), className)} {...props} />
  ),
)
Button.displayName = 'Button'
