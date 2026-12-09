import { defineConfig } from "vitest/config";
export default defineConfig({
  test: { fileParallelism: false, testTimeout: 30_000, hookTimeout: 180_000, env: { NODE_ENV: "test", JWT_SECRET: "test-secret-test-secret-test-secret-1234", MONGODB_URI: "", AI_API_KEY: "" } },
});
