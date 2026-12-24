import { defineConfig } from "vite";

// The demos and tests load the built package, so they break if the package would.
export default defineConfig({
  server: { port: 4620, strictPort: true, forwardConsole: false },
});
