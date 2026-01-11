import React, { useState, useEffect } from 'react'
import { AuthLayout } from '../../components/layouts/AuthLayout'
import { Input } from '../../components/ui/Input'
import { Button } from '../../components/ui/Button'
import { LogIn, User, ShieldCheck, BarChart3 } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'

export const LoginForm = ({ onNavigateRegister, onNavigateRecovery }: { onNavigateRegister: () => void, onNavigateRecovery: () => void }) => {
    const { login } = useAuth()
    const [users, setUsers] = useState<{ id: number, username: string }[]>([])
    const [selectedUser, setSelectedUser] = useState('')
    const [pin, setPin] = useState('')
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)

    // Load users on mount
    useEffect(() => {
        window.electron.ipcRenderer.invoke('auth:get-users')
            .then((data: any) => {
                setUsers(data)
                if (data.length > 0) setSelectedUser(data[0].username)
            })
            .catch(console.error)
    }, [])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        setError('')

        try {
            const user = await window.electron.ipcRenderer.invoke('auth:login', {
                username: selectedUser,
                pin
            })
            login(user)
        } catch (err: any) {
            setError('PIN Incorrecto o Usuario inválido')
        } finally {
            setLoading(false)
        }
    }

    if (users.length === 0) {
        return (
            <AuthLayout title="Bienvenido">
                <div className="text-center">
                    <p className="text-muted mb-6">No hay perfiles creados aún.</p>
                    <Button onClick={onNavigateRegister}>
                        Crear Primer Usuario
                    </Button>
                </div>
            </AuthLayout>
        )
    }

    return (
        <AuthLayout title={
            <div className="flex flex-col items-center">
                <div className="flex items-center gap-2 mb-2">
                    <div className="relative w-8 h-8">
                        <ShieldCheck size={32} className="text-emerald-400 absolute" strokeWidth={1.5} />
                        <BarChart3 size={14} className="text-amber-400 absolute left-[9px] top-[9px]" />
                    </div>
                    <h1 className="text-2xl font-bold text-white tracking-tight">
                        Gasto<span className="text-primary">Control</span>
                    </h1>
                </div>
                <span className="text-sm font-normal text-muted">Iniciar Sesión</span>
            </div>
        }>
            <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                    <label className="block text-xs font-medium text-muted uppercase tracking-wider">Perfil</label>
                    <div className="relative">
                        <User className="absolute left-3 top-2.5 text-muted" size={18} />
                        <select
                            value={selectedUser}
                            onChange={(e) => setSelectedUser(e.target.value)}
                            className="w-full bg-background/50 border border-white/10 rounded-lg pl-10 pr-4 py-2 text-text outline-none focus:border-primary focus:ring-1 focus:ring-primary appearance-none cursor-pointer"
                        >
                            {users.map(u => (
                                <option key={u.id} value={u.username} className="bg-surface text-text">
                                    {u.username}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                <Input
                    type="password"
                    label="PIN de Acceso"
                    placeholder="****"
                    value={pin}
                    onChange={(e) => setPin(e.target.value)}
                    error={error}
                />

                <div className="flex justify-between items-center text-xs">
                    <button type="button" onClick={onNavigateRegister} className="text-muted hover:text-white transition-colors">
                        Crear otro pefil
                    </button>
                    <button type="button" onClick={onNavigateRecovery} className="text-primary hover:text-blue-400 transition-colors">
                        ¿Olvidaste tu contraseña?
                    </button>
                </div>

                <Button type="submit" isLoading={loading}>
                    <LogIn size={18} />
                    Ingresar
                </Button>
            </form>
        </AuthLayout >
    )
}
