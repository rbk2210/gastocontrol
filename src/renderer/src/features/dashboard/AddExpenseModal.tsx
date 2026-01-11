import React, { useState } from 'react'
import { X, DollarSign, Percent, Tag, Save } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'

interface Props {
    isOpen: boolean
    onClose: () => void
    onAdd: (data: any) => void
    initialData?: any
}

const CATEGORIES = ['General', 'Alimentación', 'Transporte', 'Servicios', 'Deudas', 'Ahorro', 'Otro']

export const AddExpenseModal = ({ isOpen, onClose, onAdd, initialData }: Props) => {
    const [description, setDescription] = useState('')
    const [amount, setAmount] = useState('')
    const [isPercentage, setIsPercentage] = useState(false)
    const [category, setCategory] = useState('General')

    // Effect to load initial data for editing
    React.useEffect(() => {
        if (isOpen && initialData) {
            setDescription(initialData.description)
            setAmount(initialData.amount.toString())
            // database stores 1/0, but it might come as boolean depending on previous fix
            // Safety check:
            const isPercent = initialData.is_percentage === 1 || initialData.is_percentage === true || initialData.is_percentage === '1'
            setIsPercentage(isPercent)
            setCategory(initialData.category)
        } else if (isOpen && !initialData) {
            // Reset for new entry
            setDescription('')
            setAmount('')
            setIsPercentage(false)
            setCategory('General')
        }
    }, [isOpen, initialData])

    if (!isOpen) return null

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        if (!description || !amount) return

        onAdd({
            id: initialData?.id, // Pass ID if editing
            description,
            amount: parseFloat(amount),
            is_percentage: isPercentage ? 1 : 0,
            category
        })

        if (!initialData) {
            // Only clear if it was an "Add" operation, if edit, we might want to keep until closed or let parent handle
            setDescription('')
            setAmount('')
            setCategory('General')
        }
        onClose()
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-[#1a1b26] w-full max-w-md rounded-2xl border border-white/10 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
                {/* Header */}
                <div className="p-4 border-b border-white/10 flex justify-between items-center bg-white/5">
                    <h3 className="text-white font-semibold flex items-center gap-2">
                        <DollarSign size={18} className="text-emerald-400" />
                        {initialData ? 'Editar Gasto' : 'Nuevo Gasto'}
                    </h3>
                    <button onClick={onClose} className="text-muted hover:text-white transition-colors">
                        <X size={20} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-5">

                    {/* Description */}
                    <Input
                        label="Descripción"
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="Ej. Alquiler, Supermercado..."
                        autoFocus
                    />

                    <div className="grid grid-cols-2 gap-4">
                        {/* Amount */}
                        <div>
                            <label className="block text-xs font-medium text-muted mb-1.5 uppercase tracking-wider">Monto / %</label>
                            <div className="relative">
                                <input
                                    type="number"
                                    value={amount}
                                    onChange={(e) => setAmount(e.target.value)}
                                    placeholder="0.00"
                                    className="w-full bg-background/50 border border-white/10 rounded-lg pl-3 pr-10 py-2.5 text-white outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all font-mono"
                                />
                                <div className="absolute right-3 top-1/2 -translate-y-1/2 text-muted">
                                    {isPercentage ? <Percent size={14} /> : <span className="text-xs">$</span>}
                                </div>
                            </div>
                        </div>

                        {/* Category */}
                        <div>
                            <label className="block text-xs font-medium text-muted mb-1.5 uppercase tracking-wider">Categoría</label>
                            <div className="relative">
                                <select
                                    value={category}
                                    onChange={(e) => setCategory(e.target.value)}
                                    className="w-full bg-background/50 border border-white/10 rounded-lg pl-3 pr-8 py-2.5 text-white outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all appearance-none cursor-pointer text-sm"
                                >
                                    {CATEGORIES.map(cat => (
                                        <option key={cat} value={cat} className="bg-[#1a1b26]">{cat}</option>
                                    ))}
                                </select>
                                <div className="absolute right-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none">
                                    <Tag size={14} />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Type Toggle */}
                    <div className="bg-white/5 p-1 rounded-lg flex">
                        <button
                            type="button"
                            onClick={() => setIsPercentage(false)}
                            className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-md text-sm font-medium transition-all ${!isPercentage ? 'bg-emerald-600 text-white shadow-lg' : 'text-muted hover:text-white'}`}
                        >
                            <DollarSign size={16} /> Fijo ($)
                        </button>
                        <button
                            type="button"
                            onClick={() => setIsPercentage(true)}
                            className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-md text-sm font-medium transition-all ${isPercentage ? 'bg-blue-600 text-white shadow-lg' : 'text-muted hover:text-white'}`}
                        >
                            <Percent size={16} /> Porcentaje (%)
                        </button>
                    </div>

                    <div className="pt-2">
                        <Button type="submit" className="w-full bg-primary hover:bg-primary/90">
                            <Save size={18} className="mr-2" /> {initialData ? 'Actualizar Gasto' : 'Guardar Gasto'}
                        </Button>
                    </div>
                </form>
            </div>
        </div>
    )
}
