import { InputHTMLAttributes, forwardRef } from 'react'
import { twMerge } from 'tailwind-merge'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
    label: string
    error?: string
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
    ({ label, error, className, ...props }, ref) => {
        return (
            <div className="w-full">
                <label className="block text-xs font-medium text-muted mb-1 uppercase tracking-wider">
                    {label}
                </label>
                <input
                    ref={ref}
                    className={twMerge(
                        "w-full bg-background/50 border border-white/10 rounded-lg px-4 py-2 text-text outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all placeholder:text-muted/50",
                        error && "border-accent focus:border-accent focus:ring-accent",
                        className
                    )}
                    {...props}
                />
                {error && <span className="text-xs text-accent mt-1">{error}</span>}
            </div>
        )
    }
)

Input.displayName = 'Input'
