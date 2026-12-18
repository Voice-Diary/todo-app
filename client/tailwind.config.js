/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['Verdana', 'Tahoma', 'Segoe UI', 'sans-serif'] },
      colors: {
        ink: '#10213a',
        page: '#eef3f8',
        line: '#9db2c8',
        muted: '#44566c',
        brand: { DEFAULT: '#0a4f9e', dark: '#083f7e' },
        success: '#0b6b3a',
        danger: '#a4161a',
      },
    },
  },
  plugins: [],
};
