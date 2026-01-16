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
type EventFindMany = PrismaClient["event"]["findMany"];
type EventFindUnique = PrismaClient["event"]["findUnique"];
type EventCreate = PrismaClient["event"]["create"];

// Mock the entire database module - factory function with no external references
vi.mock("~/server/db", () => ({
  db: {
    event: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
    },
    venue: {
      findMany: vi.fn(),
    },
    eventTag: {
      findMany: vi.fn(),
    },
  },
}));

describe("Events tRPC API", () => {
  // Get the mocked functions after the module is mocked
  let mockFindMany: MockedFunction<EventFindMany>;
  let mockFindUnique: MockedFunction<EventFindUnique>;
  let mockCreate: MockedFunction<EventCreate>;

  beforeEach(async () => {
    // Import and get mocks after module is mocked
    const { db } = await import("~/server/db");
    mockFindMany = vi.mocked(db.event.findMany);
    mockFindUnique = vi.mocked(db.event.findUnique);
    mockCreate = vi.mocked(db.event.create);

    vi.clearAllMocks();
  });

  describe("events.getUpcoming", () => {
    it("should return upcoming published events within 30 days", async () => {
      const mockEvents = [
        {
          id: "1",
          title: "Upcoming Event",
          startTime: new Date("2025-09-15T19:00:00Z"),
          status: "PUBLISHED" as const,
          venue: { name: "Test Venue" },
          tags: [],
        },
      ];

      mockFindMany.mockResolvedValue(mockEvents);

      const ctx = await createMockContext();
      const caller = createCaller(ctx);
      const result = await caller.events.getUpcoming();

      expect(result).toEqual(mockEvents);
      expect(mockFindMany).toHaveBeenCalledWith({
        where: {
          startTime: {
            gte: expect.any(Date),
            lte: expect.any(Date),
          },
          status: "PUBLISHED",
        },
        include: {
          venue: true,
          tags: true,
        },
        orderBy: {
          startTime: "asc",
        },
        take: 10,
      });
    });
  });

  describe("events.getBySlug", () => {
    it("should return event by slug", async () => {
      const mockEvent = {
        id: "1",
        title: "Test Event",
        slug: "test-event",
        venue: { name: "Test Venue" },
        tags: [],
      };

      mockFindUnique.mockResolvedValue(mockEvent);

      const ctx = await createMockContext();
      const caller = createCaller(ctx);
      const result = await caller.events.getBySlug({ slug: "test-event" });

      expect(result).toEqual(mockEvent);
      expect(mockFindUnique).toHaveBeenCalledWith({
        where: { slug: "test-event" },
        include: {
          venue: true,
          tags: true,
        },
      });
    });
  });

  describe("events.create", () => {
    it("should create a new event", async () => {
      const inputData = {
        title: "New Event",
        slug: "new-event",
        description: "A new test event",
        venueId: "venue1",
        startTime: new Date("2025-10-01T20:00:00Z"),
        endTime: new Date("2025-10-01T22:00:00Z"),
        price: 30.0,
        websiteUrl: "https://example.com",
        status: "PUBLISHED" as const,
      };

      const mockCreatedEvent = {
        id: "new-event-id",
        ...inputData,
        createdAt: new Date(),
        updatedAt: new Date(),
        venue: {
          id: "venue1",
          name: "Test Venue",
        },
        tags: [],
      };

      mockCreate.mockResolvedValue(mockCreatedEvent);

      const ctx = await createMockContext();
      const caller = createCaller(ctx);
      const result = await caller.events.create(inputData);

      expect(result).toEqual(mockCreatedEvent);
      expect(mockCreate).toHaveBeenCalledWith({
        data: inputData,
        include: {
          venue: true,
          tags: true,
        },
      });
    });

    it("should create event with tags", async () => {
      const inputData = {
        title: "Tagged Event",
        slug: "tagged-event",
        venueId: "venue1",
        startTime: new Date("2025-10-01T20:00:00Z"),
        endTime: new Date("2025-10-01T22:00:00Z"),
        tagIds: ["music", "jazz"],
      };

      const mockCreatedEvent = {
        id: "tagged-event-id",
        ...inputData,
        price: 0,
        description: null,
        websiteUrl: null,
        status: "PUBLISHED" as const,
        createdAt: new Date(),
        updatedAt: new Date(),
        venue: { name: "Test Venue" },
        tags: [
          { id: "music", name: "Music" },
          { id: "jazz", name: "Jazz" },
        ],
      };

      mockCreate.mockResolvedValue(mockCreatedEvent);

      const ctx = await createMockContext();
      const caller = createCaller(ctx);
      const result = await caller.events.create(inputData);

      expect(mockCreate).toHaveBeenCalledWith({
        data: {
          title: "Tagged Event",
          slug: "tagged-event",
          venueId: "venue1",
          startTime: inputData.startTime,
          endTime: inputData.endTime,
          price: 0, // Default value added by zod
          status: "PUBLISHED", // Default value added by zod
          tags: {
            connect: [{ id: "music" }, { id: "jazz" }],
          },
        },
        include: {
          venue: true,
          tags: true,
        },
      });
    });

    it("should create event without optional fields", async () => {
      const minimalInput = {
        title: "Minimal Event",
        slug: "minimal-event",
        venueId: "venue1",
        startTime: new Date("2025-10-01T20:00:00Z"),
        endTime: new Date("2025-10-01T22:00:00Z"),
      };

      const mockCreatedEvent = {
        id: "minimal-id",
        ...minimalInput,
        description: null,
        price: 0,
        websiteUrl: null,
        status: "PUBLISHED" as const,
        createdAt: new Date(),
        updatedAt: new Date(),
        venue: { name: "Test Venue" },
        tags: [],
      };

      mockCreate.mockResolvedValue(mockCreatedEvent);

      const ctx = await createMockContext();
      const caller = createCaller(ctx);
      const result = await caller.events.create(minimalInput);

      expect(result).toEqual(mockCreatedEvent);
      expect(mockCreate).toHaveBeenCalledWith({
        data: {
          title: "Minimal Event",
          slug: "minimal-event",
          venueId: "venue1",
          startTime: minimalInput.startTime,
          endTime: minimalInput.endTime,
          price: 0, // Default value added by zod
          status: "PUBLISHED", // Default value added by zod
        },
        include: {
          venue: true,
          tags: true,
        },
      });
    });
  });

  // Create a simple mock context that matches what tRPC expects
  const createMockContext = async () => {
    const { db } = await import("~/server/db");
    return {
      db,
      headers: new Headers(),
    };
  };

  describe("events.getAll", () => {
    it("should return all published events", async () => {
      const mockEvents = [
        {
          id: "1",
          title: "Test Event 1",
          description: "A test event",
          slug: "test-event-1",
          venueId: "venue1",
          startTime: new Date("2025-09-15T19:00:00Z"),
          endTime: new Date("2025-09-15T22:00:00Z"),
          price: 25.0,
          websiteUrl: null,
          status: "PUBLISHED" as const,
          createdAt: new Date(),
          updatedAt: new Date(),
          venue: {
            id: "venue1",
            name: "Test Venue",
            city: "Berlin",
            address: "123 Test St",
            slug: "test-venue",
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
          },
          tags: [],
        },
        {
          id: "2",
          title: "Test Event 2",
          description: "Another test event",
          slug: "test-event-2",
          venueId: "venue2",
          startTime: new Date("2025-09-20T18:00:00Z"),
          endTime: new Date("2025-09-20T21:00:00Z"),
          price: 0,
          websiteUrl: null,
          status: "PUBLISHED" as const,
          createdAt: new Date(),
          updatedAt: new Date(),
          venue: {
            id: "venue2",
            name: "Test Venue 2",
            city: "Berlin",
            address: "456 Test Ave",
            slug: "test-venue-2",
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
          },
          tags: [],
        },
      ];

      mockFindMany.mockResolvedValue(mockEvents);

      const ctx = await createMockContext();
      const caller = createCaller(ctx);
      const result = await caller.events.getAll();

      expect(result).toEqual(mockEvents);
      expect(mockFindMany).toHaveBeenCalledWith({
        where: {
          status: "PUBLISHED",
        },
        include: {
          venue: true,
          tags: true,
        },
        orderBy: {
          startTime: "asc",
        },
      });
    });

    it("should return all events when no input provided", async () => {
      const mockEvents = [];
      mockFindMany.mockResolvedValue(mockEvents);

      const ctx = await createMockContext();
      const caller = createCaller(ctx);
      const result = await caller.events.getAll();

      expect(result).toEqual([]);
      expect(mockFindMany).toHaveBeenCalledWith({
        where: {
          status: "PUBLISHED",
        },
        include: {
          venue: true,
          tags: true,
        },
        orderBy: {
          startTime: "asc",
        },
      });
    });

    it("should filter events by start date only", async () => {
      const mockEvents = [];
      mockFindMany.mockResolvedValue(mockEvents);

      const startDate = new Date("2025-09-01T00:00:00Z");

      const ctx = await createMockContext();
      const caller = createCaller(ctx);
      await caller.events.getAll({ startDate });

      expect(mockFindMany).toHaveBeenCalledWith({
        where: {
          status: "PUBLISHED",
          startTime: { gte: startDate },
        },
        include: {
          venue: true,
          tags: true,
        },
        orderBy: {
          startTime: "asc",
        },
      });
    });

    it("should filter events by end date only", async () => {
      const mockEvents = [];
      mockFindMany.mockResolvedValue(mockEvents);

      const endDate = new Date("2025-09-30T23:59:59Z");

      const ctx = await createMockContext();
      const caller = createCaller(ctx);
      await caller.events.getAll({ endDate });

      expect(mockFindMany).toHaveBeenCalledWith({
        where: {
          status: "PUBLISHED",
          startTime: { lte: endDate },
        },
        include: {
          venue: true,
          tags: true,
        },
        orderBy: {
          startTime: "asc",
        },
      });
    });

    it("should filter events by multiple tags", async () => {
      const mockEvents = [];
      mockFindMany.mockResolvedValue(mockEvents);

      const ctx = await createMockContext();
      const caller = createCaller(ctx);
      await caller.events.getAll({ tagSlugs: ["music", "jazz"] });

      expect(mockFindMany).toHaveBeenCalledWith({
        where: {
          status: "PUBLISHED",
          tags: {
            some: {
              slug: { in: ["music", "jazz"] },
            },
          },
        },
        include: {
          venue: true,
          tags: true,
        },
        orderBy: {
          startTime: "asc",
        },
      });
    });

    it("should combine date and tag filters", async () => {
      const mockEvents = [];
      mockFindMany.mockResolvedValue(mockEvents);

      const startDate = new Date("2025-09-01T00:00:00Z");

      const ctx = await createMockContext();
      const caller = createCaller(ctx);
      await caller.events.getAll({
        tagSlugs: ["music"],
        startDate,
      });

      expect(mockFindMany).toHaveBeenCalledWith({
        where: {
          status: "PUBLISHED",
          startTime: { gte: startDate },
          tags: {
            some: {
              slug: { in: ["music"] },
            },
          },
        },
        include: {
          venue: true,
          tags: true,
        },
        orderBy: {
          startTime: "asc",
        },
      });
    });
  });

  describe("events.getById", () => {
    it("should return event by id", async () => {
      const mockEvent = {
        id: "1",
        title: "Test Event",
        description: "A test event",
        slug: "test-event",
        venueId: "venue1",
        startTime: new Date("2025-09-15T19:00:00Z"),
        endTime: new Date("2025-09-15T22:00:00Z"),
        price: 25.0,
        websiteUrl: null,
        status: "PUBLISHED" as const,
        createdAt: new Date(),
        updatedAt: new Date(),
        venue: {
          id: "venue1",
          name: "Test Venue",
          city: "Berlin",
          address: "123 Test St",
          slug: "test-venue",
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
        },
        tags: [],
      };

      mockFindUnique.mockResolvedValue(mockEvent);

      const ctx = await createMockContext();
      const caller = createCaller(ctx);
      const result = await caller.events.getById({ id: "1" });

      expect(result).toEqual(mockEvent);
      expect(mockFindUnique).toHaveBeenCalledWith({
        where: { id: "1" },
        include: {
          venue: true,
          tags: true,
        },
      });
    });
  });
});
