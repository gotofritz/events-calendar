import { beforeEach, describe, expect, it, vi } from "vitest";

// Mock the env module
vi.mock("~/env", () => ({
  env: {
    NODE_ENV: "test",
    DATABASE_URL: "file:./test.db",
  },
}));

// Mock PrismaClient
const mockPrismaInstance = {
  $disconnect: vi.fn(),
  event: { findMany: vi.fn() },
  venue: { findMany: vi.fn() },
  eventTag: { findMany: vi.fn() },
};

const mockPrismaClient = vi.fn(() => mockPrismaInstance);

vi.mock("@prisma/client", () => ({
  PrismaClient: mockPrismaClient,
}));

describe("Database Connection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should create database client instance", async () => {
    const { db } = await import("~/server/db");

    expect(db).toBeDefined();
    expect(db).toHaveProperty("event");
    expect(db).toHaveProperty("venue");
    expect(db).toHaveProperty("eventTag");
    expect(mockPrismaClient).toHaveBeenCalled();
  });

  it("should create singleton instance", async () => {
    const { db: db1 } = await import("~/server/db");
    const { db: db2 } = await import("~/server/db");

    // Both imports should return the same instance
    expect(db1).toBe(db2);
  });

  it("should have database methods available", async () => {
    const { db } = await import("~/server/db");

    expect(typeof db.event.findMany).toBe("function");
    expect(typeof db.venue.findMany).toBe("function");
    expect(typeof db.eventTag.findMany).toBe("function");
  });
});
