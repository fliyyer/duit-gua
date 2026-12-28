import tailwindcssAnimate from "tailwindcss-animate";

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        brand: {
          50: '#ecfdf5',
          100: '#d1fae5',
          200: '#a7f3d0',
          300: '#6ee7b7',
          400: '#34d399',
          500: '#10b981',
          600: '#059669',
          700: '#047857',
          800: '#065f46',
          900: '#064e3b',
        },
      },
      borderWidth: { 2: '1px' },
      borderRadius: { lg: '0.75rem', xl: '1.125rem', '2xl': '1.375rem' },
      fontSize: { xs: ['0.8125rem', '1.25rem'] },
      fontFamily: Object.fromEntries(['sans','heading','display','space'].map(name =>
        [name, ['"Plus Jakarta Sans Variable"', 'system-ui', 'sans-serif']])),
      boxShadow: {
        'brutal-xs': 'none',
        'brutal-sm': 'none',
        'brutal': '0 2px 4px #11382e04',
        'brutal-lg': '0 16px 52px #081e2430',
        'mobile-card': 'none',
        'elevated': '0 6px 18px #081e241a',
      },
    },
  },
  plugins: [
    tailwindcssAnimate,
  ],
}
