import { useState, useEffect, useMemo } from 'react'
import { ArrowLeft, Calendar, PieChart as PieChartIcon, TrendingUp, TrendingDown, DollarSign, Loader2, X, List } from 'lucide-react'
import {
    Chart as ChartJS,
    ArcElement,
    Tooltip,
    Legend,
    CategoryScale,
    LinearScale,
    Title
} from 'chart.js'
import { Pie } from 'react-chartjs-2'

ChartJS.register(
    ArcElement,
    Tooltip,
    Legend,
    CategoryScale,
    LinearScale,
    Title
)

interface StatisticsViewProps {
    userId: number
    onBack: () => void
}

interface DailyRecord {
    id: number
    date: string
    total_income: number
    total_expenses: number
    final_balance: number
    data_json: string // stringified expense templates
}

export const StatisticsView = ({ userId, onBack }: StatisticsViewProps) => {
    const [history, setHistory] = useState<DailyRecord[]>([])
    const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1)
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear())
    const [isLoading, setIsLoading] = useState(true)
    const [showDetailsModal, setShowDetailsModal] = useState(false)

    const fetchHistory = async () => {
        setIsLoading(true)
        try {
            const data = await window.electron.ipcRenderer.invoke('data:get-history', {
                userId,
                month: selectedMonth,
                year: selectedYear
            })
            setHistory(data)
        } catch (error) {
            console.error(error)
        } finally {
            setIsLoading(false)
        }
    }

    useEffect(() => {
        fetchHistory()
    }, [userId, selectedMonth, selectedYear])

    // --- AGGREGATION LOGIC ---
    const stats = useMemo(() => {
        let totalMonthIncome = 0
        let totalMonthExpenses = 0
        const categoryTotals: Record<string, number> = {}

        history.forEach(record => {
            totalMonthIncome += record.total_income
            totalMonthExpenses += record.total_expenses

            try {
                const expenses = JSON.parse(record.data_json)
                expenses.forEach((exp: any) => {
                    let amount = 0;
                    if (exp.is_percentage === 1) {
                        amount = record.total_income * (exp.amount / 100);
                    } else {
                        amount = exp.amount;
                    }

                    const cat = exp.category || 'Otros';
                    categoryTotals[cat] = (categoryTotals[cat] || 0) + amount;
                })
            } catch (e) {
                console.error("Error parsing details", e)
            }
        })

        return {
            totalMonthIncome,
            totalMonthExpenses,
            categoryTotals
        }
    }, [history])

    // --- CHART DATA ---
    const pieData = {
        labels: Object.keys(stats.categoryTotals),
        datasets: [
            {
                data: Object.values(stats.categoryTotals),
                backgroundColor: [
                    '#10B981', // Emerald
                    '#3B82F6', // Blue
                    '#F59E0B', // Amber
                    '#EC4899', // Pink
                    '#8B5CF6', // Violet
                    '#EF4444', // Red
                    '#6366F1', // Indigo
                    '#14B8A6', // Teal
                ],
                borderColor: '#1a1b26',
                borderWidth: 2,
            },
        ],
    }

    const pieOptions = {
        plugins: {
            legend: {
                position: 'right' as const,
                labels: {
                    color: '#94a3b8',
                    font: {
                        family: 'Inter, sans-serif',
                        size: 12
                    },
                    padding: 20,
                    usePointStyle: true
                }
            }
        },
        maintainAspectRatio: false
    }

    const months = [
        "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
        "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
    ]

    return (
        <div className="flex flex-col h-full w-full max-w-6xl mx-auto p-6 gap-6 overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between shrink-0">
                <div className="flex items-center gap-4">
                    <button
                        onClick={onBack}
                        className="p-2 text-muted hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                    >
                        <ArrowLeft size={20} />
                    </button>
                    <div>
                        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                            <PieChartIcon className="text-primary" /> Estadísticas
                        </h1>
                        <p className="text-sm text-muted">Análisis mensual de tus finanzas</p>
                    </div>
                </div>

                {/* Filters */}
                <div className="flex gap-2">
                    <div className="relative">
                        <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" size={16} />
                        <select
                            value={selectedMonth}
                            onChange={(e) => setSelectedMonth(Number(e.target.value))}
                            className="pl-10 pr-4 py-2 bg-surface border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-primary appearance-none cursor-pointer hover:bg-white/5 transition-colors"
                        >
                            {months.map((m, i) => (
                                <option key={i} value={i + 1} className="bg-slate-800 text-white">{m}</option>
                            ))}
                        </select>
                    </div>

                    <select
                        value={selectedYear}
                        onChange={(e) => setSelectedYear(Number(e.target.value))}
                        className="px-4 py-2 bg-surface border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-primary cursor-pointer hover:bg-white/5 transition-colors"
                    >
                        {Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i).map(y => (
                            <option key={y} value={y} className="bg-slate-800 text-white">{y}</option>
                        ))}
                    </select>
                </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 shrink-0">
                <div className="bg-surface border border-white/5 p-5 rounded-2xl relative overflow-hidden group">
                    <div className="absolute top-0 right-0 p-4 opacity-30 group-hover:opacity-50 transition-opacity">
                        <TrendingUp size={48} className="text-emerald-500" />
                    </div>
                    <p className="text-sm text-muted font-medium mb-1">Ingresos Totales</p>
                    <p className="text-2xl font-bold text-emerald-400">
                        ${stats.totalMonthIncome.toLocaleString('es-AR')}
                    </p>
                    <p className="text-xs text-white/40 mt-1">Este mes</p>
                </div>

                <div className="bg-surface border border-white/5 p-5 rounded-2xl relative overflow-hidden group">
                    <div className="absolute top-0 right-0 p-4 opacity-30 group-hover:opacity-50 transition-opacity">
                        <TrendingDown size={48} className="text-rose-500" />
                    </div>
                    <p className="text-sm text-muted font-medium mb-1">Gastos Totales</p>
                    <p className="text-2xl font-bold text-rose-400">
                        ${stats.totalMonthExpenses.toLocaleString('es-AR')}
                    </p>
                    <p className="text-xs text-white/40 mt-1">Este mes</p>
                </div>

                <div className="bg-surface border border-white/5 p-5 rounded-2xl relative overflow-hidden group">
                    <div className="absolute top-0 right-0 p-4 opacity-30 group-hover:opacity-50 transition-opacity">
                        <DollarSign size={48} className="text-primary" />
                    </div>
                    <p className="text-sm text-muted font-medium mb-1">Balance Neto</p>
                    <p className={`text-2xl font-bold ${stats.totalMonthIncome - stats.totalMonthExpenses >= 0 ? 'text-white' : 'text-rose-400'}`}>
                        ${(stats.totalMonthIncome - stats.totalMonthExpenses).toLocaleString('es-AR')}
                    </p>
                    <p className="text-xs text-white/40 mt-1">Este mes</p>
                </div>
            </div>

            {/* Charts Area */}
            {isLoading ? (
                <div className="flex-1 flex items-center justify-center text-muted gap-2">
                    <Loader2 className="animate-spin" size={24} />
                    <span>Calculando finanzas...</span>
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 flex-1 min-h-0">
                    {/* Categories Chart */}
                    <div className="bg-surface border border-white/5 p-6 rounded-2xl flex flex-col">
                        <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
                            <PieChartIcon size={18} className="text-muted" /> Distribución de Gastos
                        </h3>
                        <div className="flex-1 min-h-[300px] flex items-center justify-center relative">
                            {Object.keys(stats.categoryTotals).length > 0 ? (
                                <Pie data={pieData} options={pieOptions} />
                            ) : (
                                <div className="text-center text-muted flex flex-col items-center">
                                    <PieChartIcon size={48} className="mb-2 opacity-20" />
                                    <p>No hay datos suficientes</p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Top Categories List (Alternative View - Now Trigger) */}
                    <div className="bg-surface border border-white/5 p-6 rounded-2xl flex flex-col justify-center items-center gap-4">
                        <div className="p-4 bg-white/5 rounded-full">
                            <List size={32} className="text-primary" />
                        </div>
                        <div className="text-center">
                            <h3 className="text-lg font-bold text-white">Detalle de Gastos</h3>
                            <p className="text-muted text-sm">Ver desglose completo por categorías</p>
                        </div>
                        <button
                            onClick={() => setShowDetailsModal(true)}
                            className="px-6 py-2 bg-primary hover:bg-primary-600 text-white rounded-lg transition-colors font-medium flex items-center gap-2"
                        >
                            Ver Lista Completa
                        </button>
                    </div>
                </div>
            )}

            {/* Category Details Modal */}
            {showDetailsModal && (
                <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-[#1a1b26] border border-white/10 rounded-2xl w-full max-w-md max-h-[80vh] flex flex-col shadow-2xl animate-in fade-in zoom-in duration-200">
                        <div className="flex items-center justify-between p-6 border-b border-white/5 shrink-0">
                            <h3 className="text-xl font-bold text-white flex items-center gap-2">
                                <List className="text-primary" size={20} />
                                Desglose por Categoría
                            </h3>
                            <button
                                onClick={() => setShowDetailsModal(false)}
                                className="p-2 hover:bg-white/10 rounded-lg text-muted hover:text-white transition-colors"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-6 space-y-3 custom-scrollbar">
                            {Object.entries(stats.categoryTotals)
                                .sort(([, a], [, b]) => b - a)
                                .map(([cat, amount], idx) => (
                                    <div key={idx} className="flex items-center justify-between p-4 rounded-xl bg-surface border border-white/5 hover:bg-white/5 transition-colors">
                                        <div className="flex items-center gap-3">
                                            <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: pieData.datasets[0].backgroundColor[idx % pieData.datasets[0].backgroundColor.length] }} />
                                            <span className="font-medium text-white">{cat}</span>
                                        </div>
                                        <div className="text-right">
                                            <span className="block font-bold text-white text-lg">${amount.toLocaleString('es-AR')}</span>
                                            <span className="text-xs text-muted">
                                                {((amount / stats.totalMonthExpenses) * 100).toFixed(1)}% del total
                                            </span>
                                        </div>
                                    </div>
                                ))}

                            {Object.keys(stats.categoryTotals).length === 0 && (
                                <div className="text-center py-10 text-muted">
                                    <p>No hay gastos registrados en este período.</p>
                                </div>
                            )}
                        </div>

                        <div className="p-6 border-t border-white/5 bg-surface/50 rounded-b-2xl shrink-0">
                            <div className="flex justify-between items-center text-sm">
                                <span className="text-muted">Total Categorizado</span>
                                <span className="font-bold text-white">${Object.values(stats.categoryTotals).reduce((a, b) => a + b, 0).toLocaleString('es-AR')}</span>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
