import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

// Mock the tRPC modules
vi.mock("~/server/api/root", () => ({
  createCaller: vi.fn(),
}));

vi.mock("~/server/api/trpc", () => ({
  createTRPCContext: vi.fn(),
}));

describe("Tags REST API Route", () => {
  let mockCaller: any;
  let mockCreateTRPCContext: any;
  let consoleErrorSpy: any;

  beforeEach(async () => {
    vi.clearAllMocks();

    // Setup mocks
    const { createCaller } = await import("~/server/api/root");
    const { createTRPCContext } = await import("~/server/api/trpc");

    mockCreateTRPCContext = vi.mocked(createTRPCContext);

    // Mock caller with tags methods
    mockCaller = {
      tags: {
        getAll: vi.fn(),
      },
    };

    vi.mocked(createCaller).mockReturnValue(mockCaller);
    mockCreateTRPCContext.mockResolvedValue({ db: {}, headers: new Headers() });

    // Spy on console.error to suppress error logs in tests
    consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    // Restore console.error
    consoleErrorSpy?.mockRestore();
  });

  describe("GET /api/tags", () => {
    it("should return all tags with event counts", async () => {
      const mockTags = [
        {
          id: "music",
          name: "Music",
          slug: "music",
          color: "#8B5CF6",
          _count: { events: 5 },
          parent: null,
          children: [],
        },
        {
          id: "jazz",
          name: "Jazz",
          slug: "jazz",
          color: "#06B6D4",
          _count: { events: 2 },
          parent: { id: "music", name: "Music" },
          children: [],
        },
        {
          id: "theater",
          name: "Theater",
          slug: "theater",
          color: "#F59E0B",
          _count: { events: 3 },
          parent: null,
          children: [],
        },
      ];

      mockCaller.tags.getAll.mockResolvedValue(mockTags);

      // Import the route handler
      const { GET } = await import("~/app/api/tags/route");

      const request = new NextRequest("http://localhost:3000/api/tags");
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toEqual({
        success: true,
        data: mockTags,
        count: 3,
      });
      expect(mockCaller.tags.getAll).toHaveBeenCalledWith();
    });

    it("should return empty array when no tags exist", async () => {
      mockCaller.tags.getAll.mockResolvedValue([]);

      const { GET } = await import("~/app/api/tags/route");

      const request = new NextRequest("http://localhost:3000/api/tags");
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toEqual({
        success: true,
        data: [],
        count: 0,
      });
    });

    it("should handle database errors gracefully", async () => {
      mockCaller.tags.getAll.mockRejectedValue(new Error("Tags query failed"));

      const { GET } = await import("~/app/api/tags/route");

      const request = new NextRequest("http://localhost:3000/api/tags");
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data).toEqual({
        success: false,
        error: "Failed to fetch tags",
      });

      // Verify that the error was logged
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        "Tags API error:",
        expect.any(Error),
      );
    });

    it("should handle hierarchical tags correctly", async () => {
      const mockHierarchicalTags = [
        {
          id: "music",
          name: "Music",
          slug: "music",
          _count: { events: 10 },
          parent: null,
          children: [
            { id: "jazz", name: "Jazz", slug: "jazz" },
            { id: "rock", name: "Rock", slug: "rock" },
          ],
        },
        {
          id: "jazz",
          name: "Jazz",
          slug: "jazz",
          _count: { events: 4 },
          parent: { id: "music", name: "Music" },
          children: [],
        },
      ];

      mockCaller.tags.getAll.mockResolvedValue(mockHierarchicalTags);

      const { GET } = await import("~/app/api/tags/route");

      const request = new NextRequest("http://localhost:3000/api/tags");
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.data).toEqual(mockHierarchicalTags);

      // Verify parent-child relationships are preserved
      expect(data.data[0].children).toHaveLength(2);
      expect(data.data[1].parent).toEqual({ id: "music", name: "Music" });
    });

    it("should handle tRPC context creation with request", async () => {
      mockCaller.tags.getAll.mockResolvedValue([]);

      const { GET } = await import("~/app/api/tags/route");

      const request = new NextRequest("http://localhost:3000/api/tags", {
        headers: {
          "content-type": "application/json",
        },
      });

      await GET(request);

      expect(mockCreateTRPCContext).toHaveBeenCalledWith({ req: request });
    });

    it("should preserve tag metadata and colors", async () => {
      const mockTagsWithMetadata = [
        {
          id: "outdoor",
          name: "Outdoor",
          slug: "outdoor",
          description: "Open-air events",
          color: "#10B981",
          _count: { events: 7 },
          parent: null,
          children: [],
          createdAt: "2025-01-01T00:00:00Z",
          updatedAt: "2025-01-01T00:00:00Z",
        },
      ];

      mockCaller.tags.getAll.mockResolvedValue(mockTagsWithMetadata);

      const { GET } = await import("~/app/api/tags/route");

      const request = new NextRequest("http://localhost:3000/api/tags");
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.data[0]).toMatchObject({
        id: "outdoor",
        name: "Outdoor",
        slug: "outdoor",
        description: "Open-air events",
        color: "#10B981",
        _count: { events: 7 },
      });
    });
  });
});
