import { ButtonHTMLAttributes } from 'react'
import { twMerge } from 'tailwind-merge'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: 'primary' | 'secondary' | 'danger'
    isLoading?: boolean
}

export const Button = ({ children, className, variant = 'primary', isLoading, disabled, ...props }: ButtonProps) => {
    const variants = {
        primary: 'bg-primary hover:bg-blue-600 text-white shadow-lg shadow-blue-500/20',
        secondary: 'bg-surface border border-white/10 hover:bg-white/5 text-text',
        danger: 'bg-accent hover:bg-rose-600 text-white shadow-lg shadow-rose-500/20',
    }

    return (
        <button
            className={twMerge(
                "w-full rounded-lg px-4 py-2 font-medium transition-all active:scale-95 disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2",
                variants[variant],
                className
            )}
            disabled={disabled || isLoading}
            {...props}
        >
            {isLoading ? (
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-white/20 border-t-white" />
            ) : children}
        </button>
    )
}
