
import React, { createContext, useContext, useState, ReactNode } from 'react'

interface User {
    id: number
    username: string
    current_income?: number
    tithe_paid?: number
    tithe_enabled?: number
}

interface AuthContextType {
    user: User | null
    login: (user: User) => void
    logout: () => void
    isAuthenticated: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const AuthProvider = ({ children }: { children: ReactNode }) => {
    const [user, setUser] = useState<User | null>(null)

    const login = (newUser: User) => {
        setUser(newUser)
    }

    const logout = () => {
        setUser(null)
    }

    return (
        <AuthContext.Provider value={{ user, login, logout, isAuthenticated: !!user }}>
            {children}
        </AuthContext.Provider>
    )
}

export const useAuth = () => {
    const context = useContext(AuthContext)
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider')
    }
    return context
}
