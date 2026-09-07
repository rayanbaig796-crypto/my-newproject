import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      // 'server-only' is a build-time guard; stub it so server modules are testable.
      "server-only": path.resolve(__dirname, "./tests/stubs/server-only.ts"),
    },
  },
  test: {
    env: { NODE_ENV: "test" },
    environment: "node",
    include: ["tests/unit/**/*.test.ts"],
  },
});
