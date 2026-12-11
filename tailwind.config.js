/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{vue,js,ts}'],
  theme: {
    extend: {
      colors: {
        cream: '#FFF8EE',
        ink: '#2F2A24',
        brand: {
          50: '#FFF3E2',
          100: '#FFE3C2',
          300: '#FFB765',
          500: '#FF8A3D',
          600: '#F2721F',
          700: '#C85A12'
        },
        teal: {
          400: '#3FC8B4',
          500: '#22B39F',
          600: '#159483'
        }
      },
      boxShadow: {
        soft: '0 8px 24px -8px rgba(96, 66, 30, 0.22)',
        card: '0 4px 0 0 rgba(0,0,0,0.08)'
      },
      fontFamily: {
        round: ['"PingFang SC"', '"Microsoft YaHei"', 'system-ui', 'sans-serif']
      }
    }
  },
  plugins: []
}
