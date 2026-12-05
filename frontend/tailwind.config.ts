import type { Config } from 'tailwindcss';
const config: Config = {
  darkMode: ['selector', '[data-theme="dark"]'],
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: { extend: { colors: { ink: '#08050f', violet: '#a65cff', lavender: '#d2b0ff' }, fontFamily: { display: ['var(--font-space)'], body: ['var(--font-dm)'] } } },
  plugins: [],
};
export default config;
