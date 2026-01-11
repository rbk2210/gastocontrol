import { useState, useEffect } from 'react'
import { PiggyBank, Plus, X, Trash2, Pencil, CheckCircle, Target } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'

export interface SavingGoal {
    id: number
    user_id: number
    name: string
    target_amount: number
    current_amount: number
    icon?: string
}

interface SavingsButtonProps {
    onClick: () => void
    totalSavings: number
}

export const SavingsButton = ({ onClick, totalSavings }: SavingsButtonProps) => {
    const hasSavings = totalSavings > 0

    return (
        <button
            onClick={onClick}
            className={`relative group flex items-center gap-2 px-4 py-2 rounded-xl transition-all duration-300 overflow-hidden 
      ${hasSavings
                    ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-white shadow-[0_0_15px_rgba(251,191,36,0.4)] hover:shadow-[0_0_25px_rgba(251,191,36,0.6)] border border-amber-300/50'
                    : 'bg-surface hover:bg-surface/80 text-muted hover:text-white border border-white/10'
                }`}
        >
            {/* Shimmer Effect for Active State */}
            {hasSavings && (
                <div className="absolute inset-0 -translate-x-full group-hover:animate-[shimmer_1.5s_infinite] bg-gradient-to-r from-transparent via-white/20 to-transparent z-10" />
            )}

            <div className="relative z-20 flex items-center gap-2">
                <PiggyBank size={20} className={hasSavings ? 'text-white animate-bounce-slow' : ''} />
                <span className="font-bold text-sm hidden sm:inline">Metas</span>
                {hasSavings && (
                    <span className="bg-white/20 px-1.5 py-0.5 rounded text-[10px] font-bold">
                        ${totalSavings.toLocaleString('es-AR')}
                    </span>
                )}
            </div>

            {/* Particles (CSS only representation) */}
            {hasSavings && (
                <>
                    <div className="absolute top-1 right-2 w-1 h-1 bg-yellow-200 rounded-full animate-ping opacity-75"></div>
                    <div className="absolute bottom-2 left-3 w-1.5 h-1.5 bg-white rounded-full animate-ping opacity-50 delay-75"></div>
                </>
            )}
        </button>
    )
}

interface SavingsModalProps {
    isOpen: boolean
    onClose: () => void
    savings: SavingGoal[]
    onUpdate: (userId: number) => void // Trigger refresh
}

export const SavingsModal = ({ isOpen, onClose, savings, onUpdate }: SavingsModalProps) => {
    const { user } = useAuth()
    const [isAdding, setIsAdding] = useState(false)
    const [editingId, setEditingId] = useState<number | null>(null)
    const [deletingId, setDeletingId] = useState<number | null>(null)
    const [showReward, setShowReward] = useState(false)

    // Form State
    const [name, setName] = useState('')
    const [target, setTarget] = useState('')
    const [amount, setAmount] = useState('')

    // Add Money State (Quick Add)
    const [addingToId, setAddingToId] = useState<number | null>(null)
    const [addAmount, setAddAmount] = useState('')

    const resetForm = () => {
        setName('')
        setTarget('')
        setAmount('')
        setIsAdding(false)
        setEditingId(null)
        setAddingToId(null)
        setAddAmount('')
    }

    const handleSave = async () => {
        if (!user || !name) return

        try {
            const payload = {
                userId: user.id,
                name,
                target_amount: Number(target) || 0,
                current_amount: Number(amount) || 0,
                icon: 'default'
            }

            if (editingId) {
                await window.electron.ipcRenderer.invoke('data:update-saving', { ...payload, id: editingId })
            } else {
                await window.electron.ipcRenderer.invoke('data:add-saving', payload)
            }
            onUpdate(user.id)
            resetForm()
        } catch (e) {
            console.error(e)
        }
    }

    const confirmDelete = async () => {
        if (deletingId) {
            await window.electron.ipcRenderer.invoke('data:delete-saving', deletingId)
            if (user) onUpdate(user.id)
            setDeletingId(null)
        }
    }

    const handleKeepSaving = () => {
        setShowReward(true)
        setTimeout(() => {
            setDeletingId(null)
            setShowReward(false)
        }, 2000)
    }

    const handleAddMoney = async () => {
        if (!addingToId || !user) return

        const goal = savings.find(s => s.id === addingToId)
        if (!goal) return

        const toAdd = Number(addAmount)
        const newTotal = goal.current_amount + toAdd

        await window.electron.ipcRenderer.invoke('data:update-saving', {
            id: goal.id,
            name: goal.name,
            target_amount: goal.target_amount,
            current_amount: newTotal,
            icon: goal.icon
        })

        if (user) onUpdate(user.id)
        setAddingToId(null)
        setAddAmount('')
    }

    if (!isOpen) return null

    return (
        <>
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
                <div className="bg-[#1a1b26] border border-white/10 rounded-2xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl animate-in zoom-in-95 duration-200">
                    {/* Header */}
                    <div className="p-6 border-b border-white/10 flex justify-between items-center bg-surface/50 rounded-t-2xl">
                        <div>
                            <h2 className="text-xl font-bold text-white flex items-center gap-2">
                                <PiggyBank className="text-amber-400" /> Metas de Ahorro
                            </h2>
                            <p className="text-sm text-muted">Separa dinero para tus objetivos. Lo que guardes aquí se restará de tu disponible.</p>
                        </div>

                        <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-lg transition-colors text-muted hover:text-white">
                            <X size={24} />
                        </button>
                    </div>

                    {/* Content */}
                    <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
                        {/* List */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {savings.map(goal => (
                                <div key={goal.id} className="bg-surface border border-white/5 rounded-xl p-4 relative group hover:border-amber-400/30 transition-all">
                                    <div className="flex justify-between items-start mb-2">
                                        <div className="flex items-center gap-2">
                                            <div className="w-8 h-8 rounded-full bg-amber-400/10 flex items-center justify-center text-amber-400">
                                                <Target size={16} />
                                            </div>
                                            <h3 className="font-bold text-white">{goal.name}</h3>
                                        </div>
                                        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <button onClick={() => { setIsAdding(true); setEditingId(goal.id); setName(goal.name); setTarget(String(goal.target_amount)); setAmount(String(goal.current_amount)); }} className="p-1.5 hover:bg-white/10 rounded text-blue-400"><Pencil size={14} /></button>
                                            <button onClick={() => setDeletingId(goal.id)} className="p-1.5 hover:bg-white/10 rounded text-red-400"><Trash2 size={14} /></button>
                                        </div>
                                    </div>

                                    <div className="mb-3">
                                        <p className="text-2xl font-bold text-white mb-0.5">${goal.current_amount.toLocaleString('es-AR')}</p>
                                        {goal.target_amount > 0 && (
                                            <div className="flex justify-between text-xs text-muted">
                                                <span>Meta: ${goal.target_amount.toLocaleString('es-AR')}</span>
                                                <span>{Math.round((goal.current_amount / goal.target_amount) * 100)}%</span>
                                            </div>
                                        )}
                                    </div>

                                    {goal.target_amount > 0 && (
                                        <div className="w-full h-1.5 bg-white/10 rounded-full mb-4 overflow-hidden">
                                            <div
                                                className="h-full bg-gradient-to-r from-amber-400 to-orange-500 rounded-full transition-all duration-500"
                                                style={{ width: `${Math.min(100, (goal.current_amount / goal.target_amount) * 100)}%` }}
                                            />
                                        </div>
                                    )}

                                    {/* Quick Add Button */}
                                    {addingToId === goal.id ? (
                                        <div className="flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2">
                                            <input
                                                autoFocus
                                                type="number"
                                                className="w-full bg-black/20 border border-white/10 rounded px-2 py-1 text-sm text-white focus:border-amber-400 outline-none"
                                                placeholder="Monto..."
                                                value={addAmount}
                                                onChange={e => setAddAmount(e.target.value)}
                                                onKeyDown={e => e.key === 'Enter' && handleAddMoney()}
                                            />
                                            <button onClick={handleAddMoney} className="p-1 bg-emerald-500 text-white rounded hover:bg-emerald-600"><CheckCircle size={16} /></button>
                                            <button onClick={() => { setAddingToId(null); setAddAmount(''); }} className="p-1 text-muted hover:text-white"><X size={16} /></button>
                                        </div>
                                    ) : (
                                        <button
                                            onClick={() => setAddingToId(goal.id)}
                                            className="w-full py-2 flex items-center justify-center gap-2 bg-white/5 hover:bg-white/10 border border-white/5 rounded-lg text-sm font-medium text-amber-400 transition-all active:scale-95"
                                        >
                                            <Plus size={16} /> Agregar Dinero
                                        </button>
                                    )}
                                </div>
                            ))}

                            {/* New Goal Card */}
                            {!isAdding && (
                                <button
                                    onClick={() => setIsAdding(true)}
                                    className="border-2 border-dashed border-white/10 hover:border-primary/50 rounded-xl p-4 flex flex-col items-center justify-center gap-3 text-muted hover:text-primary transition-all group min-h-[160px]"
                                >
                                    <div className="w-10 h-10 rounded-full bg-white/5 group-hover:bg-primary/10 flex items-center justify-center transition-colors">
                                        <Plus size={24} />
                                    </div>
                                    <span className="font-medium">Nueva Meta</span>
                                </button>
                            )}

                            {/* Edit/Create Form Card */}
                            {isAdding && (
                                <div className="bg-surface border border-primary/30 rounded-xl p-4 animate-in zoom-in-95">
                                    <h3 className="font-bold text-white mb-4">{editingId ? 'Editar Meta' : 'Nueva Meta'}</h3>
                                    <div className="space-y-3">
                                        <div>
                                            <label className="text-xs uppercase text-muted font-bold">Nombre</label>
                                            <input
                                                autoFocus
                                                className="w-full bg-black/20 border border-white/10 rounded-lg px-3 py-2 text-white focus:border-primary outline-none"
                                                placeholder="Ej. Vacaciones"
                                                value={name}
                                                onChange={e => setName(e.target.value)}
                                            />
                                        </div>
                                        <div className="grid grid-cols-2 gap-3">
                                            <div>
                                                <label className="text-xs uppercase text-muted font-bold">Meta ($)</label>
                                                <input
                                                    type="number"
                                                    className="w-full bg-black/20 border border-white/10 rounded-lg px-3 py-2 text-white focus:border-primary outline-none no-spin"
                                                    placeholder="Opcional"
                                                    value={target}
                                                    onChange={e => setTarget(e.target.value)}
                                                />
                                            </div>
                                            <div>
                                                <label className="text-xs uppercase text-muted font-bold">Inicio ($)</label>
                                                <input
                                                    type="number"
                                                    disabled={!!editingId}
                                                    className={`w-full bg-black/20 border border-white/10 rounded-lg px-3 py-2 text-white focus:border-primary outline-none no-spin ${editingId ? 'opacity-50 cursor-not-allowed' : ''}`}
                                                    placeholder="0"
                                                    value={amount}
                                                    onChange={e => setAmount(e.target.value)}
                                                />
                                            </div>
                                        </div>
                                        <div className="flex justify-end gap-2 mt-2">
                                            <button onClick={resetForm} className="px-3 py-1.5 text-sm text-muted hover:text-white">Cancelar</button>
                                            <button onClick={handleSave} className="px-3 py-1.5 bg-primary text-white rounded-lg text-sm font-bold shadow-lg shadow-primary/20">Guardar</button>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* CONFIRMATION MODAL */}
            {deletingId && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-md animate-in fade-in duration-300">
                    <div className="w-full max-w-sm bg-[#1a1b26] rounded-2xl border border-white/10 p-8 shadow-2xl animate-in zoom-in-95 slide-in-from-bottom-5 duration-300 text-center relative overflow-hidden min-h-[300px] flex flex-col justify-center">

                        {/* Background Glint */}
                        <div className="absolute -top-[50%] -left-[50%] w-[200%] h-[200%] bg-white/5 rotate-12 blur-3xl pointer-events-none" />

                        {showReward ? (
                            <div className="animate-in zoom-in duration-500 flex flex-col items-center">
                                {/* Happy Face Animation */}
                                <div className="relative mb-6 flex justify-center">
                                    <div className="absolute inset-0 bg-emerald-500/20 blur-xl rounded-full" />
                                    <svg width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-emerald-400 relative z-10 animate-[bounce_1s_infinite]">
                                        <circle cx="12" cy="12" r="10" className="opacity-50" />
                                        <path d="M8 9.05v-.1" />
                                        <path d="M16 9.05v-.1" />
                                        <path d="M8 14c1.5 2 4.5 2 8 0" />
                                    </svg>

                                    {/* CSS Confetti */}
                                    <div className="absolute -top-4 -left-4 w-2 h-2 bg-yellow-400 rounded-full animate-[ping_0.8s_infinite] delay-75" />
                                    <div className="absolute -top-2 right-0 w-2 h-2 bg-blue-400 rounded-full animate-[ping_0.8s_infinite] delay-150" />
                                    <div className="absolute bottom-0 -right-4 w-2 h-2 bg-pink-400 rounded-full animate-[ping_0.8s_infinite] delay-300" />
                                </div>

                                <h3 className="text-2xl font-bold text-white mb-2 relative z-10">¡Excelente decisión!</h3>
                                <p className="text-emerald-400 font-medium relative z-10 animate-pulse">
                                    Tu sueño sigue intacto.
                                </p>
                            </div>
                        ) : (
                            <div className="animate-in fade-in duration-300">
                                {/* Sad Face Animation */}
                                <div className="relative mb-6 flex justify-center">
                                    <svg width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-amber-400">
                                        <circle cx="12" cy="12" r="10" className="opacity-50" />
                                        <path d="M8 9.05v-.1" className="animate-[blink_4s_infinite]" />
                                        <path d="M16 9.05v-.1" className="animate-[blink_4s_infinite_0.2s]" />
                                        <path d="M16 16c-0.5 -1.5 -1.5 -2 -4 -2c-2.5 0 -3.5 0.5 -4 2" className="animate-[sad-mouth_3s_ease-in-out_infinite]" />
                                    </svg>
                                </div>

                                <h3 className="text-xl font-bold text-white mb-2 relative z-10">¿Romper el chanchito?</h3>
                                <p className="text-muted text-sm mb-8 leading-relaxed relative z-10">
                                    ¡Espera! ¿Estás seguro de que quieres abandonar este sueño? <br />
                                    El dinero volverá a tu disponible, pero <span className="text-amber-400 font-bold">la meta desaparecerá</span>.
                                </p>

                                <div className="flex flex-col gap-3 relative z-10">
                                    <button
                                        onClick={handleKeepSaving}
                                        className="w-full py-3 bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-white font-bold rounded-xl shadow-lg shadow-orange-500/20 transition-all transform hover:scale-[1.02] active:scale-[0.98]"
                                    >
                                        ¡No! Quiero seguir ahorrando
                                    </button>
                                    <button
                                        onClick={confirmDelete}
                                        className="w-full py-2.5 text-sm text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-xl transition-colors font-medium"
                                    >
                                        Sí, eliminar meta
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            <style>{`
                @keyframes blink {
                    0%, 90%, 100% { transform: scaleY(1); }
                    95% { transform: scaleY(0.1); }
                }
                @keyframes sad-mouth {
                    0%, 100% { d: path("M16 16c-0.5 -1.5 -1.5 -2 -4 -2c-2.5 0 -3.5 0.5 -4 2"); }
                    50% { d: path("M16 16.5c-0.5 -0.5 -1.5 -1 -4 -1c-2.5 0 -3.5 0.5 -4 1.5"); }
                }
            `}</style>
        </>
    )
}
