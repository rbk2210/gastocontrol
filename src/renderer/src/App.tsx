import React, { useState } from 'react'
import { AuthProvider, useAuth } from './context/AuthContext'
import { LoginForm } from './features/auth/LoginForm'
import { RegisterForm } from './features/auth/RegisterForm'
import { RecoveryForm } from './features/auth/RecoveryForm'
import { Dashboard } from './features/dashboard/Dashboard'
import { SplashScreen } from './components/ui/SplashScreen'

const MainContent = () => {
    const { isAuthenticated, user } = useAuth()
    const [view, setView] = useState<'login' | 'register' | 'recovery'>('login')

    // Daily Reset Check
    React.useEffect(() => {
        if (!isAuthenticated || !user) return

        const checkDaily = async () => {
            try {
                const didReset = await window.electron.ipcRenderer.invoke('data:check-and-perform-reset', user.id)
                if (didReset) {
                    // Force a hard refresh to ensure UI is perfectly clean for the new day
                    window.location.reload()
                }
            } catch (e) {
                console.error("Daily Check Error", e)
            }
        }

        // Run immediately
        checkDaily()

        // And check periodically (e.g., every 10 minutes)
        // to catch midnight rollover while app is open
        const interval = setInterval(checkDaily, 1000 * 60 * 10)
        return () => clearInterval(interval)
    }, [isAuthenticated, user])

    if (isAuthenticated) {
        return <Dashboard />
    }

    if (view === 'register') {
        return <RegisterForm onNavigateLogin={() => setView('login')} />
    }

    // TODO: Add RecoveryView
    if (view === 'recovery') {
        return <RecoveryForm onNavigateLogin={() => setView('login')} />
    }

    return (
        <LoginForm
            onNavigateRegister={() => setView('register')}
            onNavigateRecovery={() => setView('recovery')}
        />
    )
}

function App() {
    const [isLoading, setIsLoading] = React.useState(true)

    React.useEffect(() => {
        // Fix duration to 6s for animation visibility
        const timer = setTimeout(() => setIsLoading(false), 6000)
        return () => clearTimeout(timer)
    }, [])

    return (
        <AuthProvider>
            {isLoading ? <SplashScreen /> : <MainContent />}
        </AuthProvider>
    )
}

export default App
