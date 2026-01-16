/// <reference types="vitest" />
import react from "@vitejs/plugin-react";
import path from "path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    // Only use basic setup for integration tests, not the database setup
    setupFiles: ["./tests/setup.ts"],
    globals: true,
    reporter: "verbose",
    logLevel: "info",
  },
  resolve: {
    alias: {
      "~": path.resolve(__dirname, "./src"),
    },
  },
});
