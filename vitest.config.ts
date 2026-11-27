import { defineConfig } from "vitest/config";
import path from "path";

// Unit tests for pure logic only (bill maths, print HTML, payment and lock rules).
export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
    },
  },
  test: {
    environment: "node",
    include: ["src/**/__tests__/**/*.test.ts", "api/**/__tests__/**/*.test.ts"],
    exclude: ["**/node_modules/**", "api/node_modules/**", "android/**"],
  },
});
