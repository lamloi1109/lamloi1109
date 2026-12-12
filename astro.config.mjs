import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://lamloi1109.github.io',
  base: '/lamloi1109',
  i18n: { defaultLocale: 'vi', locales: ['vi', 'en', 'zh'], routing: { prefixDefaultLocale: false } },
  vite: { plugins: [tailwindcss()] },
});
