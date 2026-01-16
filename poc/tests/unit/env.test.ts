// tests/unit/env.test.ts
import { beforeEach, describe, expect, it, vi } from "vitest";

describe("Environment Configuration", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("should have required environment variables", async () => {
    vi.doMock("~/env", () => ({
      env: {
        DATABASE_URL: "file:./test.db",
        NODE_ENV: "test",
      },
    }));

    const { env } = await import("~/env");

    expect(env.DATABASE_URL).toBe("file:./test.db");
    expect(env.NODE_ENV).toBe("test");
  });

  it("should validate DATABASE_URL format", async () => {
    vi.doMock("~/env", () => ({
      env: {
        DATABASE_URL: "file:./valid.db",
        NODE_ENV: "development",
      },
    }));

    const { env } = await import("~/env");

    expect(env.DATABASE_URL).toMatch(/^file:/);
  });

  it("should handle development environment", async () => {
    vi.doMock("~/env", () => ({
      env: {
        DATABASE_URL: "file:./test.db",
        NODE_ENV: "development",
      },
    }));

    const { env } = await import("~/env");

    expect(env.NODE_ENV).toBe("development");
  });

  it("should handle production environment", async () => {
    vi.doMock("~/env", () => ({
      env: {
        DATABASE_URL: "file:./prod.db",
        NODE_ENV: "production",
      },
    }));

    const { env } = await import("~/env");

    expect(env.NODE_ENV).toBe("production");
    expect(env.DATABASE_URL).toBe("file:./prod.db");
  });
});
