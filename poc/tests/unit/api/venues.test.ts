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
type VenueFindMany = PrismaClient["venue"]["findMany"];
type VenueFindUnique = PrismaClient["venue"]["findUnique"];

// Mock the entire database module - factory function with no external references
vi.mock("~/server/db", () => ({
  db: {
    venue: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
    },
    event: {
      findMany: vi.fn(),
    },
    eventTag: {
      findMany: vi.fn(),
    },
  },
}));

describe("Venues tRPC API", () => {
  // Get the mocked functions after the module is mocked
  let mockFindMany: MockedFunction<VenueFindMany>;
  let mockFindUnique: MockedFunction<VenueFindUnique>;

  beforeEach(async () => {
    // Import and get mocks after module is mocked
    const { db } = await import("~/server/db");
    mockFindMany = vi.mocked(db.venue.findMany);
    mockFindUnique = vi.mocked(db.venue.findUnique);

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

  describe("venues.getAll", () => {
    it("should return all venues ordered by name", async () => {
      const mockVenues = [
        {
          id: "venue1",
          name: "A Theater",
          slug: "a-theater",
          address: "123 First St",
          city: "Berlin",
          postalCode: "10115",
          coordinates: null,
          capacity: 500,
          venueType: "THEATER" as const,
          description: "A great theater",
          phone: null,
          email: null,
          website: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: "venue2",
          name: "B Club",
          slug: "b-club",
          address: "456 Second Ave",
          city: "Berlin",
          postalCode: "10117",
          coordinates: null,
          capacity: 200,
          venueType: "CLUB" as const,
          description: "A cool club",
          phone: null,
          email: null,
          website: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      mockFindMany.mockResolvedValue(mockVenues);

      const ctx = await createMockContext();
      const caller = createCaller(ctx);
      const result = await caller.venues.getAll();

      expect(result).toEqual(mockVenues);
      expect(mockFindMany).toHaveBeenCalledWith({
        orderBy: {
          name: "asc",
        },
      });
    });

    it("should handle empty venues list", async () => {
      mockFindMany.mockResolvedValue([]);

      const ctx = await createMockContext();
      const caller = createCaller(ctx);
      const result = await caller.venues.getAll();

      expect(result).toEqual([]);
      expect(mockFindMany).toHaveBeenCalledOnce();
    });
  });

  describe("venues.getById", () => {
    it("should return venue by id with future published events", async () => {
      const mockVenue = {
        id: "venue1",
        name: "Test Venue",
        slug: "test-venue",
        address: "123 Test St",
        city: "Berlin",
        postalCode: "10115",
        coordinates: null,
        capacity: 300,
        venueType: "THEATER" as const,
        description: "A test venue",
        phone: "+49 30 12345678",
        email: "info@testvenue.com",
        website: "https://testvenue.com",
        createdAt: new Date(),
        updatedAt: new Date(),
        events: [
          {
            id: "event1",
            title: "Future Event",
            startTime: new Date("2025-12-01T20:00:00Z"),
            status: "PUBLISHED",
          },
        ],
      };

      mockFindUnique.mockResolvedValue(mockVenue);

      const ctx = await createMockContext();
      const caller = createCaller(ctx);
      const result = await caller.venues.getById({ id: "venue1" });

      expect(result).toEqual(mockVenue);
      expect(mockFindUnique).toHaveBeenCalledWith({
        where: { id: "venue1" },
        include: {
          events: {
            where: {
              startTime: {
                gte: expect.any(Date),
              },
              status: "PUBLISHED",
            },
            orderBy: {
              startTime: "asc",
            },
          },
        },
      });
    });

    it("should return null for non-existent venue", async () => {
      mockFindUnique.mockResolvedValue(null);

      const ctx = await createMockContext();
      const caller = createCaller(ctx);
      const result = await caller.venues.getById({ id: "nonexistent" });

      expect(result).toBeNull();
      expect(mockFindUnique).toHaveBeenCalledWith({
        where: { id: "nonexistent" },
        include: {
          events: {
            where: {
              startTime: {
                gte: expect.any(Date),
              },
              status: "PUBLISHED",
            },
            orderBy: {
              startTime: "asc",
            },
          },
        },
      });
    });
  });

  describe("venues.getBySlug", () => {
    it("should return venue by slug with future events", async () => {
      const mockVenue = {
        id: "venue1",
        name: "Test Venue",
        slug: "test-venue",
        address: "123 Test St",
        city: "Berlin",
        postalCode: null,
        coordinates: null,
        capacity: null,
        venueType: "OTHER" as const,
        description: null,
        phone: null,
        email: null,
        website: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        events: [],
      };

      mockFindUnique.mockResolvedValue(mockVenue);

      const ctx = await createMockContext();
      const caller = createCaller(ctx);
      const result = await caller.venues.getBySlug({ slug: "test-venue" });

      expect(result).toEqual(mockVenue);
      expect(mockFindUnique).toHaveBeenCalledWith({
        where: { slug: "test-venue" },
        include: {
          events: {
            where: {
              startTime: {
                gte: expect.any(Date),
              },
              status: "PUBLISHED",
            },
            orderBy: {
              startTime: "asc",
            },
          },
        },
      });
    });
  });
});
