import { defineConfig } from "vitest/config";

// Separate from vite.config.ts (which roots at `client/`) so tests resolve from
// the project root and pick up the server-side unit tests.
export default defineConfig({
  test: {
    include: ["server/**/*.test.ts"],
    environment: "node",
  },
});
