# strtly-page

Read `README.md` first. This repository is public.

- The site says nothing about who is behind it. No names and no employers in pages, code or documents.
- Products are shown only when the owner asks for it. So far: Voxhush.
- After a change to `src/md2pdf/`: `npm run build`, `npx astro preview`, `node check/print.mjs`.
- `.env.cloudflare` holds `CLOUDFLARE_API_TOKEN` for the domain. It is ignored by git. Never print it, commit it or put it in a command line.
- The token reaches the zone `strtly.com` and the Worker `strtly`. Change nothing else.
- Mail for the domain depends on its DNS. `MX`, SPF, `_dmarc`, `autodiscover` and `selector1/2._domainkey` stay as they are and "DNS only", unless the owner asks for something else.
