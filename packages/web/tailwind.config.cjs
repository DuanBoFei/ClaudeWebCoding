/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: '#13111C',
        panel: '#1a1825',
        elevated: '#242236',
        border: '#2d2a3d',
        'accent-primary': '#d97757',
        'accent-secondary': '#7c3aed',
        error: '#ef4444',
        success: '#22c55e',
        warning: '#f59e0b',
      },
    },
  },
  plugins: [],
}
