import { beforeEach, describe, expect, it, vi } from "vitest";

// Mock the database
vi.mock("~/server/db", () => ({
  db: {
    event: { findMany: vi.fn() },
    venue: { findMany: vi.fn() },
    eventTag: { findMany: vi.fn() },
  },
}));

describe("tRPC Configuration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("createTRPCContext", () => {
    it("should create context with db", async () => {
      const { createTRPCContext } = await import("~/server/api/trpc");
      const { db } = await import("~/server/db");

      const mockRequest = new Request("http://localhost:3000/api/trpc");
      const context = await createTRPCContext({ req: mockRequest });

      expect(context).toHaveProperty("db");
      expect(context.db).toBe(db);
    });

    it("should handle different request methods", async () => {
      const { createTRPCContext } = await import("~/server/api/trpc");

      const postRequest = new Request("http://localhost:3000/api/trpc", {
        method: "POST",
        headers: new Headers({
          "content-type": "application/json",
        }),
      });

      const context = await createTRPCContext({ req: postRequest });

      expect(context).toHaveProperty("db");
    });
  });

  describe("Module Exports", () => {
    it("should export required tRPC functions", async () => {
      const trpcModule = await import("~/server/api/trpc");

      expect(trpcModule).toHaveProperty("createTRPCRouter");
      expect(trpcModule).toHaveProperty("publicProcedure");
      expect(trpcModule).toHaveProperty("createCallerFactory");
      expect(trpcModule).toHaveProperty("createTRPCContext");

      expect(typeof trpcModule.createTRPCRouter).toBe("function");
      expect(typeof trpcModule.createTRPCContext).toBe("function");
    });
  });

  describe("Database Integration", () => {
    it("should include database in context", async () => {
      const { createTRPCContext } = await import("~/server/api/trpc");

      const mockRequest = new Request("http://localhost:3000/api/trpc");
      const context = await createTRPCContext({ req: mockRequest });

      // Test that db is available and has expected structure
      expect(context.db).toBeDefined();
      expect(context.db).toHaveProperty("event");
      expect(context.db).toHaveProperty("venue");
      expect(context.db).toHaveProperty("eventTag");
    });
  });
});
