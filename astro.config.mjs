import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://strtly.com',
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'auto' },
  // The old list of posts was empty.
  redirects: { '/posts': '/' },
});
