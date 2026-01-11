import React, { useState } from 'react'
import { AuthLayout } from '../../components/layouts/AuthLayout'
import { Input } from '../../components/ui/Input'
import { Button } from '../../components/ui/Button'
import { RefreshCw, Search, ArrowRight, ShieldCheck, ChevronLeft, AlertCircle, Eye, EyeOff, CheckCircle2 } from 'lucide-react'

const SECURITY_QUESTIONS = [
    { id: 'q1', label: '¿Cuál es tu equipo de fútbol favorito?', type: 'text' },
    {
        id: 'q2', label: 'Mes de cumpleaños de madre o padre', type: 'select', options: [
            'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
            'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
        ]
    },
    { id: 'q3', label: '¿Nombre de tu primera mascota?', type: 'text' },
]

// Defined OUTSIDE to prevent re-mounting focus loss
const PasswordInput = ({ label, name, value, show, setShow, placeholder, onChange }: any) => (
    <div className="relative">
        <Input
            name={name}
            type={show ? "text" : "password"}
            label={label}
            placeholder={placeholder}
            value={value}
            onChange={onChange}
        />
        <button
            type="button"
            className="absolute right-3 top-[34px] text-muted hover:text-primary transition-colors focus:outline-none"
            onMouseDown={() => setShow(true)}
            onMouseUp={() => setShow(false)}
            onMouseLeave={() => setShow(false)}
            onTouchStart={() => setShow(true)}
            onTouchEnd={() => setShow(false)}
            title="Mantén presionado para ver"
        >
            {show ? <Eye size={18} /> : <EyeOff size={18} />}
        </button>
    </div>
)

export const RecoveryForm = ({ onNavigateLogin }: { onNavigateLogin: () => void }) => {
    const [step, setStep] = useState(1) // 1: Find User, 2: Questions, 3: New Creds, 4: Success
    const [username, setUsername] = useState('')
    const [answers, setAnswers] = useState({ q1: '', q2: '', q3: '' })
    const [newCreds, setNewCreds] = useState({ pin: '', confirmPin: '', root: '', confirmRoot: '' })
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)

    // Independent visibility states
    const [showPin, setShowPin] = useState(false)
    const [showConfirmPin, setShowConfirmPin] = useState(false)
    const [showRoot, setShowRoot] = useState(false)
    const [showConfirmRoot, setShowConfirmRoot] = useState(false)

    // Clean Electron error messages
    const setCleanError = (msg: string) => {
        // Remove "Error invoking remote method..." prefix
        const clean = msg.replace(/Error invoking remote method '.*': Error: /, '').trim()
        setError(clean)
    }

    const handleSearchUser = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!username) return setCleanError('Ingresa un usuario')

        setLoading(true)
        setError('')
        try {
            await window.electron.ipcRenderer.invoke('auth:get-questions', username)
            setStep(2)
        } catch (err: any) {
            setCleanError(err.message || 'Usuario no encontrado')
        } finally {
            setLoading(false)
        }
    }

    const validateQuestions = () => {
        const answeredCount = Object.values(answers).filter(a => a.trim() !== '').length
        if (answeredCount < 2) {
            setCleanError('Responde al menos 2 preguntas para continuar')
            return false
        }
        return true
    }

    const handleNextToCreds = async () => {
        setError('')
        if (validateQuestions()) {
            setLoading(true)
            try {
                await window.electron.ipcRenderer.invoke('auth:verify-answers', {
                    username,
                    answers
                })
                setStep(3)
            } catch (err: any) {
                setCleanError(err.message || 'Respuestas incorrectas')
            } finally {
                setLoading(false)
            }
        }
    }

    const handleReset = async (e: React.FormEvent) => {
        e.preventDefault()
        if (newCreds.pin !== newCreds.confirmPin) return setCleanError('Los PINs no coinciden')
        if (newCreds.pin.length < 4) return setCleanError('El PIN debe tener al menos 4 dígitos')
        if (newCreds.root !== newCreds.confirmRoot) return setCleanError('Las claves Root no coinciden')
        if (!newCreds.root) return setCleanError('La clave Root es obligatoria')

        setLoading(true)
        setError('')
        try {
            await window.electron.ipcRenderer.invoke('auth:reset-password', {
                username,
                answers,
                newPin: newCreds.pin,
                newRoot: newCreds.root
            })
            // Success! Move to step 4 instead of alert
            setStep(4)
        } catch (err: any) {
            setCleanError(err.message || 'Error al recuperar')
        } finally {
            setLoading(false)
        }
    }

    // Auto-dismiss error
    React.useEffect(() => {
        if (error) {
            const timer = setTimeout(() => setError(''), 3000)
            return () => clearTimeout(timer)
        }
        return undefined
    }, [error])

    // Dynamic Title based on step
    const getTitle = () => {
        if (step === 1) return "Recuperar Cuenta"
        if (step === 2) return "Verificación"
        if (step === 3) return "Nueva Seguridad"
        if (step === 4) return "¡Éxito!"
        return "Recuperar"
    }

    const handleCredsChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setNewCreds({ ...newCreds, [e.target.name]: e.target.value })
    }

    return (
        <AuthLayout title={getTitle()} size="lg">
            <div className="flex flex-col min-h-[320px] relative">
                {/* Floating Error Toast */}
                {error && (
                    <div className="absolute top-0 left-0 right-0 z-50 flex justify-center -mt-12 pointer-events-none">
                        <div className="bg-red-500/90 text-white text-xs font-medium px-4 py-2 rounded-full shadow-lg backdrop-blur-sm animate-in fade-in slide-in-from-top-5 duration-300 flex items-center gap-2">
                            <AlertCircle size={14} />
                            {error}
                        </div>
                    </div>
                )}

                {/* Stepper only for active steps, hide on success */}
                {step > 1 && step < 4 && (
                    <div className="flex justify-center gap-2 mb-6">
                        <div className={`h-1.5 w-8 rounded-full transition-colors ${step >= 2 ? 'bg-primary' : 'bg-white/10'}`} />
                        <div className={`h-1.5 w-8 rounded-full transition-colors ${step >= 3 ? 'bg-primary' : 'bg-white/10'}`} />
                    </div>
                )}

                <div className="flex-1 flex flex-col justify-center">
                    {step === 1 && (
                        <form onSubmit={handleSearchUser} className="space-y-6 animate-in slide-in-from-right-10 duration-300 w-full max-w-xs mx-auto">
                            <div className="text-center mb-6">
                                <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-3 text-primary">
                                    <Search size={24} />
                                </div>
                                <p className="text-sm text-muted">Ingresa tu nombre de usuario para comenzar el proceso de recuperación.</p>
                            </div>

                            <Input
                                label="Usuario"
                                value={username}
                                onChange={e => setUsername(e.target.value)}
                                placeholder="Ej. Diego"
                                autoFocus
                                className="text-center"
                            />

                            <div className="pt-2">
                                <Button type="submit" isLoading={loading} className="w-full">
                                    Buscar Usuario <ArrowRight size={18} className="ml-2" />
                                </Button>
                            </div>
                        </form>
                    )}

                    {step === 2 && (
                        <div className="space-y-4 animate-in slide-in-from-right-10 duration-300 w-full max-w-sm mx-auto">
                            <div className="bg-primary/10 p-3 rounded-lg border border-primary/20">
                                <p className="text-primary text-xs font-semibold text-center">Responde al menos 2 preguntas correctamente</p>
                            </div>

                            <div className="space-y-3">
                                {SECURITY_QUESTIONS.map((q) => (
                                    <div key={q.id}>
                                        {q.type === 'select' ? (
                                            <div className="w-full">
                                                <label className="block text-xs font-medium text-muted mb-1 uppercase tracking-wider">
                                                    {q.label}
                                                </label>
                                                <div className="relative">
                                                    <select
                                                        value={answers[q.id as keyof typeof answers]}
                                                        onChange={e => setAnswers({ ...answers, [q.id]: e.target.value })}
                                                        className="w-full bg-background/50 border border-white/10 rounded-lg px-3 py-2 text-text outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all text-xs appearance-none cursor-pointer"
                                                    >
                                                        <option value="" disabled>Selecciona...</option>
                                                        {q.options?.map(opt => (
                                                            <option key={opt} value={opt} className="bg-surface text-text">{opt}</option>
                                                        ))}
                                                    </select>
                                                </div>
                                            </div>
                                        ) : (
                                            <Input
                                                label={q.label}
                                                value={answers[q.id as keyof typeof answers]}
                                                onChange={e => setAnswers({ ...answers, [q.id]: e.target.value })}
                                                placeholder="Tu respuesta..."
                                                className="py-1.5 text-xs" // Smaller input
                                            />
                                        )}
                                    </div>
                                ))}
                            </div>

                            <div className="pt-2 flex gap-3">
                                <Button onClick={handleNextToCreds} className="w-full" isLoading={loading}>
                                    Verificar <ArrowRight size={18} className="ml-2" />
                                </Button>
                            </div>
                        </div>
                    )}

                    {step === 3 && (
                        <form onSubmit={handleReset} className="space-y-5 animate-in slide-in-from-right-10 duration-300 w-full max-w-sm mx-auto">
                            <div className="text-center mb-2">
                                <div className="w-10 h-10 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto mb-2 text-emerald-400">
                                    <ShieldCheck size={20} />
                                </div>
                                <h3 className="text-sm font-bold text-white">Establece tus nuevas claves</h3>
                            </div>

                            <div className="space-y-4">
                                <div className="space-y-2">
                                    <p className="text-[10px] uppercase font-bold text-muted tracking-wider">Nuevo PIN</p>
                                    <div className="grid grid-cols-2 gap-3">
                                        <PasswordInput
                                            name="pin"
                                            label="Nuevo PIN"
                                            value={newCreds.pin}
                                            show={showPin}
                                            setShow={setShowPin}
                                            placeholder="****"
                                            onChange={handleCredsChange}
                                        />
                                        <PasswordInput
                                            name="confirmPin"
                                            label="Confirmar"
                                            value={newCreds.confirmPin}
                                            show={showConfirmPin}
                                            setShow={setShowConfirmPin}
                                            placeholder="****"
                                            onChange={handleCredsChange}
                                        />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <p className="text-[10px] uppercase font-bold text-muted tracking-wider">Nuevo Root</p>
                                    <div className="grid grid-cols-2 gap-3">
                                        <PasswordInput
                                            name="root"
                                            label="Nueva Root"
                                            value={newCreds.root}
                                            show={showRoot}
                                            setShow={setShowRoot}
                                            placeholder="Clave"
                                            onChange={handleCredsChange}
                                        />
                                        <PasswordInput
                                            name="confirmRoot"
                                            label="Confirmar"
                                            value={newCreds.confirmRoot}
                                            show={showConfirmRoot}
                                            setShow={setShowConfirmRoot}
                                            placeholder="Clave"
                                            onChange={handleCredsChange}
                                        />
                                    </div>
                                </div>
                            </div>

                            <Button type="submit" isLoading={loading} className="w-full bg-emerald-600 hover:bg-emerald-500 text-white mt-4">
                                <RefreshCw size={18} className="mr-2" /> Restablecer Cuenta
                            </Button>
                        </form>
                    )}

                    {step === 4 && (
                        <div className="text-center animate-in zoom-in duration-300 py-4">
                            <div className="w-20 h-20 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-6 text-emerald-400 border border-emerald-500/50 shadow-lg shadow-emerald-500/20">
                                <CheckCircle2 size={40} className="stroke-[1.5]" />
                            </div>
                            <h3 className="text-xl font-bold text-white mb-2">¡Todo Listo!</h3>
                            <p className="text-muted text-sm mb-8 max-w-[200px] mx-auto">
                                Tu cuenta ha sido recuperada exitosamente. Ya puedes iniciar sesión con tus nuevas credenciales.
                            </p>

                            <Button onClick={onNavigateLogin} className="w-full bg-primary hover:bg-primary/90">
                                Volver al Inicio
                            </Button>
                        </div>
                    )}
                </div>

                {/* Footer Back Button */}
                {step < 4 && (
                    <div className="mt-6 pt-4 border-t border-white/10 flex justify-between items-center">
                        {step === 1 ? (
                            <button
                                type="button"
                                onClick={onNavigateLogin}
                                className="text-xs text-muted hover:text-white flex items-center gap-1"
                            >
                                Cancelar
                            </button>
                        ) : (
                            <button
                                type="button"
                                onClick={() => {
                                    setStep(prev => prev - 1)
                                    setError('')
                                }}
                                className="text-xs text-muted hover:text-white flex items-center gap-1"
                            >
                                <ChevronLeft size={14} /> Volver
                            </button>
                        )}
                    </div>
                )}
            </div>
        </AuthLayout>
    )
}
