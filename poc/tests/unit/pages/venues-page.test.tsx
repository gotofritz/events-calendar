// tests/unit/pages/venues-page.test.tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

// Mock the tRPC server API
vi.mock("~/trpc/server", () => ({
  api: {
    venues: {
      getAll: vi.fn(),
    },
  },
}));

vi.mock("~/utils/format", () => ({
  formatVenueType: vi.fn((type: string) => {
    const formatted = type.replace(/_/g, " ").toLowerCase();
    return formatted.charAt(0).toUpperCase() + formatted.slice(1);
  }),
}));

describe("VenuesPage", () => {
  const mockVenues = [
    {
      id: "1",
      name: "The Grand Theater",
      address: "123 Main Street",
      city: "Berlin",
      postalCode: "10115",
      venueType: "THEATER",
      capacity: 500,
      description: "Historic theater in the heart of Berlin",
      website: "https://grandtheater.example.com",
      phone: "+49 30 12345678",
      email: "info@grandtheater.com",
    },
    {
      id: "2",
      name: "Jazz Corner",
      address: "456 Music Ave",
      city: "Berlin",
      postalCode: "10117",
      venueType: "CLUB",
      capacity: 150,
      description: "Intimate jazz club with great acoustics",
      website: null,
      phone: null,
      email: null,
    },
    {
      id: "3",
      name: "Outdoor Park Stage",
      address: "Tiergarten Park",
      city: "Berlin",
      postalCode: "10119",
      venueType: "OUTDOOR",
      capacity: 2000,
      description: "Open-air stage in beautiful park setting",
      website: "https://parkstage.example.com",
      phone: null,
      email: null,
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should render page heading", async () => {
    const { api } = await import("~/trpc/server");
    vi.mocked(api.venues.getAll).mockResolvedValue(mockVenues);

    const VenuesPage = (await import("~/app/venues/page")).default;
    render(await VenuesPage());

    expect(
      screen.getByRole("heading", { name: /event venues/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/discover the best venues/i)).toBeInTheDocument();
  });

  it("should render all venues", async () => {
    const { api } = await import("~/trpc/server");
    vi.mocked(api.venues.getAll).mockResolvedValue(mockVenues);

    const VenuesPage = (await import("~/app/venues/page")).default;
    render(await VenuesPage());

    expect(screen.getByText("The Grand Theater")).toBeInTheDocument();
    expect(screen.getByText("Jazz Corner")).toBeInTheDocument();
    expect(screen.getByText("Outdoor Park Stage")).toBeInTheDocument();
    expect(screen.getByText("Found 3 venues")).toBeInTheDocument();
  });

  it("should render venue details correctly", async () => {
    const { api } = await import("~/trpc/server");
    vi.mocked(api.venues.getAll).mockResolvedValue([mockVenues[0]]);

    const VenuesPage = (await import("~/app/venues/page")).default;
    render(await VenuesPage());

    // Venue name and type
    expect(screen.getByText("The Grand Theater")).toBeInTheDocument();
    expect(screen.getByText("Theater")).toBeInTheDocument();

    // Description
    expect(
      screen.getByText("Historic theater in the heart of Berlin"),
    ).toBeInTheDocument();

    // Address
    expect(screen.getByText("123 Main Street")).toBeInTheDocument();
    expect(screen.getByText("Berlin 10115")).toBeInTheDocument();

    // Capacity
    expect(screen.getByText("500 capacity")).toBeInTheDocument();

    // Website link
    expect(
      screen.getByRole("link", { name: /visit website/i }),
    ).toHaveAttribute("href", "https://grandtheater.example.com");
  });

  it("should handle venues without optional fields", async () => {
    const venueWithoutExtras = {
      ...mockVenues[1],
      description: null,
      website: null,
      capacity: null,
      postalCode: null,
    };

    const { api } = await import("~/trpc/server");
    vi.mocked(api.venues.getAll).mockResolvedValue([venueWithoutExtras]);

    const VenuesPage = (await import("~/app/venues/page")).default;
    render(await VenuesPage());

    expect(screen.getByText("Jazz Corner")).toBeInTheDocument();
    expect(screen.getByText("Club")).toBeInTheDocument();
    expect(screen.getByText("456 Music Ave")).toBeInTheDocument();
    expect(screen.getByText("Berlin")).toBeInTheDocument(); // No postal code

    // Should not show optional fields
    expect(screen.queryByText(/capacity/)).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /visit website/i }),
    ).not.toBeInTheDocument();
  });

  it("should format venue types correctly", async () => {
    const { api } = await import("~/trpc/server");
    const { formatVenueType } = await import("~/utils/format");

    vi.mocked(api.venues.getAll).mockResolvedValue(mockVenues);

    const VenuesPage = (await import("~/app/venues/page")).default;
    render(await VenuesPage());

    expect(formatVenueType).toHaveBeenCalledWith("THEATER");
    expect(formatVenueType).toHaveBeenCalledWith("CLUB");
    expect(formatVenueType).toHaveBeenCalledWith("OUTDOOR");
  });

  it("should handle empty venues list", async () => {
    const { api } = await import("~/trpc/server");
    vi.mocked(api.venues.getAll).mockResolvedValue([]);

    const VenuesPage = (await import("~/app/venues/page")).default;
    render(await VenuesPage());

    expect(screen.getByText("Found 0 venues")).toBeInTheDocument();
    expect(screen.getByText("No venues found.")).toBeInTheDocument();
  });

  it("should render venue cards with correct structure", async () => {
    const { api } = await import("~/trpc/server");
    vi.mocked(api.venues.getAll).mockResolvedValue([mockVenues[0]]);

    const VenuesPage = (await import("~/app/venues/page")).default;
    render(await VenuesPage());

    // Check for venue card structure
    const venueCard = screen.getByText("The Grand Theater").closest("div");
    expect(venueCard).toBeInTheDocument();

    // Check for icons (emojis in the original component)
    expect(screen.getByText(/📍/)).toBeInTheDocument(); // Address icon
    expect(screen.getByText(/🏙️/)).toBeInTheDocument(); // City icon
    expect(screen.getByText(/👥/)).toBeInTheDocument(); // Capacity icon
  });

  it("should render postal code when available", async () => {
    const { api } = await import("~/trpc/server");
    vi.mocked(api.venues.getAll).mockResolvedValue([mockVenues[0]]);

    const VenuesPage = (await import("~/app/venues/page")).default;
    render(await VenuesPage());

    expect(screen.getByText("Berlin 10115")).toBeInTheDocument();
  });

  it("should render city without postal code when not available", async () => {
    const venueWithoutPostal = {
      ...mockVenues[0],
      postalCode: null,
    };

    const { api } = await import("~/trpc/server");
    vi.mocked(api.venues.getAll).mockResolvedValue([venueWithoutPostal]);

    const VenuesPage = (await import("~/app/venues/page")).default;
    render(await VenuesPage());

    expect(screen.getByText("Berlin")).toBeInTheDocument();
    expect(screen.queryByText("Berlin 10115")).not.toBeInTheDocument();
  });

  it("should handle venues with all different types", async () => {
    const differentTypeVenues = [
      { ...mockVenues[0], venueType: "CONCERT_HALL" },
      { ...mockVenues[1], venueType: "SPORTS_VENUE" },
      { ...mockVenues[2], venueType: "COMMUNITY_CENTER" },
    ];

    const { api } = await import("~/trpc/server");
    const { formatVenueType } = await import("~/utils/format");

    vi.mocked(api.venues.getAll).mockResolvedValue(differentTypeVenues);

    const VenuesPage = (await import("~/app/venues/page")).default;
    render(await VenuesPage());

    expect(formatVenueType).toHaveBeenCalledWith("CONCERT_HALL");
    expect(formatVenueType).toHaveBeenCalledWith("SPORTS_VENUE");
    expect(formatVenueType).toHaveBeenCalledWith("COMMUNITY_CENTER");
  });

  it("should open website links in new tab", async () => {
    const { api } = await import("~/trpc/server");
    vi.mocked(api.venues.getAll).mockResolvedValue([mockVenues[0]]);

    const VenuesPage = (await import("~/app/venues/page")).default;
    render(await VenuesPage());

    const websiteLink = screen.getByRole("link", { name: /visit website/i });
    expect(websiteLink).toHaveAttribute("target", "_blank");
    expect(websiteLink).toHaveAttribute("rel", "noopener noreferrer");
  });
});
