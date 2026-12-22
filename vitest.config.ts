import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["demo-app/**/*.test.ts", "state/**/*.test.ts"],
    passWithNoTests: true,
    coverage: {
      provider: "v8",
      include: ["demo-app/src/**/*.ts"],
      exclude: ["**/*.test.ts"],
      reporter: ["text", "json-summary", "lcov"],
    },
  },
});
