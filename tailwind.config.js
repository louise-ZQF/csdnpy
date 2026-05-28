/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['-apple-system', 'BlinkMacSystemFont', '"SF Pro Display"', '"SF Pro Text"', '"Helvetica Neue"', 'Arial', 'sans-serif'],
      },
      colors: {
        apple: {
          blue: '#0071e3',
          'blue-hover': '#0077ed',
          gray: '#f5f5f7',
          'gray-dark': '#1d1d1f',
          'text': '#1d1d1f',
          'text-secondary': '#86868b',
          border: '#d2d2d7',
        }
      },
      borderRadius: {
        'apple': '18px',
      },
    },
  },
  plugins: [],
}
