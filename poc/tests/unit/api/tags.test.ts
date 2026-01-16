import type { PrismaClient } from "@prisma/client";
import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
  type MockedFunction,
} from "vitest";
import { createCaller } from "~/server/api/root";

// Type the mock functions based on Prisma client methods
type TagFindMany = PrismaClient["eventTag"]["findMany"];
type TagFindUnique = PrismaClient["eventTag"]["findUnique"];

// Mock the entire database module - factory function with no external references
vi.mock("~/server/db", () => ({
  db: {
    eventTag: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
    },
    event: {
      findMany: vi.fn(),
    },
    venue: {
      findMany: vi.fn(),
    },
  },
}));

describe("Tags tRPC API", () => {
  // Get the mocked functions after the module is mocked
  let mockFindMany: MockedFunction<TagFindMany>;
  let mockFindUnique: MockedFunction<TagFindUnique>;

  beforeEach(async () => {
    // Import and get mocks after module is mocked
    const { db } = await import("~/server/db");
    mockFindMany = vi.mocked(db.eventTag.findMany);
    mockFindUnique = vi.mocked(db.eventTag.findUnique);

    vi.clearAllMocks();
  });

  // Create a simple mock context that matches what tRPC expects
  const createMockContext = async () => {
    const { db } = await import("~/server/db");
    return {
      db,
      headers: new Headers(),
    };
  };

  describe("tags.getAll", () => {
    it("should return all tags with parent/children and event counts", async () => {
      const mockTags = [
        {
          id: "jazz",
          name: "Jazz",
          slug: "jazz",
          description: "Jazz music",
          color: "#06B6D4",
          parentId: "music",
          createdAt: new Date(),
          updatedAt: new Date(),
          parent: {
            id: "music",
            name: "Music",
            slug: "music",
          },
          children: [],
          _count: {
            events: 2,
          },
        },
        {
          id: "music",
          name: "Music",
          slug: "music",
          description: "Musical performances",
          color: "#8B5CF6",
          parentId: null,
          createdAt: new Date(),
          updatedAt: new Date(),
          parent: null,
          children: [
            {
              id: "jazz",
              name: "Jazz",
              slug: "jazz",
            },
          ],
          _count: {
            events: 3,
          },
        },
      ];

      mockFindMany.mockResolvedValue(mockTags);

      const ctx = await createMockContext();
      const caller = createCaller(ctx);
      const result = await caller.tags.getAll();

      expect(result).toEqual(mockTags);
      expect(mockFindMany).toHaveBeenCalledWith({
        include: {
          parent: true,
          children: true,
          _count: {
            select: { events: true },
          },
        },
        orderBy: {
          name: "asc",
        },
      });
    });

    it("should handle empty tags list", async () => {
      mockFindMany.mockResolvedValue([]);

      const ctx = await createMockContext();
      const caller = createCaller(ctx);
      const result = await caller.tags.getAll();

      expect(result).toEqual([]);
      expect(mockFindMany).toHaveBeenCalledOnce();
    });
  });

  describe("tags.getTopLevel", () => {
    it("should return only parent tags (no parentId)", async () => {
      const mockTopLevelTags = [
        {
          id: "music",
          name: "Music",
          slug: "music",
          description: "Musical performances",
          color: "#8B5CF6",
          parentId: null,
          createdAt: new Date(),
          updatedAt: new Date(),
          children: [
            {
              id: "jazz",
              name: "Jazz",
              slug: "jazz",
            },
          ],
          _count: {
            events: 3,
          },
        },
        {
          id: "theater",
          name: "Theater",
          slug: "theater",
          description: "Theatrical performances",
          color: "#F59E0B",
          parentId: null,
          createdAt: new Date(),
          updatedAt: new Date(),
          children: [],
          _count: {
            events: 1,
          },
        },
      ];

      mockFindMany.mockResolvedValue(mockTopLevelTags);

      const ctx = await createMockContext();
      const caller = createCaller(ctx);
      const result = await caller.tags.getTopLevel();

      expect(result).toEqual(mockTopLevelTags);
      expect(mockFindMany).toHaveBeenCalledWith({
        where: {
          parentId: null,
        },
        include: {
          children: true,
          _count: {
            select: { events: true },
          },
        },
        orderBy: {
          name: "asc",
        },
      });
    });
  });

  describe("tags.getBySlug", () => {
    it("should return tag by slug with events and relations", async () => {
      const mockTag = {
        id: "music",
        name: "Music",
        slug: "music",
        description: "Musical performances",
        color: "#8B5CF6",
        parentId: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        parent: null,
        children: [
          {
            id: "jazz",
            name: "Jazz",
            slug: "jazz",
            description: null,
            color: "#06B6D4",
            parentId: "music",
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        ],
        events: [
          {
            id: "event1",
            title: "Jazz Festival",
            startTime: new Date("2025-09-15T19:00:00Z"),
            status: "PUBLISHED" as const,
            venue: {
              name: "Jazz Club",
            },
            tags: [
              {
                id: "music",
                name: "Music",
                slug: "music",
              },
            ],
          },
        ],
      };

      mockFindUnique.mockResolvedValue(mockTag);

      const ctx = await createMockContext();
      const caller = createCaller(ctx);
      const result = await caller.tags.getBySlug({ slug: "music" });

      expect(result).toEqual(mockTag);
      expect(mockFindUnique).toHaveBeenCalledWith({
        where: { slug: "music" },
        include: {
          parent: true,
          children: true,
          events: {
            include: {
              venue: true,
              tags: true,
            },
            where: {
              status: "PUBLISHED",
            },
            orderBy: {
              startTime: "asc",
            },
          },
        },
      });
    });

    it("should return null for non-existent tag", async () => {
      mockFindUnique.mockResolvedValue(null);

      const ctx = await createMockContext();
      const caller = createCaller(ctx);
      const result = await caller.tags.getBySlug({ slug: "nonexistent" });

      expect(result).toBeNull();
      expect(mockFindUnique).toHaveBeenCalledWith({
        where: { slug: "nonexistent" },
        include: {
          parent: true,
          children: true,
          events: {
            include: {
              venue: true,
              tags: true,
            },
            where: {
              status: "PUBLISHED",
            },
            orderBy: {
              startTime: "asc",
            },
          },
        },
      });
    });

    it("should filter events to only published ones", async () => {
      const mockTag = {
        id: "music",
        name: "Music",
        slug: "music",
        description: null,
        color: null,
        parentId: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        parent: null,
        children: [],
        events: [
          // Should only include published events
          {
            id: "event1",
            title: "Published Event",
            status: "PUBLISHED" as const,
            venue: { name: "Venue" },
            tags: [],
          },
        ],
      };

      mockFindUnique.mockResolvedValue(mockTag);

      const ctx = await createMockContext();
      const caller = createCaller(ctx);
      await caller.tags.getBySlug({ slug: "music" });

      // Verify that the where clause filters for PUBLISHED status
      expect(mockFindUnique).toHaveBeenCalledWith(
        expect.objectContaining({
          include: expect.objectContaining({
            events: expect.objectContaining({
              where: expect.objectContaining({
                status: "PUBLISHED",
              }),
            }),
          }),
        }),
      );
    });
  });
});
