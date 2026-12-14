import { defineConfig } from 'vite';
import pkg from './package.json';

// The boot splash (index.html) carries a __APP_VERSION__ placeholder; inject
// the package version at build/dev time so it can never drift from package.json.
const { version } = pkg;

export default defineConfig({
  plugins: [
    {
      name: 'splash-version',
      transformIndexHtml(html: string) {
        return html.replace('__APP_VERSION__', `v${version}`);
      },
    },
  ],
  base: './',
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
