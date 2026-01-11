import { useState, useEffect, useMemo } from 'react'
import { Plus, Trash2, TrendingDown, Menu, Pencil, Calendar, DollarSign, Receipt, X, CheckCircle, CheckCircle2 } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { AddExpenseModal } from './AddExpenseModal'
import { Sidebar } from './Sidebar'
import { HistoryView } from '../history/HistoryView'
import { StatisticsView } from '../statistics/StatisticsView'
import { SavingsButton, SavingsModal, SavingGoal } from './SavingsComponents'

interface Expense {
    id: number
    description: string
    amount: number
    is_percentage: number // 0 or 1
    category: string
    is_enabled: number
    created_at?: string
    is_paid?: number // 0 or 1
}

export const Dashboard = () => {
    const { user, login } = useAuth()
    const [baseIncome, setBaseIncome] = useState<number | ''>('')
    const [expenses, setExpenses] = useState<Expense[]>([])
    const [savings, setSavings] = useState<SavingGoal[]>([])
    const [currentView, setCurrentView] = useState<'dashboard' | 'history' | 'statistics'>('dashboard')

    // UI State
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [isSidebarOpen, setIsSidebarOpen] = useState(false)
    const [editingExpense, setEditingExpense] = useState<Expense | null>(null)
    const [isReciboOpen, setIsReciboOpen] = useState(false)
    const [isSavingsModalOpen, setIsSavingsModalOpen] = useState(false)

    // Income UI State
    const [showAddIncome, setShowAddIncome] = useState(false) // Acts as "Add Funds Modal"
    const [extraAmount, setExtraAmount] = useState('')

    // Edit Income Modal State
    const [showEditIncomeModal, setShowEditIncomeModal] = useState(false)
    const [tempIncomeStr, setTempIncomeStr] = useState('')

    // Initialize Income
    useEffect(() => {
        if (user) {
            if (user.current_income) setBaseIncome(user.current_income)
        }
    }, [user])

    // Reusable Tithe Calculation Helper
    // Reusable Tithe Calculation Helper
    // Ensures Total Tithe (Paid + Unpaid) matches 10% of Income by adjusting the Unpaid Base Tithe
    const updateTitheIfEnabled = async (totalIncome: number, currentExpenses: Expense[]) => {
        if (!user || user.tithe_enabled === 0) return currentExpenses

        const targetTithe = totalIncome * 0.10

        // Sum ALL existing Tithes (Paid + Unpaid) to see what we have covered
        const currentTitheSum = currentExpenses
            .filter(e => e.category === 'Diezmo')
            .reduce((sum, e) => sum + e.amount, 0)

        // What is missing?
        const shortfall = targetTithe - currentTitheSum

        if (Math.abs(shortfall) < 0.01) return currentExpenses // Balanced

        // We only modify the UNPAID Base Tithe to absorb the difference
        const unpaidBaseTithe = currentExpenses.find(e => e.description === 'Diezmo (Base)' && e.category === 'Diezmo' && (!e.is_paid || e.is_paid === 0))

        let updatedExpenses = [...currentExpenses]

        if (unpaidBaseTithe) {
            // Update existing unpaid base
            const newAmount = Math.max(0, unpaidBaseTithe.amount + shortfall)
            if (Math.abs(unpaidBaseTithe.amount - newAmount) > 0.01) {
                await window.electron.ipcRenderer.invoke('data:edit-expense', { ...unpaidBaseTithe, amount: newAmount, userId: user.id })
                updatedExpenses = updatedExpenses.map(e => e.id === unpaidBaseTithe.id ? { ...e, amount: newAmount } : e)
            }
        } else if (shortfall > 0.01) {
            // Create new Base Tithe if we are short and no editable base exists
            const newExpense = await window.electron.ipcRenderer.invoke('data:add-expense', {
                userId: user.id,
                description: 'Diezmo (Base)',
                amount: shortfall,
                is_percentage: 0,
                category: 'Diezmo',
                is_enabled: 1
            })
            updatedExpenses.push(newExpense)
        }

        return updatedExpenses
    }

    const handleAddExtraArgs = async () => {
        if (!extraAmount || !user) return
        const toAdd = Number(extraAmount)
        const current = Number(baseIncome || 0)
        const newTotal = current + toAdd

        setBaseIncome(newTotal)
        setExtraAmount('')
        setShowAddIncome(false)

        await window.electron.ipcRenderer.invoke('data:update-income', {
            userId: user.id,
            amount: newTotal
        })

        // For Explicit "Add", we create a dedicated "Extra" Tithe row
        let currentLocalExpenses = [...expenses]
        if (user.tithe_enabled !== 0) {
            const extraTithe = toAdd * 0.10
            if (extraTithe > 0) {
                const newExpense = await window.electron.ipcRenderer.invoke('data:add-expense', {
                    userId: user.id,
                    description: 'Diezmo (Extra)',
                    amount: extraTithe,
                    is_percentage: 0,
                    category: 'Diezmo',
                    is_enabled: 1
                })
                currentLocalExpenses.push(newExpense)
            }
        }
        setExpenses(currentLocalExpenses)
    }

    // Handle Full Income Edit (From Modal)
    const handleUpdateIncome = async () => {
        if (!user) return
        const newAmount = Number(tempIncomeStr)

        setBaseIncome(newAmount)
        setShowEditIncomeModal(false)

        await window.electron.ipcRenderer.invoke('data:update-income', {
            userId: user.id,
            amount: newAmount
        })
        // Update Tithe
        const newExpenses = await updateTitheIfEnabled(newAmount, expenses)
        setExpenses(newExpenses)
    }

    // Toggle Expense Paid
    const handleToggleExpense = async (id: number, currentStatus: number) => {
        const newVal = currentStatus === 1 ? 0 : 1
        setExpenses(prev => prev.map(e => e.id === id ? { ...e, is_paid: newVal } : e))
        await window.electron.ipcRenderer.invoke('data:toggle-expense-paid', { id, isPaid: newVal })
    }

    // Load expenses
    useEffect(() => {
        if (user) {
            Promise.all([
                window.electron.ipcRenderer.invoke('data:get-expenses', user.id),
                window.electron.ipcRenderer.invoke('data:get-savings', user.id)
            ]).then(([expData, savData]) => {
                setExpenses(expData)
                setSavings(savData)
            }).catch(console.error)
        }
    }, [user])

    // Refresh Savings Helper
    const refreshSavings = async (userId: number) => {
        const data = await window.electron.ipcRenderer.invoke('data:get-savings', userId)
        setSavings(data)
    }

    const handleAddOrUpdate = async (data: any) => {
        if (!user) return
        try {
            if (data.id) {
                // UPDATE
                await window.electron.ipcRenderer.invoke('data:edit-expense', { ...data, userId: user.id })
                setExpenses(prev => prev.map(e => e.id === data.id ? { ...e, ...data } : e))
            } else {
                // CREATE
                const newExpense = await window.electron.ipcRenderer.invoke('data:add-expense', { userId: user.id, ...data })
                setExpenses(prev => [...prev, newExpense])
            }
        } catch (err) {
            console.error(err)
            alert("Error al guardar")
        }
        setEditingExpense(null)
    }

    const handleDelete = async (id: number) => {
        try {
            await window.electron.ipcRenderer.invoke('data:delete-expense', id)
            setExpenses(prev => prev.filter(e => e.id !== id))
        } catch (err) {
            console.error(err)
        }
    }

    const openForEdit = (expense: Expense) => {
        setEditingExpense(expense)
        setIsModalOpen(true)
    }

    const handleCloseModal = () => {
        setIsModalOpen(false)
        setEditingExpense(null)
    }

    const isToday = (dateStr?: string) => {
        if (!dateStr) return false
        const today = new Date().toISOString().split('T')[0]
        return dateStr === today
    }

    // --- SEQUENTIAL CALCULATION ENGINE ---
    const calculations = useMemo(() => {
        const income = Number(baseIncome) || 0
        const totalSavings = savings.reduce((sum, s) => sum + s.current_amount, 0)
        let runningRemainder = income - totalSavings // Deduct savings first? No, usually income - expenses - savings. But to "Block" it, we can treat it as a deduction.
        // Actually, if I have 100 income, and 20 savings, I have 80 available.
        // Expenses should be deducted from that 80 or from the 100?
        // Usually Expenses are real spend. Savings are "reserved".
        // Let's do: Income - Savings - Expenses = Final Available.

        // Reset running remainder to (Income - Savings) to ensure percentage calcs (like Tithe) are based on... wait.
        // Tithe usually is on GROSS income.
        // So percentage expenses should likely be calculated on INCOME, not (Income - Savings).
        // Let's calculate expenses based on Income, then subtract everything.

        runningRemainder = income
        let totalExpenses = 0

        const processedExpenses = expenses.map(exp => {
            let deduction = 0
            if (Number(exp.is_percentage) === 1) {
                deduction = runningRemainder * (exp.amount / 100)
            } else {
                deduction = exp.amount
            }
            runningRemainder -= deduction
            totalExpenses += deduction
            return { ...exp, deductionValue: deduction }
        })

        const totalDeductions = totalExpenses
        const finalBalance = income - totalDeductions - totalSavings

        return {
            processedExpenses,
            totalExpenses,
            totalDeductions,
            finalBalance,
            totalSavings
        }
    }, [baseIncome, expenses, savings])

    return (
        <div className="flex h-screen w-full bg-background text-text overflow-hidden">
            <Sidebar
                isOpen={isSidebarOpen}
                onClose={() => setIsSidebarOpen(false)}
                onOpenAddExpense={() => {
                    setCurrentView('dashboard')
                    setEditingExpense(null)
                    setIsModalOpen(true)
                }}
                currentView={currentView}
                onNavigate={setCurrentView}
                onCloseDay={async () => {
                    if (!user) return
                    const totals = {
                        income: Number(baseIncome) || 0,
                        expenses: calculations.totalExpenses,
                        balance: calculations.finalBalance
                    }
                    try {
                        const result = await window.electron.ipcRenderer.invoke('data:manual-close-day', { userId: user.id, totals })
                        // Soft Reset with Carry Over
                        setExpenses([])
                        const nextIncome = result?.newIncome ?? 0
                        setBaseIncome(nextIncome)
                        if (login) login({ ...user, current_income: nextIncome })
                    } catch (e) {
                        console.error(e)
                    }
                }}
            />

            {currentView === 'history' && user ? (
                <HistoryView userId={user.id} onBack={() => setCurrentView('dashboard')} />
            ) : currentView === 'statistics' && user ? (
                <StatisticsView userId={user.id} onBack={() => setCurrentView('dashboard')} />
            ) : (
                <>
                    <AddExpenseModal
                        isOpen={isModalOpen}
                        onClose={handleCloseModal}
                        onAdd={handleAddOrUpdate}
                        initialData={editingExpense}
                    />

                    <div className="flex-1 flex flex-col h-full w-full max-w-5xl mx-auto p-4 md:p-6 gap-6 overflow-hidden">
                        <header className="flex justify-between items-center bg-surface/50 backdrop-blur-md p-4 rounded-xl border border-white/5 shrink-0 shadow-lg relative z-20">
                            <div className="flex items-center gap-4">
                                <button onClick={() => setIsSidebarOpen(true)} className="p-2 text-white hover:bg-white/10 rounded-lg transition-colors">
                                    <Menu size={24} />
                                </button>
                                <div>
                                    <h2 className="text-lg font-bold text-white leading-tight">Hola, {user?.username}</h2>
                                    <p className="text-xs text-muted">Panel de Control</p>
                                </div>
                            </div>

                            <SavingsButton
                                onClick={() => setIsSavingsModalOpen(true)}
                                totalSavings={calculations.totalSavings}
                            />

                            <div className="flex items-center gap-4 md:gap-6">
                                <div className={`hidden md:flex flex-col items-end mr-4 px-5 py-3 rounded-xl transition-all duration-500 rgb-border shadow-[0_0_30px_rgba(0,0,0,0.5)] bg-transparent`}>
                                    <span className="text-[10px] text-muted uppercase tracking-widest font-bold mb-0.5 relative z-10">Disponible Real</span>
                                    <span key={calculations.finalBalance} className={`text-3xl font-black font-mono tracking-tight relative z-10 ${calculations.finalBalance < 0 ? 'text-red-400' : 'text-emerald-400'} animate-in slide-in-from-top-2 fade-in duration-300`}>
                                        ${calculations.finalBalance.toLocaleString()}
                                    </span>
                                </div>
                                <button
                                    onClick={() => setIsReciboOpen(true)}
                                    className="flex items-center gap-2 text-xs font-bold text-white bg-surface hover:bg-surface/80 border border-white/10 px-4 py-2 rounded-lg transition-all"
                                    title="Ver Desglose Detallado"
                                >
                                    <Receipt size={18} className="text-emerald-400" /> <span className="hidden sm:inline">DESGLOSE</span>
                                </button>
                                <button
                                    onClick={() => { setEditingExpense(null); setIsModalOpen(true); }}
                                    className="flex items-center gap-1.5 text-xs font-bold text-white bg-primary hover:bg-primary/80 px-4 py-2 rounded-lg transition-all shadow-lg shadow-primary/20"
                                >
                                    <Plus size={16} /> <span className="hidden sm:inline">AGREGAR</span>
                                </button>
                            </div>
                        </header>

                        <div className="flex-1 flex flex-col gap-6 min-h-0 overflow-hidden">

                            {/* INCOME CONTROL CARD */}
                            <div className="bg-surface p-6 rounded-xl border border-white/5 shadow-lg shrink-0 relative group/income overflow-hidden">
                                <div className="flex justify-between items-start mb-2">
                                    <label className="text-xs text-muted uppercase tracking-widest font-bold">Ingreso Mensual</label>
                                    {user?.tithe_enabled === 1 && <span className="text-[10px] text-emerald-400/50 uppercase tracking-widest font-bold border border-emerald-500/20 px-2 py-0.5 rounded-full">Diezmo Auto</span>}
                                </div>

                                <div className="flex items-center gap-4 border-b border-white/10 pb-2 relative h-14">
                                    <span className="text-3xl text-muted font-light">$</span>

                                    {/* Always Read-Only H1 */}
                                    <h1 className="text-4xl font-bold text-white tracking-tight truncate flex-1 animate-in fade-in duration-200">
                                        {(Number(baseIncome) || 0).toLocaleString()}
                                    </h1>

                                    {/* Actions */}
                                    <div className="flex items-center gap-2">
                                        <button
                                            onClick={() => setShowAddIncome(true)}
                                            className="p-2 bg-primary hover:bg-primary/90 text-white rounded-lg shadow-lg shadow-primary/20 transition-all flex items-center gap-2"
                                            title="Sumar al ingreso"
                                        >
                                            <Plus size={20} />
                                            <span className="text-sm font-bold hidden sm:inline">Sumar</span>
                                        </button>

                                        <button
                                            onClick={() => {
                                                setTempIncomeStr(String(baseIncome));
                                                setShowEditIncomeModal(true);
                                            }}
                                            className="p-2 text-muted hover:text-white hover:bg-white/10 rounded-lg transition-all"
                                            title="Editar monto manualmente"
                                        >
                                            <Pencil size={18} />
                                        </button>
                                    </div>
                                </div>

                                {/* Add Income Overlay (Inline) */}
                                {showAddIncome && (
                                    <div className="absolute inset-x-0 bottom-0 top-[40%] bg-[#1a1b26] border-t border-white/10 p-4 flex items-center gap-4 animate-in slide-in-from-bottom-10 shadow-2xl z-20">
                                        <span className="text-muted text-sm font-bold uppercase">Sumar:</span>
                                        <div className="flex items-center gap-1 bg-white/5 rounded-lg px-3 py-2 flex-1 border border-white/10 focus-within:border-primary/50 transition-colors">
                                            <span className="text-emerald-400 font-bold">+ $</span>
                                            <input
                                                autoFocus
                                                type="number"
                                                value={extraAmount}
                                                onChange={(e) => setExtraAmount(e.target.value)}
                                                placeholder="Monto..."
                                                className="bg-transparent text-white outline-none w-full font-medium"
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter') handleAddExtraArgs()
                                                    if (e.key === 'Escape') { setShowAddIncome(false); setExtraAmount(''); }
                                                }}
                                            />
                                        </div>
                                        <button onClick={handleAddExtraArgs} className="p-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg transition-colors"><CheckCircle size={20} /></button>
                                        <button onClick={() => { setShowAddIncome(false); setExtraAmount(''); }} className="p-2 text-red-400 hover:bg-red-400/10 rounded-lg transition-colors"><X size={20} /></button>
                                    </div>
                                )}
                            </div>

                            <div className="bg-surface rounded-xl border border-white/5 flex-1 flex flex-col overflow-hidden min-h-0 shadow-lg">
                                <div className="p-4 border-b border-white/5 flex justify-between items-center bg-surface/50">
                                    <h3 className="font-semibold text-sm flex items-center gap-2">
                                        <TrendingDown size={16} className="text-accent" /> Gastos Mensuales
                                    </h3>
                                    <span className="text-xs text-muted">{expenses.length} movimientos</span>
                                </div>

                                <div className="flex-1 overflow-y-auto p-4 space-y-2 custom-scrollbar">
                                    {calculations.processedExpenses.map((expense) => {
                                        const isPaid = expense.is_paid === 1;
                                        const isTitheType = expense.category === 'Diezmo';
                                        return (
                                            <div key={expense.id} className={`group flex justify-between items-center p-3 rounded-lg border transition-all ${isPaid ? 'bg-background/20 border-transparent opacity-60' : 'bg-background/40 hover:bg-background/60 border-transparent hover:border-white/5'} ${isTitheType ? 'border-l-2 border-l-emerald-500' : ''}`}>
                                                <div className="flex items-center gap-3">
                                                    <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center text-xs font-bold text-muted">
                                                        {isTitheType ? <DollarSign size={14} className="text-emerald-400" /> : expense.category.substring(0, 1)}
                                                    </div>
                                                    <div>
                                                        <p className={`font-medium text-sm ${isPaid ? 'text-muted line-through' : (isTitheType ? 'text-emerald-100' : 'text-text')}`}>
                                                            {expense.description}
                                                        </p>
                                                        <div className="flex items-center gap-2 text-xs text-muted">
                                                            <span>{Number(expense.is_percentage) === 1 ? `${expense.amount}%` : 'Fijo'}</span>
                                                            <span className="w-1 h-1 rounded-full bg-white/20" />
                                                            <span>{expense.category}</span>
                                                            {expense.created_at && (
                                                                <>
                                                                    <span className="w-1 h-1 rounded-full bg-white/20" />
                                                                    <span className="flex items-center gap-0.5 opacity-70">
                                                                        <Calendar size={10} /> {expense.created_at}
                                                                    </span>
                                                                </>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-3">
                                                    <p className={`font-bold text-sm ${isPaid ? 'text-muted line-through' : (isTitheType ? 'text-emerald-400' : 'text-red-400')}`}>
                                                        -${expense.deductionValue.toLocaleString()}
                                                    </p>
                                                    <div className="flex items-center">
                                                        {!isPaid && !isTitheType ? (
                                                            <div className="flex items-center opacity-0 group-hover:opacity-100 transition-opacity mr-2 border-r border-white/10 pr-2">
                                                                {isToday(expense.created_at) && (
                                                                    <button
                                                                        onClick={() => openForEdit(expense)}
                                                                        className="p-1.5 text-muted hover:text-blue-400 hover:bg-blue-400/10 rounded transition-all mr-1"
                                                                        title="Editar (Solo hoy)"
                                                                    >
                                                                        <Pencil size={14} />
                                                                    </button>
                                                                )}
                                                                <button
                                                                    onClick={() => handleDelete(expense.id)}
                                                                    className="p-1.5 text-muted hover:text-red-500 hover:bg-red-500/10 rounded transition-all"
                                                                >
                                                                    <Trash2 size={14} />
                                                                </button>
                                                            </div>
                                                        ) : <div className="mr-2"></div>}
                                                        <button
                                                            onClick={() => !isPaid && handleToggleExpense(expense.id, expense.is_paid || 0)}
                                                            disabled={isPaid}
                                                            className={`p-1.5 rounded-full transition-colors ${isPaid ? 'text-emerald-500 cursor-default opacity-80' : 'text-muted hover:text-emerald-500 group-hover:text-white/50'}`}
                                                            title={isPaid ? "Pagado (Finalizado)" : "Marcar como pagado"}
                                                        >
                                                            {isPaid ? <CheckCircle2 size={18} /> : <CheckCircle size={18} />}
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        )
                                    })}
                                    {expenses.length === 0 && (
                                        <div className="flex flex-col items-center justify-center p-8 opacity-50">
                                            <p className="text-sm text-muted mb-2">Sin gastos registrados</p>
                                            <button onClick={() => { setEditingExpense(null); setIsModalOpen(true); }} className="text-primary text-xs underline">Empezar ahora</button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* EDIT INCOME MODAL */}
                    {showEditIncomeModal && (
                        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
                            <div className="bg-[#1a1b26] border border-white/10 rounded-2xl w-full max-w-sm shadow-2xl p-6 animate-in zoom-in-95 duration-200">
                                <h3 className="text-white font-bold mb-4 flex items-center gap-2">
                                    <Pencil size={18} className="text-primary" /> Editar Ingreso
                                </h3>

                                <div className="bg-surface border border-white/10 rounded-xl px-4 py-2 mb-6 focus-within:border-primary/50 transition-colors">
                                    <label className="text-[10px] text-muted uppercase font-bold tracking-wider">Monto Total</label>
                                    <div className="flex items-center gap-2">
                                        <span className="text-muted text-xl">$</span>
                                        <input
                                            autoFocus
                                            type="number"
                                            value={tempIncomeStr}
                                            onChange={(e) => setTempIncomeStr(e.target.value)}
                                            className="w-full bg-transparent text-white text-2xl font-bold outline-none"
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') handleUpdateIncome()
                                                if (e.key === 'Escape') setShowEditIncomeModal(false)
                                            }}
                                        />
                                    </div>
                                </div>

                                <div className="flex justify-end gap-3">
                                    <button
                                        onClick={() => setShowEditIncomeModal(false)}
                                        className="px-4 py-2 text-sm font-medium text-muted hover:text-white transition-colors"
                                    >
                                        Cancelar
                                    </button>
                                    <button
                                        onClick={handleUpdateIncome}
                                        className="px-4 py-2 bg-primary hover:bg-primary/90 text-white rounded-lg font-bold text-sm shadow-lg shadow-primary/20 transition-all"
                                    >
                                        Actualizar
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {isReciboOpen && (
                        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
                            <div className="bg-[#1a1b26] border border-white/10 rounded-2xl w-full max-w-md shadow-2xl flex flex-col max-h-[85vh] animate-in zoom-in-95 duration-200">
                                <div className="p-4 border-b border-white/10 flex justify-between items-center bg-surface/50 rounded-t-2xl">
                                    <h3 className="font-bold text-white flex items-center gap-2">
                                        <Receipt size={18} className="text-emerald-400" /> Desglose Detallado
                                    </h3>
                                    <button onClick={() => setIsReciboOpen(false)} className="p-1 text-muted hover:text-white hover:bg-white/10 rounded-lg transition-colors"><X size={20} /></button>
                                </div>
                                <div className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-4">
                                    <div className="pb-4 border-b border-white/10 border-dashed">
                                        <div className="flex justify-between items-center text-sm mb-2"><span className="text-muted">Ingreso Total</span><span className="text-white font-bold text-lg">${Number(baseIncome || 0).toLocaleString()}</span></div>
                                        <div className="flex justify-between items-center text-sm"><span className="text-muted">Gasto Total</span><span className="text-red-400 font-bold">-${calculations.totalDeductions.toLocaleString()}</span></div>
                                    </div>
                                    <div className="space-y-3">
                                        {calculations.processedExpenses.map(exp => (
                                            <div key={exp.id} className="flex justify-between items-center text-sm">
                                                <div>
                                                    <p className={`font-medium ${exp.is_paid === 1 ? 'text-muted line-through' : 'text-white/90'}`}>{exp.description}</p>
                                                    <p className="text-[11px] text-muted">{Number(exp.is_percentage) === 1 ? `Calculado: ${exp.amount}%` : `Monto Fijo`} • {exp.category}</p>
                                                </div>
                                                <span className={`font-medium ${exp.is_paid === 1 ? 'text-muted line-through' : 'text-red-400'}`}>-${exp.deductionValue.toLocaleString()}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                                <div className={`p-6 border-t border-white/10 rounded-b-2xl ${calculations.finalBalance < 0 ? 'bg-red-500/10' : 'bg-emerald-500/10'}`}>
                                    <div className="flex justify-between items-end"><span className="text-xs font-bold uppercase tracking-widest text-muted">Disponible Real</span><span className={`text-3xl font-bold ${calculations.finalBalance < 0 ? 'text-red-400' : 'text-emerald-400'}`}>${calculations.finalBalance.toLocaleString()}</span></div>
                                </div>
                            </div>
                        </div>
                    )}

                    <SavingsModal
                        isOpen={isSavingsModalOpen}
                        onClose={() => setIsSavingsModalOpen(false)}
                        savings={savings}
                        onUpdate={refreshSavings}
                    />
                </>
            )}
        </div>
    )
}
