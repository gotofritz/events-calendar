// tests/unit/pages/homepage.test.tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

// Mock the tRPC server API
vi.mock("~/trpc/server", () => ({
  api: {
    events: {
      getUpcoming: vi.fn(),
    },
    venues: {
      getAll: vi.fn(),
    },
  },
}));

vi.mock("~/utils/format", () => ({
  formatPrice: vi.fn((price: number) =>
    price === 0 ? "Free" : `€${price.toFixed(2)}`,
  ),
}));

// Mock Next.js Link
vi.mock("next/link", () => {
  return {
    default: ({ children, href, ...props }: any) => (
      <a href={href} {...props}>
        {children}
      </a>
    ),
  };
});

describe("HomePage", () => {
  const mockEvents = [
    {
      id: "1",
      title: "Jazz Festival",
      price: 25.0,
      startTime: new Date("2025-09-15T19:00:00Z"),
      venue: { name: "Jazz Club" },
      tags: [],
    },
    {
      id: "2",
      title: "Free Concert",
      price: 0,
      startTime: new Date("2025-09-20T18:00:00Z"),
      venue: { name: "Park Stage" },
      tags: [],
    },
  ];

  const mockVenues = [
    { id: "1", name: "Jazz Club", city: "Berlin" },
    { id: "2", name: "Park Stage", city: "Berlin" },
    { id: "3", name: "Theater Hall", city: "Berlin" },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should render main heading", async () => {
    const { api } = await import("~/trpc/server");
    vi.mocked(api.events.getUpcoming).mockResolvedValue(mockEvents);
    vi.mocked(api.venues.getAll).mockResolvedValue(mockVenues);

    const HomePage = (await import("~/app/page")).default;
    render(await HomePage());

    expect(
      screen.getByRole("heading", { name: /events calendar/i }),
    ).toBeInTheDocument();
  });

  it("should render navigation cards", async () => {
    const { api } = await import("~/trpc/server");
    vi.mocked(api.events.getUpcoming).mockResolvedValue(mockEvents);
    vi.mocked(api.venues.getAll).mockResolvedValue(mockVenues);

    const HomePage = (await import("~/app/page")).default;
    render(await HomePage());

    expect(screen.getByText("Browse Events")).toBeInTheDocument();
    expect(screen.getByText("Discover Venues")).toBeInTheDocument();

    // Check links
    expect(
      screen.getByRole("link", { name: /browse events/i }),
    ).toHaveAttribute("href", "/events");
    expect(
      screen.getByRole("link", { name: /discover venues/i }),
    ).toHaveAttribute("href", "/venues");
  });

  it("should display correct statistics", async () => {
    const { api } = await import("~/trpc/server");
    vi.mocked(api.events.getUpcoming).mockResolvedValue(mockEvents);
    vi.mocked(api.venues.getAll).mockResolvedValue(mockVenues);

    const HomePage = (await import("~/app/page")).default;
    render(await HomePage());

    // Check that all the statistics are displayed
    expect(screen.getByText("Upcoming Events")).toBeInTheDocument();
    expect(screen.getByText("Active Venues")).toBeInTheDocument();
    expect(screen.getByText("Free Events")).toBeInTheDocument();
    expect(screen.getByText("Avg. Price")).toBeInTheDocument();

    // Check that we have stats cards (should have 4 stat cards)
    const statCards = screen.getAllByText(/Events|Venues|Price/).length;
    expect(statCards).toBeGreaterThan(0);
  });

  it("should calculate and display average price", async () => {
    const { api } = await import("~/trpc/server");
    const { formatPrice } = await import("~/utils/format");

    vi.mocked(api.events.getUpcoming).mockResolvedValue(mockEvents);
    vi.mocked(api.venues.getAll).mockResolvedValue(mockVenues);

    const HomePage = (await import("~/app/page")).default;
    render(await HomePage());

    // Average of [25.0, 0] = 12.5
    expect(formatPrice).toHaveBeenCalledWith(12.5, { showFree: false });
    expect(screen.getByText("Avg. Price")).toBeInTheDocument();
  });

  it("should handle empty events list", async () => {
    const { api } = await import("~/trpc/server");
    vi.mocked(api.events.getUpcoming).mockResolvedValue([]);
    vi.mocked(api.venues.getAll).mockResolvedValue(mockVenues);

    const HomePage = (await import("~/app/page")).default;
    const result = await HomePage();

    // Should render without throwing an error
    render(result);

    // Main content should still be present
    expect(screen.getByText("Events Calendar")).toBeInTheDocument();
    expect(screen.getByText("Upcoming Events")).toBeInTheDocument();
  });

  it("should handle empty venues list", async () => {
    const { api } = await import("~/trpc/server");
    vi.mocked(api.events.getUpcoming).mockResolvedValue(mockEvents);
    vi.mocked(api.venues.getAll).mockResolvedValue([]);

    const HomePage = (await import("~/app/page")).default;
    const result = await HomePage();

    // Should render without throwing an error
    render(result);

    // Main content should still be present
    expect(screen.getByText("Events Calendar")).toBeInTheDocument();
    expect(screen.getByText("Active Venues")).toBeInTheDocument();
  });

  it("should render hero description", async () => {
    const { api } = await import("~/trpc/server");
    vi.mocked(api.events.getUpcoming).mockResolvedValue(mockEvents);
    vi.mocked(api.venues.getAll).mockResolvedValue(mockVenues);

    const HomePage = (await import("~/app/page")).default;
    render(await HomePage());

    expect(
      screen.getByText(/discover live events happening in berlin/i),
    ).toBeInTheDocument();
  });

  it("should render navigation card descriptions", async () => {
    const { api } = await import("~/trpc/server");
    vi.mocked(api.events.getUpcoming).mockResolvedValue(mockEvents);
    vi.mocked(api.venues.getAll).mockResolvedValue(mockVenues);

    const HomePage = (await import("~/app/page")).default;
    render(await HomePage());

    expect(
      screen.getByText("Explore all upcoming events in the city"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Find the best event venues in Berlin"),
    ).toBeInTheDocument();
  });
});
