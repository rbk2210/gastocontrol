/** @type {import('tailwindcss').Config} */
module.exports = {
    content: [
        "./src/renderer/index.html",
        "./src/renderer/src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                background: '#0f172a', // Slate 900
                surface: '#1e293b', // Slate 800
                primary: '#3b82f6', // Blue 500
                secondary: '#64748b', // Slate 500
                accent: '#f43f5e', // Rose 500 (Deductions)
                success: '#10b981', // Emerald 500
                text: '#f8fafc', // Slate 50
                muted: '#94a3b8', // Slate 400
            },
            fontFamily: {
                sans: ['Inter', 'sans-serif'],
            }
        },
    },
    plugins: [],
}
