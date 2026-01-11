import { useState } from 'react'
import { X, Plus, LogOut, Wallet, Settings, Calendar, PieChart, Database, ShieldCheck, BarChart3 } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { ConfirmationModal } from '../../components/ui/ConfirmationModal'
import { PasswordPromptModal } from '../../components/ui/PasswordPromptModal'

interface SidebarProps {
    isOpen: boolean
    onClose: () => void
    onOpenAddExpense: () => void
    currentView: 'dashboard' | 'history' | 'statistics'
    onNavigate: (view: 'dashboard' | 'history' | 'statistics') => void
    onCloseDay: () => void
}

export const Sidebar = ({ isOpen, onClose, onOpenAddExpense, currentView, onNavigate, onCloseDay }: SidebarProps) => {
    const { user, login, logout } = useAuth()
    const [isCloseModalOpen, setIsCloseModalOpen] = useState(false)
    const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false)
    const [isBackupPasswordOpen, setIsBackupPasswordOpen] = useState(false)
    const [backupStatus, setBackupStatus] = useState<{ success: boolean; message: string } | null>(null)

    return (
        <>
            {/* Backdrop */}
            <div
                className={`fixed inset-0 bg-black/60 z-40 transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
                onClick={onClose}
            />

            {/* Sidebar Panel */}
            <div className={`fixed top-0 left-0 h-full w-64 bg-[#1a1b26] border-r border-white/10 z-50 transform transition-transform duration-300 ease-out flex flex-col ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>

                {/* Header */}
                <div className="p-6 border-b border-white/10 flex justify-between items-center bg-white/5">
                    <div className="flex items-center gap-3">
                        <div className="relative w-8 h-8 flex items-center justify-center">
                            <ShieldCheck size={32} className="text-emerald-400 absolute" strokeWidth={1.5} />
                            <BarChart3 size={14} className="text-amber-400 absolute" />
                        </div>
                        <h2 className="font-bold text-white tracking-tight">Gasto<span className="text-primary">Control</span></h2>
                    </div>
                    <button onClick={onClose} className="text-muted hover:text-white transition-colors">
                        <X size={20} />
                    </button>
                </div>

                {/* User Info */}
                <div className="p-6 border-b border-white/5 bg-white/[0.02]">
                    <p className="text-xs text-muted uppercase font-bold tracking-wider mb-1">Usuario Activo</p>
                    <p className="text-white font-medium truncate">{user?.username}</p>
                </div>

                {/* Actions */}
                <div className="p-4 flex-1 space-y-4">

                    {/* Navigation */}
                    <div className="space-y-1">
                        <button
                            onClick={() => { onNavigate('dashboard'); onClose(); }}
                            className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all ${currentView === 'dashboard' ? 'bg-white/10 text-white' : 'text-muted hover:text-white hover:bg-white/5'}`}
                        >
                            <Wallet size={18} /> <span className="font-medium text-sm">Panel Principal</span>
                        </button>
                        <button
                            onClick={() => { onNavigate('history'); onClose(); }}
                            className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all ${currentView === 'history' ? 'bg-white/10 text-white' : 'text-muted hover:text-white hover:bg-white/5'}`}
                        >
                            <Calendar size={18} /> <span className="font-medium text-sm">Historial</span>
                        </button>
                        <button
                            onClick={() => { onNavigate('statistics'); onClose(); }}
                            className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all ${currentView === 'statistics' ? 'bg-white/10 text-white' : 'text-muted hover:text-white hover:bg-white/5'}`}
                        >
                            <PieChart size={18} /> <span className="font-medium text-sm">Estadísticas</span>
                        </button>
                    </div>

                    <div className="h-px bg-white/5 mx-2" />

                    <button
                        onClick={() => {
                            onOpenAddExpense()
                            onClose()
                        }}
                        className="w-full flex items-center gap-3 p-3 rounded-xl bg-primary hover:bg-primary/90 text-white transition-all group"
                    >
                        <div className="p-1.5 bg-white/20 rounded-lg group-hover:bg-white/30 transition-colors">
                            <Plus size={18} />
                        </div>
                        <span className="font-semibold text-sm">Agregar Gasto</span>
                    </button>

                    <div className="p-3 bg-white/5 rounded-xl border border-white/5 space-y-3">
                        <div className="flex items-center gap-3 text-muted mb-2">
                            <Settings size={18} />
                            <span className="font-medium text-sm">Configuración</span>
                        </div>

                        <div className="flex justify-between items-center pl-2 pr-1">
                            <span className="text-xs text-white/70">Diezmo Automático</span>
                            <button
                                onClick={async () => {
                                    if (user) {
                                        const currentVal = user.tithe_enabled ?? 1
                                        const newVal = currentVal === 1 ? 0 : 1

                                        // 1. Update DB
                                        await window.electron.ipcRenderer.invoke('data:toggle-tithe-config', { userId: user.id, enabled: newVal })

                                        // 2. Update Local Context (No reload needed)
                                        login({ ...user, tithe_enabled: newVal })
                                    }
                                }}
                                className={`w-8 h-4 rounded-full relative transition-colors ${user?.tithe_enabled !== 0 ? 'bg-emerald-500' : 'bg-slate-600'}`}
                            >
                                <div className={`absolute top-0.5 w-3 h-3 bg-white rounded-full transition-transform ${user?.tithe_enabled !== 0 ? 'left-4.5 translate-x-0' : 'left-0.5'}`} style={{ left: user?.tithe_enabled !== 0 ? '18px' : '2px' }} />
                            </button>
                        </div>

                        <div className="h-px bg-white/5 my-2" />

                        <button
                            onClick={() => {
                                onClose()
                                setIsBackupPasswordOpen(true)
                            }}
                            className="w-full flex items-center gap-3 p-2 rounded-lg text-muted hover:text-white hover:bg-white/5 transition-colors text-sm"
                        >
                            <Database size={16} />
                            <span>Crear Copia de Seguridad</span>
                        </button>
                    </div>
                </div>

                {/* Footer */}
                <div className="p-4 border-t border-white/10 space-y-2">
                    <button
                        onClick={() => setIsCloseModalOpen(true)}
                        className="w-full flex items-center justify-center gap-2 p-3 text-amber-400 hover:text-amber-300 hover:bg-amber-500/10 rounded-xl transition-all text-sm font-medium"
                    >
                        <Wallet size={16} /> Cerrar Caja
                    </button>

                    <button
                        onClick={() => setIsLogoutModalOpen(true)}
                        className="w-full flex items-center justify-center gap-2 p-3 text-white/50 hover:text-white hover:bg-white/10 rounded-xl transition-all text-sm font-medium"
                    >
                        <LogOut size={16} /> Salir
                    </button>
                </div>
            </div>

            {/* Close Day Modal */}
            <ConfirmationModal
                isOpen={isCloseModalOpen}
                onClose={() => setIsCloseModalOpen(false)}
                onConfirm={() => {
                    onCloseDay()
                    setIsCloseModalOpen(false)
                }}
                title="Cerrar Caja de Turno"
                message="¿Estás seguro de cerrar la caja ahora? Se guardarán los datos actuales en el historial y se limpiará el tablero para un nuevo turno."
                confirmText="Sí, Cerrar Caja"
                variant="warning"
            />

            {/* Logout Modal */}
            <ConfirmationModal
                isOpen={isLogoutModalOpen}
                onClose={() => setIsLogoutModalOpen(false)}
                onConfirm={logout}
                title="Cerrar Sesión"
                message="¿Estás seguro de que quieres salir de tu cuenta?"
                confirmText="Sí, Salir"
                variant="danger"
            />

            {/* Backup Password Prompt */}
            <PasswordPromptModal
                isOpen={isBackupPasswordOpen}
                onClose={() => setIsBackupPasswordOpen(false)}
                onConfirm={async (password) => {
                    try {
                        if (!user) return
                        const isValid = await window.electron.ipcRenderer.invoke('auth:verify-root', {
                            username: user.username,
                            password
                        })

                        if (isValid) {
                            setIsBackupPasswordOpen(false)
                            // Perform Backup
                            const res = await window.electron.ipcRenderer.invoke('app:backup-db')
                            if (res.success) {
                                setBackupStatus({
                                    success: true,
                                    message: `Copia de seguridad guardada exitosamente en:\n${res.path}`
                                })
                            } else {
                                setBackupStatus({
                                    success: false,
                                    message: 'Error al crear backup: ' + res.error
                                })
                            }
                        } else {
                            // Keep modal open or show error? 
                            // Current logic: simple alert. 
                            // Let's use the status modal even for wrong password? 
                            // Or just alert here is fine as it's "input error".
                            // User asked to remove native alert for "copia exitosa".
                            // I'll leave 'Contraseña incorrecta' as alert OR better, add error handling to PasswordModal itself.
                            // But for now sticking to the request: "da un alert que dice que la copia fue exitosa".
                            alert('Contraseña incorrecta')
                        }
                    } catch (error) {
                        console.error(error)
                        alert('Error de verificación')
                    }
                }}
                title="Seguridad Requerida"
                message="Ingresa tu contraseña de ROOT para autorizar la copia de seguridad."
            />
            {/* Backup Status Modal */}
            <ConfirmationModal
                isOpen={!!backupStatus}
                onClose={() => setBackupStatus(null)}
                onConfirm={() => setBackupStatus(null)}
                title={backupStatus?.success ? "Copia Exitosa" : "Error de Respaldo"}
                message={backupStatus?.message || ""}
                confirmText="Aceptar"
                cancelText={null as any} // Forced cast to hide cancel button
                variant={backupStatus?.success ? 'info' : 'danger'}
            />
        </>
    )
}
