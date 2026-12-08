import { fileURLToPath } from "node:url";
import { defineConfig } from "astro/config";
import cloudflare from "@astrojs/cloudflare";
import vue from "@astrojs/vue";
import tailwindcss from "@tailwindcss/vite";

// https://astro.build/config
export default defineConfig({
  site: "https://secretdrop.io",
  // Every page is prerendered and nothing is stored server side, so the Worker
  // needs neither a session store nor the Cloudflare Images binding: images are
  // optimized once, at build time.
  adapter: cloudflare({ imageService: "compile" }),
  session: false,
  integrations: [vue()],
  devToolbar: {
    enabled: false,
  },
  vite: {
    plugins: [tailwindcss()],
    resolve: {
      alias: {
        // Sass `@use "@/..."` is resolved by Vite, which does not read the
        // tsconfig `paths` for it, so the alias has to be declared here too.
        "@": fileURLToPath(new URL("./src", import.meta.url)),
      },
    },
  },
});
