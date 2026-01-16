import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

// Mock the tRPC server API
vi.mock("~/trpc/server", () => ({
  api: {
    events: {
      getAll: vi.fn(),
    },
    tags: {
      getAll: vi.fn(),
    },
  },
}));

// Mock the format utilities
vi.mock("~/utils/format", () => ({
  formatDate: vi.fn((date: Date) => "Saturday, September 6, 2025 at 04:03 PM"),
  formatPrice: vi.fn((price: number) => (price === 0 ? "Free" : `€${price}`)),
}));

// Mock Next.js Link
vi.mock("next/link", () => ({
  default: ({ children, href, ...props }: any) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

describe("EventsPage", () => {
  const mockEvents = [
    {
      id: "1",
      title: "Jazz Festival",
      description: "Annual jazz festival in the park",
      slug: "jazz-festival",
      startTime: new Date("2025-09-15T19:00:00Z"),
      endTime: new Date("2025-09-15T23:00:00Z"),
      price: 25.0,
      status: "PUBLISHED" as const,
      websiteUrl: "https://jazzfest.example.com",
      venue: {
        id: "venue1",
        name: "Central Park",
        address: "123 Park Ave",
        city: "Berlin",
      },
      tags: [
        {
          id: "music",
          name: "Music",
          slug: "music",
          color: "#8B5CF6",
        },
        {
          id: "jazz",
          name: "Jazz",
          slug: "jazz",
          color: "#8B5CF6",
        },
      ],
    },
    {
      id: "2",
      title: "Free Concert",
      description: "Free outdoor concert",
      slug: "free-concert",
      startTime: new Date("2025-09-20T18:00:00Z"),
      endTime: new Date("2025-09-20T21:00:00Z"),
      price: 0,
      status: "PUBLISHED" as const,
      websiteUrl: null,
      venue: {
        id: "venue2",
        name: "City Square",
        address: "456 Main St",
        city: "Berlin",
      },
      tags: [
        {
          id: "music",
          name: "Music",
          slug: "music",
          color: "#8B5CF6",
        },
        {
          id: "outdoor",
          name: "Outdoor",
          slug: "outdoor",
          color: "#10B981",
        },
      ],
    },
  ];

  const mockTags = [
    {
      id: "music",
      name: "Music",
      slug: "music",
      color: "#8B5CF6",
      _count: { events: 2 },
    },
    {
      id: "jazz",
      name: "Jazz",
      slug: "jazz",
      color: "#8B5CF6",
      _count: { events: 1 },
    },
    {
      id: "outdoor",
      name: "Outdoor",
      slug: "outdoor",
      color: "#10B981",
      _count: { events: 1 },
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should render page heading", async () => {
    const { api } = await import("~/trpc/server");
    vi.mocked(api.events.getAll).mockResolvedValue(mockEvents);
    vi.mocked(api.tags.getAll).mockResolvedValue(mockTags);

    const EventsPage = (await import("~/app/events/page")).default;
    const result = await EventsPage({ searchParams: {} });
    render(result);

    expect(screen.getByText("Live Events in Berlin")).toBeInTheDocument();
    expect(
      screen.getByText("Discover upcoming events happening around the city"),
    ).toBeInTheDocument();
  });

  it("should render events", async () => {
    const { api } = await import("~/trpc/server");
    vi.mocked(api.events.getAll).mockResolvedValue(mockEvents);
    vi.mocked(api.tags.getAll).mockResolvedValue(mockTags);

    const EventsPage = (await import("~/app/events/page")).default;
    render(await EventsPage({ searchParams: {} }));

    expect(screen.getByText("Jazz Festival")).toBeInTheDocument();
    expect(screen.getByText("Free Concert")).toBeInTheDocument();
  });

  it("should render tag filters", async () => {
    const { api } = await import("~/trpc/server");
    vi.mocked(api.events.getAll).mockResolvedValue(mockEvents);
    vi.mocked(api.tags.getAll).mockResolvedValue(mockTags);

    const EventsPage = (await import("~/app/events/page")).default;
    render(await EventsPage({ searchParams: {} }));

    expect(screen.getByText("Filter by Tags")).toBeInTheDocument();

    // Look for tag links specifically
    expect(
      screen.getByRole("link", { name: /Music \(2\)/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Jazz \(1\)/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Outdoor \(1\)/ }),
    ).toBeInTheDocument();
  });

  it("should display event count", async () => {
    const { api } = await import("~/trpc/server");
    vi.mocked(api.events.getAll).mockResolvedValue(mockEvents);
    vi.mocked(api.tags.getAll).mockResolvedValue(mockTags);

    const EventsPage = (await import("~/app/events/page")).default;
    render(await EventsPage({ searchParams: {} }));

    // Look for the event count text
    expect(screen.getByText(/Found.*2.*events/)).toBeInTheDocument();
  });

  it("should show filtered results", async () => {
    const { api } = await import("~/trpc/server");
    vi.mocked(api.events.getAll).mockResolvedValue([mockEvents[0]]);
    vi.mocked(api.tags.getAll).mockResolvedValue(mockTags);

    const EventsPage = (await import("~/app/events/page")).default;
    render(await EventsPage({ searchParams: { tags: "jazz" } }));

    expect(screen.getByText("Jazz Festival")).toBeInTheDocument();
    expect(screen.queryByText("Free Concert")).not.toBeInTheDocument();
    expect(screen.getByText(/Found.*1.*events/)).toBeInTheDocument();
  });

  it("should show empty state", async () => {
    const { api } = await import("~/trpc/server");
    vi.mocked(api.events.getAll).mockResolvedValue([]);
    vi.mocked(api.tags.getAll).mockResolvedValue(mockTags);

    const EventsPage = (await import("~/app/events/page")).default;
    render(await EventsPage({ searchParams: {} }));

    expect(screen.getByText(/Found.*0.*events/)).toBeInTheDocument();
    expect(screen.getByText("No events found.")).toBeInTheDocument();
  });

  it("should show filtered empty state", async () => {
    const { api } = await import("~/trpc/server");
    vi.mocked(api.events.getAll).mockResolvedValue([]);
    vi.mocked(api.tags.getAll).mockResolvedValue(mockTags);

    const EventsPage = (await import("~/app/events/page")).default;
    render(await EventsPage({ searchParams: { tags: "nonexistent" } }));

    expect(
      screen.getByText(/Found.*0.*events.*matching your filters/),
    ).toBeInTheDocument();
    expect(
      screen.getByText("No events found matching your selected tags."),
    ).toBeInTheDocument();
  });

  it("should show clear filters link when filters are active", async () => {
    const { api } = await import("~/trpc/server");
    vi.mocked(api.events.getAll).mockResolvedValue([mockEvents[0]]);
    vi.mocked(api.tags.getAll).mockResolvedValue(mockTags);

    const EventsPage = (await import("~/app/events/page")).default;
    render(await EventsPage({ searchParams: { tags: "jazz" } }));

    expect(screen.getByRole("link", { name: /clear all/i })).toHaveAttribute(
      "href",
      "/events",
    );
  });

  it("should not show clear filters link when no filters active", async () => {
    const { api } = await import("~/trpc/server");
    vi.mocked(api.events.getAll).mockResolvedValue(mockEvents);
    vi.mocked(api.tags.getAll).mockResolvedValue(mockTags);

    const EventsPage = (await import("~/app/events/page")).default;
    render(await EventsPage({ searchParams: {} }));

    expect(
      screen.queryByRole("link", { name: /clear all/i }),
    ).not.toBeInTheDocument();
  });
});
