import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://strtly.com',
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'auto' },
  redirects: {
    // The old list of posts was empty.
    '/posts': '/',
    // The tool used to be a page of its own, shown in a frame.
    '/tools/md2pdf': '/md2pdf/',
  },
});
