import { ShieldCheck, BarChart3 } from 'lucide-react'

export const SplashScreen = () => {
    return (
        <div
            className="fixed inset-0 z-[9999] bg-[#0f1016] flex flex-col items-center justify-center animate-out fade-out duration-700 fill-mode-forwards"
            style={{
                backgroundImage: `
                  radial-gradient(at 0% 0%, hsla(253, 16%, 7%, 1) 0, transparent 50%),
                  radial-gradient(at 50% 0%, hsla(225, 39%, 30%, 1) 0, transparent 50%),
                  radial-gradient(at 100% 0%, hsla(339, 49%, 30%, 1) 0, transparent 50%)
                `
            }}
        >

            {/* Main Container */}
            <div className="relative flex flex-col items-center">

                {/* LOGO: Shield + Chart (Security + Economy) */}
                <div className="relative mb-8">
                    {/* Background Glow */}
                    <div className="absolute inset-0 bg-emerald-500/20 blur-[50px] rounded-full animate-pulse" />

                    <div className="relative z-10 flex items-center justify-center w-32 h-32">
                        {/* Shield Base */}
                        <ShieldCheck
                            size={120}
                            strokeWidth={1}
                            className="text-emerald-500/20 absolute drop-shadow-2xl"
                        />
                        <ShieldCheck
                            size={120}
                            strokeWidth={1.5}
                            className="text-emerald-400 absolute animate-[pulse_3s_ease-in-out_infinite]"
                        />

                        {/* Inner Symbol */}
                        <div className="absolute inset-0 flex items-center justify-center">
                            <BarChart3 size={50} className="text-amber-400 drop-shadow-[0_0_15px_rgba(251,191,36,0.5)]" />
                        </div>
                    </div>
                </div>

                {/* APP NAME AS SVG COMPOSITION */}
                <div className="flex items-end gap-3 mb-12 perspective-[1000px]">

                    {/* WORD: GASTO (Animated Letters) */}
                    <div className="flex gap-1 perspective-[1000px]">
                        {['G', 'A', 'S', 'T', 'O'].map((char, i) => (
                            <span
                                key={i}
                                className="text-5xl font-black text-amber-500 drop-shadow-lg inline-block backface-visible"
                                style={{
                                    animation: `${i % 2 === 0 ? 'turn-right' : 'turn-left'} 4s ease-in-out infinite`,
                                    animationDelay: `${i * 0.15}s` // Staggered turn
                                }}
                            >
                                {char}
                            </span>
                        ))}
                    </div>

                    {/* WORD: CONTROL (Shine Effect) */}
                    <div className="relative overflow-hidden rounded-lg px-2">
                        <span className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 via-emerald-300 to-emerald-600 bg-[length:200%_auto] animate-[text-shine_3s_linear_infinite] drop-shadow-xl">
                            CONTROL
                        </span>
                        {/* Extra Sparkles/Destellos */}
                        <div className="absolute top-0 right-0 w-full h-full pointer-events-none mix-blend-screen">
                            <div className="absolute top-1 right-2 w-1 h-1 bg-white rounded-full animate-ping" />
                        </div>
                    </div>
                </div>

                {/* Loading Bar */}
                <div className="w-64 h-1 bg-white/10 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-amber-500 to-emerald-500 animate-[shimmer_2s_infinite]" style={{ width: '50%' }} />
                </div>
                <p className="mt-4 text-[10px] text-muted font-bold tracking-[0.3em] uppercase opacity-60 animate-pulse">
                    Cargando Entorno Seguro
                </p>

            </div>
        </div>
    )
}
