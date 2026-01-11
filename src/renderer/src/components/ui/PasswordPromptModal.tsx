import React, { useState } from 'react'
import { Lock, X } from 'lucide-react'
import { Button } from './Button'
import { Input } from './Input'

interface PasswordPromptModalProps {
    isOpen: boolean
    onClose: () => void
    onConfirm: (password: string) => void
    title: string
    message: string
}

export const PasswordPromptModal = ({
    isOpen,
    onClose,
    onConfirm,
    title,
    message
}: PasswordPromptModalProps) => {
    const [password, setPassword] = useState('')
    const [isLoading, setIsLoading] = useState(false)

    if (!isOpen) return null

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setIsLoading(true)
        await onConfirm(password)
        setIsLoading(false)
        setPassword('')
    }

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="w-full max-w-sm bg-surface rounded-xl border border-white/10 p-6 shadow-2xl animate-in zoom-in-95 duration-200 relative">
                <button
                    onClick={() => {
                        onClose()
                        setPassword('')
                    }}
                    className="absolute top-4 right-4 text-muted hover:text-white transition-colors"
                >
                    <X size={18} />
                </button>

                <div className="flex flex-col items-center text-center">
                    <div className="p-3 rounded-full mb-4 bg-primary/10 text-primary">
                        <Lock size={32} />
                    </div>

                    <h3 className="text-xl font-bold text-white mb-2">{title}</h3>
                    <p className="text-muted text-sm mb-6">{message}</p>

                    <form onSubmit={handleSubmit} className="w-full space-y-4">
                        <Input
                            type="password"
                            placeholder="Contraseña Root"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            autoFocus
                            label="Contraseña"
                        />
                        <div className="flex gap-3 w-full">
                            <Button
                                type="button"
                                variant="secondary"
                                onClick={() => {
                                    onClose()
                                    setPassword('')
                                }}
                                className="flex-1"
                            >
                                Cancelar
                            </Button>
                            <Button
                                type="submit"
                                variant="primary"
                                className="flex-1"
                                disabled={!password || isLoading}
                            >
                                {isLoading ? 'Verificando...' : 'Confirmar'}
                            </Button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    )
}
