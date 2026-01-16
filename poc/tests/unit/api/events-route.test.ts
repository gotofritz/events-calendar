import { describe, expect, it } from "vitest";

// Automated integration tests - run with: pnpm test:integration
// This command automatically starts the server, runs tests, and cleans up

type ApiResponse<T> = {
  success: boolean;
  data: T;
  count: number;
  error?: string;
};

type EventResponse = {
  id: string;
  title: string;
  description: string | null;
  slug: string;
  venueId: string;
  startTime: string;
  endTime: string;
  price: number;
  websiteUrl: string | null;
  status: string;
  venue: {
    id: string;
    name: string;
    address: string;
    city: string;
    venueType: string;
  };
  tags: Array<{
    id: string;
    name: string;
    slug: string;
    color: string | null;
  }>;
};

type VenueResponse = {
  id: string;
  name: string;
  address: string;
  city: string;
  venueType: string;
  capacity: number | null;
  description: string | null;
};

type TagResponse = {
  id: string;
  name: string;
  slug: string;
  color: string | null;
  _count: {
    events: number;
  };
};

type ErrorResponse = {
  success: false;
  error: string;
};

const BASE_URL = "http://localhost:3002";

describe("Events REST API Integration", () => {
  // Skip these tests unless explicitly running integration tests
  const isIntegrationTest = process.env.TEST_MODE === "integration";

  describe.skipIf(!isIntegrationTest)("Server Health Check", () => {
    it("should have server running", async () => {
      console.log(`Testing server at: ${BASE_URL}`);

      // Retry logic for server readiness
      let attempts = 0;
      const maxAttempts = 5;

      while (attempts < maxAttempts) {
        try {
          const response = await fetch(`${BASE_URL}/api/events`);
          console.log(
            `Health check attempt ${attempts + 1} - Server responding with status: ${response.status}`,
          );
          console.log(`Content-Type: ${response.headers.get("content-type")}`);

          const text = await response.text();

          if (response.ok && text.startsWith('{"success":true')) {
            console.log(`✅ Server is ready!`);
            return; // Success!
          }

          console.log(`Response (first 300 chars): ${text.slice(0, 300)}`);

          if (
            text.startsWith("<!DOCTYPE html>") ||
            text.includes("Internal Server Error")
          ) {
            throw new Error(
              `Server returned HTML error page: ${text.slice(0, 200)}`,
            );
          }
        } catch (error) {
          console.error(`Attempt ${attempts + 1} failed:`, error.message);
        }

        attempts++;
        if (attempts < maxAttempts) {
          console.log(`Waiting 2 seconds before retry...`);
          await new Promise((resolve) => setTimeout(resolve, 2000));
        }
      }

      throw new Error(`Server not ready after ${maxAttempts} attempts`);
    });
  });

  describe.skipIf(!isIntegrationTest)("GET /api/events", () => {
    it("should return all events", async () => {
      const response = await fetch(`${BASE_URL}/api/events`);
      const text = await response.text();

      // Force output by throwing an error with the response details
      if (!text.startsWith('{"success":true')) {
        throw new Error(`
=== DEBUG INFO ===
Status: ${response.status}
Content-Type: ${response.headers.get("content-type")}
Response body (first 500 chars):
${text.slice(0, 500)}
=== END DEBUG ===
        `);
      }

      const data = JSON.parse(text) as ApiResponse<EventResponse[]>;

      expect(response.status).toBe(200);
      expect(data).toHaveProperty("success", true);
      expect(data).toHaveProperty("data");
      expect(data).toHaveProperty("count");
      expect(Array.isArray(data.data)).toBe(true);

      // Check that events have the expected structure
      if (data.data.length > 0) {
        const event = data.data[0];
        expect(event).toHaveProperty("id");
        expect(event).toHaveProperty("title");
        expect(event).toHaveProperty("venue");
        expect(event).toHaveProperty("tags");
        expect(event).toHaveProperty("startTime");
        expect(event).toHaveProperty("price");
      }
    });

    it("should filter events by tags", async () => {
      const response = await fetch(`${BASE_URL}/api/events?tags=music`);
      const data = (await response.json()) as ApiResponse<EventResponse[]>;

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);

      // All returned events should have the 'music' tag
      if (data.data.length > 0) {
        data.data.forEach((event) => {
          const hasMusicTag = event.tags.some((tag) => tag.slug === "music");
          expect(hasMusicTag).toBe(true);
        });
      }
    });

    it("should handle multiple tag filters", async () => {
      const response = await fetch(`${BASE_URL}/api/events?tags=music,jazz`);
      const data = (await response.json()) as ApiResponse<EventResponse[]>;

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(Array.isArray(data.data)).toBe(true);
    });

    it("should return empty array for non-existent tag", async () => {
      const response = await fetch(`${BASE_URL}/api/events?tags=nonexistent`);
      const data = (await response.json()) as ApiResponse<EventResponse[]>;

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.data).toEqual([]);
      expect(data.count).toBe(0);
    });
  });

  describe.skipIf(!isIntegrationTest)("POST /api/events", () => {
    it("should create a new event", async () => {
      // First, get a venue ID
      const venuesResponse = await fetch(`${BASE_URL}/api/venues`);
      const venuesData = (await venuesResponse.json()) as ApiResponse<
        VenueResponse[]
      >;

      expect(venuesResponse.status).toBe(200);
      expect(venuesData.data.length).toBeGreaterThan(0);

      const venueId = venuesData.data[0]?.id;

      const eventData = {
        title: "Test Integration Event",
        slug: "test-integration-event-" + Date.now(), // Make slug unique
        description: "Created by integration test",
        venueId,
        startTime: "2025-12-01T20:00:00Z",
        endTime: "2025-12-01T22:00:00Z",
        price: 15.5,
        websiteUrl: "https://test.example.com",
      };

      const response = await fetch(`${BASE_URL}/api/events`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(eventData),
      });

      const data = (await response.json()) as ApiResponse<EventResponse>;

      expect(response.status).toBe(201);
      expect(data.success).toBe(true);
      expect(data.data).toHaveProperty("id");
      expect(data.data.title).toBe("Test Integration Event");
      expect(data.data.price).toBe(15.5);
      expect(data.data.venue).toHaveProperty("name");
    });

    it("should return 400 for missing required fields", async () => {
      const incompleteData = {
        title: "Incomplete Event",
        // Missing venueId, startTime, endTime
      };

      const response = await fetch(`${BASE_URL}/api/events`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(incompleteData),
      });

      const data = (await response.json()) as ErrorResponse;

      expect(response.status).toBe(400);
      expect(data.success).toBe(false);
      expect(data.error).toContain("Missing required fields");
    });

    it("should auto-generate slug if not provided", async () => {
      // Get a venue ID
      const venuesResponse = await fetch(`${BASE_URL}/api/venues`);
      const venuesData = (await venuesResponse.json()) as ApiResponse<
        VenueResponse[]
      >;
      const venueId = venuesData.data[0]?.id;

      const eventData = {
        title: "Auto Slug Test Event",
        // No slug provided
        venueId,
        startTime: "2025-12-02T20:00:00Z",
        endTime: "2025-12-02T22:00:00Z",
        price: 0,
      };

      const response = await fetch(`${BASE_URL}/api/events`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(eventData),
      });

      const data = (await response.json()) as ApiResponse<EventResponse>;

      expect(response.status).toBe(201);
      expect(data.success).toBe(true);
      expect(data.data.slug).toBe("auto-slug-test-event");
    });
  });

  describe.skipIf(!isIntegrationTest)("GET /api/venues", () => {
    it("should return all venues", async () => {
      const response = await fetch(`${BASE_URL}/api/venues`);
      const data = (await response.json()) as ApiResponse<VenueResponse[]>;

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(Array.isArray(data.data)).toBe(true);
      expect(data.count).toBeGreaterThan(0);

      // Check venue structure
      if (data.data.length > 0) {
        const venue = data.data[0];
        expect(venue).toHaveProperty("id");
        expect(venue).toHaveProperty("name");
        expect(venue).toHaveProperty("address");
        expect(venue).toHaveProperty("city");
        expect(venue).toHaveProperty("venueType");
      }
    });
  });

  describe.skipIf(!isIntegrationTest)("GET /api/tags", () => {
    it("should return all tags", async () => {
      const response = await fetch(`${BASE_URL}/api/tags`);
      const data = (await response.json()) as ApiResponse<TagResponse[]>;

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(Array.isArray(data.data)).toBe(true);
      expect(data.count).toBeGreaterThan(0);

      // Check tag structure
      if (data.data.length > 0) {
        const tag = data.data[0];
        expect(tag).toHaveProperty("id");
        expect(tag).toHaveProperty("name");
        expect(tag).toHaveProperty("slug");
        expect(tag).toHaveProperty("_count");
        expect(tag._count).toHaveProperty("events");
      }
    });

    it("should include event counts for each tag", async () => {
      const response = await fetch(`${BASE_URL}/api/tags`);
      const data = (await response.json()) as ApiResponse<TagResponse[]>;

      expect(response.status).toBe(200);

      // Find the music tag and verify it has events
      const musicTag = data.data.find((tag) => tag.slug === "music");
      if (musicTag) {
        expect(musicTag._count.events).toBeGreaterThan(0);
      }
    });
  });

  describe.skipIf(!isIntegrationTest)("Error Handling", () => {
    it("should handle invalid JSON in POST request", async () => {
      const response = await fetch(`${BASE_URL}/api/events`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: "invalid json",
      });

      expect(response.status).toBe(500);
      const data = (await response.json()) as ErrorResponse;
      expect(data.success).toBe(false);
    });

    it("should handle non-existent venue ID", async () => {
      const eventData = {
        title: "Test Event",
        slug: "test-nonexistent-venue",
        venueId: "nonexistent-venue-id",
        startTime: "2025-12-01T20:00:00Z",
        endTime: "2025-12-01T22:00:00Z",
        price: 0,
      };

      const response = await fetch(`${BASE_URL}/api/events`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(eventData),
      });

      expect(response.status).toBe(500);
      const data = (await response.json()) as ErrorResponse;
      expect(data.success).toBe(false);
    });
  });
});
