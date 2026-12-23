// @ts-check
import { defineConfig } from 'astro/config'

export default defineConfig({
    site: 'https://linkle.dev',
    // One small page: inlining the CSS saves a request before anything can be drawn
    build: { inlineStylesheets: 'always' }
})
