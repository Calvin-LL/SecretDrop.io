import { fileURLToPath } from "node:url";
import { defineConfig } from "astro/config";

import vue from "@astrojs/vue";

// https://astro.build/config
export default defineConfig({
  devToolbar: {
    enabled: false,
  },
  integrations: [vue()],
  vite: {
    resolve: {
      alias: {
        // Sass `@use "@/..."` is resolved by Vite, which does not read the
        // tsconfig `paths` for it, so the alias has to be declared here too.
        "@": fileURLToPath(new URL("./src", import.meta.url)),
      },
    },
  },
});
