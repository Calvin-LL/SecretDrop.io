import { bindings, defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "secretdrop",
    compatibilityDate: "2026-12-01",
    compatibilityFlags: ["global_fetch_strictly_public"],
    entrypoint: "@astrojs/cloudflare/entrypoints/server",
    observability: {
      enabled: true,
    },
    assets: {
      notFoundHandling: "404-page",
    },
    domains: ["secretdrop.io"],
    env: {
      ASSETS: bindings.assets(),
    },
  },
});
