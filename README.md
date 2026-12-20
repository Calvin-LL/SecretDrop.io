# SecretDrop.io

[![License: AGPL v3](https://img.shields.io/badge/License-AGPL%20v3-blue.svg)](https://www.gnu.org/licenses/agpl-3.0) [![CI](https://github.com/Calvin-LL/SecretDrop.io/workflows/CI/badge.svg?branch=main)](https://github.com/Calvin-LL/SecretDrop.io/actions)

Public key encryption for everyone at https://SecretDrop.io

## Development

```sh
npm install
npm run dev      # local dev server
npm run check    # type check
npm test         # unit tests, then browser tests against a production build
npm run deploy   # build and deploy to Cloudflare Workers
```

All [Astro](https://astro.build) pages are prerendered. Cloudflare serves them as static assets. The Worker handles Open Graph video requests under `/open-graph/` to support HTTP byte ranges.

## License

[AGPL-3.0](https://www.gnu.org/licenses/agpl-3.0.en.html)
