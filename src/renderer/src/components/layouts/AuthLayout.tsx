import { ReactNode, useState } from 'react'
import { Power } from 'lucide-react'
import { ConfirmationModal } from '../ui/ConfirmationModal'

export const AuthLayout = ({ children, title, size = 'sm' }: { children: ReactNode, title: ReactNode, size?: 'sm' | 'lg' }) => {
    const [showExitConfirm, setShowExitConfirm] = useState(false)

    const handleConfirmExit = () => {
        window.electron.ipcRenderer.send('app:quit')
    }

    const widthClass = size === 'lg' ? 'max-w-4xl' : 'max-w-md'

    return (
        <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
            <ConfirmationModal
                isOpen={showExitConfirm}
                onClose={() => setShowExitConfirm(false)}
                onConfirm={handleConfirmExit}
                title="¿Salir de la Aplicación?"
                message="¿Estás seguro que deseas cerrar la Calculadora de Gastos?"
                confirmText="Sí, Salir"
                variant="danger"
            />

            {/* Close Button */}
            <button
                onClick={() => setShowExitConfirm(true)}
                className="fixed top-4 right-4 p-2 text-white/80 hover:text-red-400 hover:bg-white/10 rounded-full transition-all z-50 group hover:shadow-lg hover:shadow-red-500/20"
                title="Cerrar Aplicación"
            >
                <Power size={24} className="group-hover:scale-110 transition-transform" />
            </button>

            {/* Decorative Orbs */}
            <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-primary/20 rounded-full blur-[100px] animate-pulse" />
            <div className="absolute bottom-[-10%] right-[-10%] w-96 h-96 bg-accent/20 rounded-full blur-[100px] animate-pulse delay-700" />

            <div className={`w-full ${widthClass} bg-surface/50 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl p-6 relative z-10 animate-in zoom-in-95 duration-500 transition-all`}>
                <div className="mb-8 text-center">
                    {/* Handled by title prop now */}
                    <h1 className="text-3xl font-bold text-white tracking-tight">
                        {title}
                    </h1>
                    <p className="text-muted mt-2 text-sm font-medium">Gestión Inteligente</p>
                </div>
                {children}
            </div>
        </div>
    )
}
