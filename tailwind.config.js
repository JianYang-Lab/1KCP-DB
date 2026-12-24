/** @type {import('tailwindcss').Config} */
// https://github.com/tailwindlabs/tailwindcss/discussions/5258
export default {
  corePlugins: {
    // preflight: false,
  },
  content: [
    './index.html',
    './src/**/*.{js,ts,vue}',
  ],
  theme: {
    extend: {
      colors: {
        '1kcp': {
          primary: 'black', // primary颜色为黑色
          secondary: '#000000', // 第二色，蓝色
          hover: '#333333', // hover颜色，较亮的黑色
          active: '#222222', // active颜色，深灰
          DEFAULT: '#000000', // 默认颜色
          light: '#6537bf', // 浅紫色
          lighter: '#ECEFF8', // 浅色背景
        },
      },
      spacing: {
        18: '4.5rem',
      },
      fontFamily: {
        lexend: [
          'Lexend',
          'sans-serif',
        ],
        poppins: ['Poppins', 'sans-serif'],
        Inter: ['Inter', 'sans-serif'],
        Barlow: ['Barlow', 'sans-serif'],
        Merriweather: ['Merriweather', 'sans-serif'],
      },
      animation: {
        breath: 'breath 6s infinite',
      },
      keyframes: {
        breath: {
          '0%': { opacity: '0' },
          '75%': { opacity: '1' },
          '100%': { opacity: '0' },
        },
      },
    },
  },
  plugins: [],
}
