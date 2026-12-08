import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// The unit tests only cover `src/core`, which is plain TypeScript, so they run
// on a bare Vite config instead of booting Astro and the Workers runtime.
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    include: ["./tests/unit/**/*.{test,spec}.?(c|m)[jt]s?(x)"],
    allowOnly: !process.env.CI,
  },
});
