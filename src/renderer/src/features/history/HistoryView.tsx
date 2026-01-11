import { useState, useEffect } from 'react'
import { Calendar, TrendingDown, TrendingUp, ChevronDown, ChevronUp, Receipt } from 'lucide-react'

interface HistoryRecord {
    id: number
    date: string
    created_at: string
    total_income: number
    total_expenses: number
    final_balance: number
    data_json: string
}

interface HistoryViewProps {
    userId: number
    onBack: () => void
}

export const HistoryView = ({ userId, onBack }: HistoryViewProps) => {
    const [records, setRecords] = useState<HistoryRecord[]>([])
    const [expandedIds, setExpandedIds] = useState<number[]>([])
    const [filterMonth, setFilterMonth] = useState(new Date().getMonth() + 1)
    const [filterYear, setFilterYear] = useState(new Date().getFullYear())

    useEffect(() => {
        loadHistory()
    }, [userId, filterMonth, filterYear])

    const loadHistory = async () => {
        try {
            const data = await window.electron.ipcRenderer.invoke('data:get-history', {
                userId,
                month: filterMonth,
                year: filterYear
            })
            setRecords(data)
        } catch (error) {
            console.error("Failed to load history", error)
        }
    }

    const toggleExpand = (id: number) => {
        setExpandedIds(prev =>
            prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
        )
    }

    // Grouping Logic
    const groupedRecords = records.reduce((acc, record) => {
        // record.date is YYYY-MM-DD
        if (!acc[record.date]) {
            acc[record.date] = []
        }
        acc[record.date].push(record)
        return acc
    }, {} as Record<string, HistoryRecord[]>)

    const months = [
        "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
        "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
    ]

    return (
        <div className="flex flex-col h-full w-full max-w-5xl mx-auto p-4 md:p-6 gap-6 overflow-hidden animate-in fade-in duration-300">
            {/* HEADER */}
            <header className="flex justify-between items-center bg-surface/50 backdrop-blur-md p-4 rounded-xl border border-white/5 shadow-lg">
                <div className="flex items-center gap-3">
                    <button onClick={onBack} className="p-2 hover:bg-white/10 rounded-lg text-muted hover:text-white transition-colors">
                        <ChevronDown className="rotate-90" size={24} />
                    </button>
                    <div className="p-2 bg-emerald-500/10 rounded-lg text-emerald-400">
                        <Calendar size={24} />
                    </div>
                    <div>
                        <h2 className="text-xl font-bold text-white">Historial Diario</h2>
                        <p className="text-xs text-muted">Consultar cierres anteriores</p>
                    </div>
                </div>

                <div className="flex gap-2">
                    <select
                        value={filterMonth}
                        onChange={(e) => setFilterMonth(Number(e.target.value))}
                        className="bg-surface border border-white/10 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-primary/50"
                    >
                        {months.map((m, i) => (
                            <option key={i} value={i + 1}>{m}</option>
                        ))}
                    </select>
                    <select
                        value={filterYear}
                        onChange={(e) => setFilterYear(Number(e.target.value))}
                        className="bg-surface border border-white/10 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-primary/50"
                    >
                        <option value={2025}>2025</option>
                        <option value={2026}>2026</option>
                        <option value={2027}>2027</option>
                    </select>
                </div>
            </header>

            {/* LIST */}
            <div className="flex-1 overflow-y-auto custom-scrollbar space-y-6 pr-2">
                {Object.keys(groupedRecords).length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-64 opacity-50">
                        <Receipt size={64} className="mb-4 text-muted" />
                        <p className="text-muted">No hay registros para este mes.</p>
                    </div>
                ) : (
                    // Iterate Groups
                    Object.entries(groupedRecords).map(([date, dayRecords]) => (
                        <div key={date} className="space-y-3">
                            {/* Date Header */}
                            <div className="flex items-center gap-3 px-2">
                                <div className="h-px flex-1 bg-white/10"></div>
                                <span className="text-sm font-bold text-muted uppercase tracking-widest">
                                    {new Date(date).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })}
                                    {/* timeZone UTC to avoid shift due to local offset if the stored date string is simple YYYY-MM-DD */}
                                </span>
                                <div className="h-px flex-1 bg-white/10"></div>
                            </div>

                            {/* Records for this day */}
                            {dayRecords.map(record => {
                                const isExpanded = expandedIds.includes(record.id)
                                const expensesList = JSON.parse(record.data_json || '[]')
                                const timeLabel = record.created_at
                                    ? new Date(record.created_at.replace(' ', 'T') + 'Z').toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
                                    : 'Cierre Manual'

                                return (
                                    <div key={record.id} className="bg-surface/50 border border-white/5 rounded-xl overflow-hidden shadow-sm transition-all hover:border-white/10">
                                        <div
                                            onClick={() => toggleExpand(record.id)}
                                            className="p-4 flex items-center justify-between cursor-pointer hover:bg-white/5 transition-colors"
                                        >
                                            <div className="flex items-center gap-4">
                                                <div className={`w-12 px-2 py-1 rounded-lg flex items-center justify-center font-bold text-xs bg-white/5 text-muted border border-white/5`}>
                                                    {timeLabel}
                                                </div>
                                                <div>
                                                    <p className="font-bold text-white capitalize">
                                                        Cierre de Caja
                                                    </p>
                                                    <div className="flex gap-3 text-xs text-muted">
                                                        <span className="flex items-center gap-1"><TrendingUp size={10} className="text-emerald-400" /> ${record.total_income.toLocaleString()}</span>
                                                        <span className="flex items-center gap-1"><TrendingDown size={10} className="text-red-400" /> {expensesList.length} movs.</span>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-4">
                                                <div className="text-right">
                                                    <p className="text-[10px] text-muted uppercase tracking-wider font-bold">Saldo Final</p>
                                                    <p className={`font-mono font-bold text-lg ${record.final_balance >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                                                        ${record.final_balance.toLocaleString()}
                                                    </p>
                                                </div>
                                                {isExpanded ? <ChevronUp size={20} className="text-muted" /> : <ChevronDown size={20} className="text-muted" />}
                                            </div>
                                        </div>

                                        {/* DETAILS */}
                                        {isExpanded && (
                                            <div className="bg-black/20 border-t border-white/5 p-4 animate-in slide-in-from-top-2">
                                                <h4 className="text-xs font-bold text-muted uppercase tracking-widest mb-3">Detalle de Movimientos</h4>
                                                <div className="space-y-2">
                                                    {expensesList.length === 0 ? (
                                                        <p className="text-xs text-muted italic">Sin movimientos registrados.</p>
                                                    ) : (
                                                        expensesList.map((exp: any, idx: number) => (
                                                            <div key={idx} className="flex justify-between items-center text-sm p-2 rounded bg-white/5">
                                                                <div className="flex items-center gap-2">
                                                                    <div className="w-1 h-1 rounded-full bg-white/30" />
                                                                    <span className="text-white/80">{exp.description}</span>
                                                                    <span className="text-[10px] bg-white/10 px-1.5 rounded text-muted">{exp.category}</span>
                                                                </div>
                                                                <span className="text-red-400 font-medium">-${exp.amount.toLocaleString()}</span>
                                                            </div>
                                                        ))
                                                    )}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )
                            })}
                        </div>
                    ))
                )}
            </div>
        </div>
    )
}
