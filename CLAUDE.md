# strtly-page

Read `README.md` first. This repository is public.

- The site says nothing about who is behind it. No names, employers or other products in pages, code or documents.
- After a change to `src/md2pdf/`: `npm run build`, `npx astro preview`, `node check/print.mjs`.
- `.env.cloudflare` holds `CLOUDFLARE_API_TOKEN` for the domain. It is ignored by git. Never print it, commit it or put it in a command line.
- The token reaches more than this domain. Change only the zone `strtly.com` and this site's own Pages project.
- Mail for the domain depends on its DNS. `MX`, SPF, `_dmarc`, `autodiscover` and `selector1/2._domainkey` stay as they are and "DNS only", unless the owner asks for something else.
