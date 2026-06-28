import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The Vite root is the `client` folder; the production build is emitted to
// `dist` at the project root, which the Express server serves in production.
export default defineConfig({
  root: "client",
  plugins: [react()],
  build: {
    outDir: "../dist",
    emptyOutDir: true,
  },
  server: {
    port: 5173,
    proxy: {
      "/api": "http://localhost:3001",
    },
  },
});
