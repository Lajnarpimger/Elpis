/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                peace: {
                    bg: '#f8fafc',
                    surface: '#ffffff',
                    primary: '#0d9488', // Muted Teal
                    secondary: '#64748b', // Slate
                    accent: '#f59e0b', // Muted Amber (for warmth)
                    border: '#e2e8f0',
                },
                sand: {
                    50: '#fffdfa',
                    100: '#fef1e6',
                    200: '#eadbc8',
                }
            },
            fontFamily: {
                sans: ['Outfit', 'Inter', 'system-ui', 'sans-serif'],
            },
            borderRadius: {
                'xl': '1rem',
                '2xl': '1.5rem',
                '3xl': '2rem',
            }
        },
    },
    plugins: [],
}
