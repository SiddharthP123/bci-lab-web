import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Pure TypeScript logic (DSP, parsers) runs in Node. Component tests
    // with a DOM environment come with the M1 design system.
    environment: "node",
    include: ["tests/unit/**/*.test.ts", "lib/**/*.test.ts"],
  },
});
