import { defineConfig } from 'vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'

// No GitHub Pages o site fica em /TrocaTroca/; no computador, na raiz.
export default defineConfig(({ command, isPreview }) => ({
  base: command === 'build' || isPreview ? '/TrocaTroca/' : '/',
  plugins: [svelte()],
}))
