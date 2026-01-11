import React, { useState } from 'react'
import { AuthLayout } from '../../components/layouts/AuthLayout'
import { Input } from '../../components/ui/Input'
import { Button } from '../../components/ui/Button'
import { ShieldCheck, UserPlus, Eye, EyeOff, ChevronRight, ChevronLeft, CheckCircle } from 'lucide-react'

// Hardcoded questions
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

export const RegisterForm = ({ onNavigateLogin }: { onNavigateLogin: () => void }) => {
    const [step, setStep] = useState(1) // 1: Identity, 2: Root, 3: Recovery, 4: Review
    const [formData, setFormData] = useState({
        username: '',
        pin: '',
        confirmPin: '',
        rootPassword: '',
        confirmRootPassword: '',
        q1: '',
        q2: '',
        q3: ''
    })
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)

    // Independent visibility states
    const [showPin, setShowPin] = useState(false)
    const [showConfirmPin, setShowConfirmPin] = useState(false)
    const [showRoot, setShowRoot] = useState(false)
    const [showConfirmRoot, setShowConfirmRoot] = useState(false)

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value })
        setError('')
    }

    const validateStep = (currentStep: number) => {
        if (currentStep === 1) {
            if (!formData.username || !formData.pin || !formData.confirmPin) return 'Todos los campos son obligatorios'
            if (formData.pin !== formData.confirmPin) return 'Los PIN no coinciden'
            if (formData.pin.length < 4) return 'El PIN debe tener al menos 4 dígitos'
        }
        if (currentStep === 2) {
            if (!formData.rootPassword || !formData.confirmRootPassword) return 'La contraseña Root es obligatoria'
            if (formData.rootPassword !== formData.confirmRootPassword) return 'Las contraseñas Root no coinciden'
        }
        if (currentStep === 3) {
            if (!formData.q1 || !formData.q2 || !formData.q3) return 'Debes responder todas las preguntas de seguridad'
        }
        return null
    }

    const handleNext = () => {
        const err = validateStep(step)
        if (err) {
            setError(err)
            return
        }
        setError('')
        setStep(prev => prev + 1)
    }

    const handleBack = () => {
        setError('')
        setStep(prev => prev - 1)
    }

    const handleSubmit = async () => {
        setLoading(true)
        try {
            await window.electron.ipcRenderer.invoke('auth:register', {
                username: formData.username,
                pin: formData.pin,
                rootPassword: formData.rootPassword,
                securityQuestions: {
                    q1: formData.q1,
                    q2: formData.q2,
                    q3: formData.q3
                }
            })
            onNavigateLogin()
        } catch (err: any) {
            setError(err.message || 'Error al registrar usuario')
            setLoading(false)
        }
    }

    return (
        <AuthLayout title={step === 4 ? "Revisar Datos" : "Crear Nuevo Perfil"} size="lg">
            <div className="flex flex-col min-h-[300px]"> {/* Reduced height requirement */}
                {/* Stepper Indicator - Only show for steps 1-3 */}
                {step < 4 && (
                    <div className="flex justify-between mb-6 px-4 shrink-0">
                        {[1, 2, 3].map(s => (
                            <div key={s} className="flex flex-col items-center gap-1">
                                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold transition-all ${step >= s ? 'bg-primary text-white scale-110' : 'bg-white/5 text-muted'}`}>
                                    {s}
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                <div className="flex-1">
                    {step === 1 && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in slide-in-from-right-10 duration-300">
                            <div className="space-y-4">
                                <Input name="username" label="Usuario de Acceso" placeholder="Ej. Diego" value={formData.username} onChange={handleChange} autoFocus />
                                <div className="bg-primary/5 p-3 rounded-lg border border-primary/10 text-xs text-muted">
                                    <p>Este será tu nombre para iniciar sesión diariamente.</p>
                                </div>
                            </div>
                            <div className="space-y-3">
                                <PasswordInput
                                    name="pin"
                                    label="PIN (4+ dígitos)"
                                    value={formData.pin}
                                    show={showPin}
                                    setShow={setShowPin}
                                    placeholder="****"
                                    onChange={handleChange}
                                />
                                <PasswordInput
                                    name="confirmPin"
                                    label="Confirmar PIN"
                                    value={formData.confirmPin}
                                    show={showConfirmPin}
                                    setShow={setShowConfirmPin}
                                    placeholder="****"
                                    onChange={handleChange}
                                />
                            </div>
                        </div>
                    )}

                    {step === 2 && (
                        <div className="space-y-4 animate-in slide-in-from-right-10 duration-300">
                            <div className="flex items-center gap-3 p-3 bg-red-500/5 border border-red-500/20 rounded-xl">
                                <ShieldCheck size={20} className="text-red-400 shrink-0" />
                                <p className="text-xs text-muted leading-tight">Clave maestra para exportar datos y rescates de emergencia.</p>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <PasswordInput
                                    name="rootPassword"
                                    label="Contraseña Root"
                                    value={formData.rootPassword}
                                    show={showRoot}
                                    setShow={setShowRoot}
                                    placeholder="Clave Segura"
                                    onChange={handleChange}
                                />
                                <PasswordInput
                                    name="confirmRootPassword"
                                    label="Confirmar Root"
                                    value={formData.confirmRootPassword}
                                    show={showConfirmRoot}
                                    setShow={setShowConfirmRoot}
                                    placeholder="Repetir Clave"
                                    onChange={handleChange}
                                />
                            </div>
                        </div>
                    )}

                    {step === 3 && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in slide-in-from-right-10 duration-300">
                            <div>
                                <h3 className="text-sm font-semibold text-white mb-1">Recuperación</h3>
                                <p className="text-xs text-muted">Si pierdes tu PIN o Root, estas preguntas serán la única forma de recuperar tu acceso.</p>
                            </div>
                            <div className="space-y-2">
                                {SECURITY_QUESTIONS.map((q) => (
                                    <div key={q.id}>
                                        {q.type === 'select' ? (
                                            <div className="w-full">
                                                <label className="block text-xs font-medium text-muted mb-1 uppercase tracking-wider">
                                                    {q.label}
                                                </label>
                                                <div className="relative">
                                                    <select
                                                        name={q.id}
                                                        value={formData[q.id as keyof typeof formData]}
                                                        onChange={(e) => handleChange(e as any)}
                                                        className="w-full bg-background/50 border border-white/10 rounded-lg px-4 py-2 text-text outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all text-sm appearance-none cursor-pointer"
                                                    >
                                                        <option value="" disabled>Selecciona un mes...</option>
                                                        {q.options?.map(opt => (
                                                            <option key={opt} value={opt} className="bg-surface text-text">{opt}</option>
                                                        ))}
                                                    </select>
                                                    <div className="absolute right-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none">
                                                        <ChevronRight size={14} className="rotate-90" />
                                                    </div>
                                                </div>
                                            </div>
                                        ) : (
                                            <Input
                                                name={q.id}
                                                label={q.label}
                                                value={formData[q.id as keyof typeof formData]}
                                                placeholder="Respuesta..."
                                                onChange={handleChange}
                                                className="py-1.5"
                                            />
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {step === 4 && (
                        <div className="animate-in slide-in-from-right-10 duration-300">
                            <div className="text-center mb-2">
                                <div className="w-8 h-8 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto mb-1 text-emerald-400">
                                    <CheckCircle size={16} />
                                </div>
                                <h3 className="text-base font-bold text-white mb-0.5">¡Todo Listo!</h3>
                                <p className="text-[10px] text-muted">Confirma tus datos.</p>
                            </div>

                            <div className="bg-surface/50 p-3 rounded-xl border border-white/5 space-y-2">
                                <div className="pb-2 border-b border-white/5 flex justify-between items-center">
                                    <p className="text-[10px] text-muted uppercase font-bold tracking-wider">Usuario</p>
                                    <p className="font-semibold text-white text-sm">{formData.username}</p>
                                </div>

                                <div>
                                    <p className="text-[10px] text-emerald-400 uppercase font-bold tracking-wider mb-2">Recuperación</p>
                                    <div className="grid grid-cols-3 gap-2">
                                        {SECURITY_QUESTIONS.map(q => (
                                            <div key={q.id} className="bg-background/20 p-2 rounded border border-white/5 flex flex-col justify-center">
                                                <p className="text-[9px] text-muted/70 mb-0.5 line-clamp-1">{q.label}</p>
                                                <p className="text-[11px] font-medium text-white truncate" title={formData[q.id as keyof typeof formData] as string}>
                                                    {formData[q.id as keyof typeof formData] || <span className="text-red-400 italic">--</span>}
                                                </p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer Controls */}
                <div className="mt-4 pt-4 border-t border-white/10 flex justify-between items-center">
                    {step > 1 ? (
                        <button
                            onClick={handleBack}
                            className="flex items-center gap-1 text-sm text-muted hover:text-white px-3 py-1.5 rounded-lg hover:bg-white/5 transition-colors"
                        >
                            <ChevronLeft size={16} /> Atrás
                        </button>
                    ) : (
                        <button
                            onClick={onNavigateLogin}
                            className="text-xs text-muted hover:text-white"
                        >
                            Cancelar
                        </button>
                    )}

                    <div className="flex-1 flex justify-center">
                        {error && <span className="text-xs text-accent font-medium animate-pulse">{error}</span>}
                    </div>

                    {step < 4 ? (
                        <Button onClick={handleNext} className="w-auto px-6 py-1.5 text-sm h-9">
                            Siguiente <ChevronRight size={16} className="ml-1" />
                        </Button>
                    ) : (
                        <Button onClick={handleSubmit} isLoading={loading} className="w-auto px-6 py-1.5 text-sm h-9 bg-emerald-600 hover:bg-emerald-500 text-white">
                            <UserPlus size={16} className="mr-2" /> Crear
                        </Button>
                    )}
                </div>
            </div>
        </AuthLayout>
    )
}
