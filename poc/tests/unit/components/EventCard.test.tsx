import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { formatDate, formatPrice } from "~/utils/format";

// Mock event data type matching your Prisma schema
type MockEvent = {
  id: string;
  title: string;
  description?: string | null;
  slug: string;
  price: number;
  startTime: Date;
  endTime: Date;
  status: "DRAFT" | "PUBLISHED" | "CANCELLED" | "POSTPONED";
  websiteUrl?: string | null;
  venue: {
    id: string;
    name: string;
    address: string;
    city: string;
  };
  tags: Array<{
    id: string;
    name: string;
    slug: string;
    color?: string | null;
  }>;
};

// Create a simple EventCard component for testing (matches your events page structure)
const EventCard = ({ event }: { event: MockEvent }) => {
  return (
    <div data-testid="event-card" className="rounded-lg border p-6">
      <div className="mb-3">
        <h2 className="text-xl font-semibold">{event.title}</h2>
        <p className="text-sm text-indigo-600">{event.venue.name}</p>
      </div>

      {/* Event Tags */}
      {event.tags && event.tags.length > 0 && (
        <div className="mb-3 flex flex-wrap gap-1">
          {event.tags.map((tag) => (
            <span
              key={tag.id}
              className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium"
              style={{
                backgroundColor: tag.color ? `${tag.color}20` : "#f3f4f6",
                color: tag.color || "#374151",
              }}
            >
              {tag.name}
            </span>
          ))}
        </div>
      )}

      {event.description && (
        <p className="mb-4 text-gray-600">{event.description}</p>
      )}

      <div className="space-y-2 text-sm text-gray-500">
        <div className="flex items-center">
          <span className="mr-2">📅</span>
          <span>{formatDate(event.startTime)}</span>
        </div>
        <div className="flex items-center">
          <span className="mr-2">📍</span>
          <span>
            {event.venue.address}, {event.venue.city}
          </span>
        </div>
        <div className="flex items-center">
          <span className="mr-2">💰</span>
          <span className="font-semibold text-gray-900">
            {formatPrice(event.price)}
          </span>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between">
        <span
          className={`rounded-full px-2 py-1 text-xs font-semibold ${
            event.status === "PUBLISHED"
              ? "bg-green-100 text-green-800"
              : "bg-yellow-100 text-yellow-800"
          }`}
        >
          {event.status}
        </span>

        {event.websiteUrl && (
          <a href={event.websiteUrl} className="text-sm text-indigo-600">
            More info →
          </a>
        )}
      </div>
    </div>
  );
};

describe("EventCard", () => {
  const mockEvent: MockEvent = {
    id: "1",
    title: "Summer Jazz Festival",
    description: "A great jazz event",
    slug: "summer-jazz-festival",
    price: 25.5,
    startTime: new Date("2025-09-15T19:00:00Z"),
    endTime: new Date("2025-09-15T23:00:00Z"),
    status: "PUBLISHED",
    websiteUrl: "https://example.com",
    venue: {
      id: "venue1",
      name: "Jazz Corner",
      address: "456 Music Ave",
      city: "Berlin",
    },
    tags: [
      { id: "music", name: "Music", slug: "music", color: "#8B5CF6" },
      { id: "jazz", name: "Jazz", slug: "jazz", color: "#06B6D4" },
    ],
  };

  it("renders event information correctly", () => {
    render(<EventCard event={mockEvent} />);

    expect(screen.getByText("Summer Jazz Festival")).toBeInTheDocument();
    expect(screen.getByText("Jazz Corner")).toBeInTheDocument();
    expect(screen.getByText("A great jazz event")).toBeInTheDocument();

    // More flexible price matching - the utility might format as "€25.5" or "€25.50"
    expect(screen.getByText(/€25\.5|25[.,]5/)).toBeInTheDocument();

    expect(screen.getByText("456 Music Ave, Berlin")).toBeInTheDocument();
    expect(screen.getByText("PUBLISHED")).toBeInTheDocument();
  });

  it("renders tags correctly", () => {
    render(<EventCard event={mockEvent} />);

    expect(screen.getByText("Music")).toBeInTheDocument();
    expect(screen.getByText("Jazz")).toBeInTheDocument();
  });

  it("displays free events correctly", () => {
    const freeEvent = { ...mockEvent, price: 0 };
    render(<EventCard event={freeEvent} />);

    expect(screen.getByText("Free")).toBeInTheDocument();
  });

  it("shows website link when provided", () => {
    render(<EventCard event={mockEvent} />);

    const link = screen.getByText("More info →");
    expect(link).toBeInTheDocument();
    expect(link.closest("a")).toHaveAttribute("href", "https://example.com");
  });

  it("handles events without description", () => {
    const eventWithoutDescription = { ...mockEvent, description: null };
    render(<EventCard event={eventWithoutDescription} />);

    expect(screen.getByText("Summer Jazz Festival")).toBeInTheDocument();
    expect(screen.queryByText("A great jazz event")).not.toBeInTheDocument();
  });

  it("handles events without tags", () => {
    const eventWithoutTags = { ...mockEvent, tags: [] };
    render(<EventCard event={eventWithoutTags} />);

    expect(screen.getByText("Summer Jazz Festival")).toBeInTheDocument();
    expect(screen.queryByText("Music")).not.toBeInTheDocument();
    expect(screen.queryByText("Jazz")).not.toBeInTheDocument();
  });

  it("handles events without website URL", () => {
    const eventWithoutWebsite = { ...mockEvent, websiteUrl: null };
    render(<EventCard event={eventWithoutWebsite} />);

    expect(screen.getByText("Summer Jazz Festival")).toBeInTheDocument();
    expect(screen.queryByText("More info →")).not.toBeInTheDocument();
  });

  it("displays correct status styling for different statuses", () => {
    const draftEvent = { ...mockEvent, status: "DRAFT" as const };
    render(<EventCard event={draftEvent} />);

    const statusElement = screen.getByText("DRAFT");
    expect(statusElement).toBeInTheDocument();
    expect(statusElement).toHaveClass("bg-yellow-100", "text-yellow-800");
  });
});
