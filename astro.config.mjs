import { defineConfig } from 'astro/config';
import site from './src/config/site.json' with { type: 'json' };
export default defineConfig({ site: site.url, trailingSlash: 'always', devToolbar: { enabled: false }, build: { inlineStylesheets: 'auto' } });
