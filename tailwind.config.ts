import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      // 关联 globals.css 中定义的 CSS 变量，方便在 Tailwind 中直接使用
      colors: {
        background: 'var(--background)',
        foreground: 'var(--foreground)',
      },
      fontFamily: {
        sans: ['var(--font-geist-sans)', 'Arial', 'Helvetica', 'sans-serif'],
        mono: ['var(--font-geist-mono)', 'monospace'],
      },
    },
  },
  plugins: [],
  // 可选：如果 Next.js 样式与 Tailwind 基础样式冲突，可关闭 preflight
  // corePlugins: {
  //   preflight: false,
  // },
}

export default config