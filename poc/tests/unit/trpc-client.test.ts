// tests/unit/trpc-client.test.ts
import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";

// Mock SuperJSON
const mockSuperJSON = {
  serialize: vi.fn((data) => data),
  deserialize: vi.fn((data) => data),
};

vi.mock("superjson", () => ({
  default: mockSuperJSON,
}));

describe("tRPC Query Client", () => {
  it("should create query client with correct default options", async () => {
    const { createQueryClient } = await import("~/trpc/query-client");

    const queryClient = createQueryClient();

    expect(queryClient).toBeInstanceOf(QueryClient);

    // Check default options
    const defaultOptions = queryClient.getDefaultOptions();
    expect(defaultOptions.queries?.staleTime).toBe(30 * 1000); // 30 seconds
  });

  it("should configure dehydration with SuperJSON", async () => {
    const { createQueryClient } = await import("~/trpc/query-client");

    const queryClient = createQueryClient();
    const defaultOptions = queryClient.getDefaultOptions();

    // Test serialization function exists
    expect(defaultOptions.dehydrate?.serializeData).toBeDefined();

    // Test that calling the serialize function doesn't throw an error
    const testData = { test: "data" };
    expect(() => {
      defaultOptions.dehydrate?.serializeData?.(testData, "test-key");
    }).not.toThrow();

    // Verify SuperJSON serialize was called (it should have been called during setup)
    expect(mockSuperJSON.serialize).toHaveBeenCalled();
  });

  it("should configure hydration with SuperJSON", async () => {
    const { createQueryClient } = await import("~/trpc/query-client");

    const queryClient = createQueryClient();
    const defaultOptions = queryClient.getDefaultOptions();

    // Test deserialization function exists
    expect(defaultOptions.hydrate?.deserializeData).toBeDefined();

    // Test that calling the deserialize function doesn't throw an error
    const testData = { test: "data" };
    expect(() => {
      defaultOptions.hydrate?.deserializeData?.(testData, "test-key");
    }).not.toThrow();

    // Verify SuperJSON deserialize was called (it should have been called during setup)
    expect(mockSuperJSON.deserialize).toHaveBeenCalled();
  });

  it("should have proper shouldDehydrateQuery configuration", async () => {
    const { createQueryClient } = await import("~/trpc/query-client");

    const queryClient = createQueryClient();
    const defaultOptions = queryClient.getDefaultOptions();

    expect(defaultOptions.dehydrate?.shouldDehydrateQuery).toBeDefined();

    // Test with a mock query that has pending status
    const mockPendingQuery = {
      state: { status: "pending" },
      queryKey: ["test"],
      queryHash: "test-hash",
    } as any;

    const shouldDehydrate =
      defaultOptions.dehydrate?.shouldDehydrateQuery?.(mockPendingQuery);
    expect(shouldDehydrate).toBe(true);
  });

  it("should create independent query client instances", async () => {
    const { createQueryClient } = await import("~/trpc/query-client");

    const client1 = createQueryClient();
    const client2 = createQueryClient();

    expect(client1).not.toBe(client2);
    expect(client1).toBeInstanceOf(QueryClient);
    expect(client2).toBeInstanceOf(QueryClient);
  });
});
