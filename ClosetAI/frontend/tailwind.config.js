/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        serif: ['Cormorant Garamond', 'Georgia', 'serif'],
        sans: ['DM Sans', 'system-ui', 'sans-serif'],
      },
      colors: {
        closet: {
          primary: '#c4715a',
          primaryDark: '#a85a45',
          cream: '#f7f3ef',
          sand: '#e8e2dc',
          charcoal: '#2d2926',
          stone: '#6b6560',
        },
      },
    },
  },
  plugins: [],
}
