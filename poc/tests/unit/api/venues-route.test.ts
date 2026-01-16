import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

// Mock the tRPC modules
vi.mock("~/server/api/root", () => ({
  createCaller: vi.fn(),
}));

vi.mock("~/server/api/trpc", () => ({
  createTRPCContext: vi.fn(),
}));

describe("Venues REST API Route", () => {
  let mockCaller: any;
  let mockCreateTRPCContext: any;
  let consoleErrorSpy: any;

  beforeEach(async () => {
    vi.clearAllMocks();

    // Setup mocks
    const { createCaller } = await import("~/server/api/root");
    const { createTRPCContext } = await import("~/server/api/trpc");

    mockCreateTRPCContext = vi.mocked(createTRPCContext);

    // Mock caller with venues methods
    mockCaller = {
      venues: {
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

  describe("GET /api/venues", () => {
    it("should return all venues", async () => {
      const mockVenues = [
        {
          id: "1",
          name: "The Grand Theater",
          address: "123 Main St",
          city: "Berlin",
          venueType: "THEATER",
          capacity: 500,
        },
        {
          id: "2",
          name: "Jazz Corner",
          address: "456 Music Ave",
          city: "Berlin",
          venueType: "CLUB",
          capacity: 150,
        },
      ];

      mockCaller.venues.getAll.mockResolvedValue(mockVenues);

      // Import the route handler
      const { GET } = await import("~/app/api/venues/route");

      const request = new NextRequest("http://localhost:3000/api/venues");
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toEqual({
        success: true,
        data: mockVenues,
        count: 2,
      });
      expect(mockCaller.venues.getAll).toHaveBeenCalledWith();
    });

    it("should return empty array when no venues exist", async () => {
      mockCaller.venues.getAll.mockResolvedValue([]);

      const { GET } = await import("~/app/api/venues/route");

      const request = new NextRequest("http://localhost:3000/api/venues");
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
      mockCaller.venues.getAll.mockRejectedValue(
        new Error("Database connection failed"),
      );

      const { GET } = await import("~/app/api/venues/route");

      const request = new NextRequest("http://localhost:3000/api/venues");
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data).toEqual({
        success: false,
        error: "Failed to fetch venues",
      });

      // Verify that the error was logged
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        "Venues API error:",
        expect.any(Error),
      );
    });

    it("should handle tRPC context creation", async () => {
      mockCaller.venues.getAll.mockResolvedValue([]);

      const { GET } = await import("~/app/api/venues/route");

      const request = new NextRequest("http://localhost:3000/api/venues");
      await GET(request);

      expect(mockCreateTRPCContext).toHaveBeenCalledWith({ req: request });
    });

    it("should handle different request headers", async () => {
      mockCaller.venues.getAll.mockResolvedValue([]);

      const { GET } = await import("~/app/api/venues/route");

      const request = new NextRequest("http://localhost:3000/api/venues", {
        headers: {
          accept: "application/json",
          "user-agent": "test-client",
        },
      });

      const response = await GET(request);

      expect(response.status).toBe(200);
      expect(mockCreateTRPCContext).toHaveBeenCalledWith({ req: request });
    });
  });
});
