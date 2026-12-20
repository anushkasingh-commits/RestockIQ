/** @type {import('tailwindcss').Config} */
export default {
  content: ['./client/index.html', './client/src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: '#FC8019',
        canvas: '#F4F5F7',
        border: '#E5E7EB',
        ink: '#1C1E21',
        muted: '#686B78',
        success: '#16A34A',
        successBg: '#DCFCE7',
        warn: '#D97706',
        warnBg: '#FEF3C7',
        affinity: '#2563EB',
        affinityBg: '#EFF6FF',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
};
