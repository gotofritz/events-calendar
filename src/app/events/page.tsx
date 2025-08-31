import Link from "next/link";
import { api } from "~/trpc/server";

type Props = {
  searchParams: { tags?: string };
};

export default async function EventsPage({ searchParams }: Props) {
  const selectedTags = searchParams.tags ? searchParams.tags.split(",") : [];

  // Fetch events with tag filtering
  const events = await api.events.getAll(
    selectedTags.length > 0 ? { tagSlugs: selectedTags } : undefined,
  );

  // Fetch all tags for the filter
  const allTags = await api.tags.getAll();

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  };

  const formatPrice = (price: number) => {
    return price === 0 ? "Free" : `€${price.toFixed(2)}`;
  };

  const createFilterUrl = (tagSlug: string) => {
    const currentTags = new Set(selectedTags);
    if (currentTags.has(tagSlug)) {
      currentTags.delete(tagSlug);
    } else {
      currentTags.add(tagSlug);
    }

    const tagParams = Array.from(currentTags).join(",");
    return tagParams ? `/events?tags=${tagParams}` : "/events";
  };

  const clearFilters = () => "/events";

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="mb-4 text-4xl font-bold text-gray-900">
          Live Events in Berlin
        </h1>
        <p className="text-lg text-gray-600">
          Discover upcoming events happening around the city
        </p>
      </div>

      {/* Tag Filter */}
      <div className="mb-8 rounded-lg border border-gray-200 bg-white p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">
            Filter by Tags
          </h2>
          {selectedTags.length > 0 && (
            <Link
              href={clearFilters()}
              className="text-sm text-indigo-600 hover:text-indigo-500"
            >
              Clear all
            </Link>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {allTags.map((tag) => {
            const isSelected = selectedTags.includes(tag.slug);
            return (
              <Link
                key={tag.id}
                href={createFilterUrl(tag.slug)}
                className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-medium transition-colors ${
                  isSelected
                    ? "bg-indigo-100 text-indigo-800 hover:bg-indigo-200"
                    : "bg-gray-100 text-gray-800 hover:bg-gray-200"
                }`}
                style={
                  tag.color && isSelected
                    ? {
                        backgroundColor: `${tag.color}20`,
                        color: tag.color,
                        borderColor: tag.color,
                      }
                    : {}
                }
              >
                {tag.name}
                <span className="ml-1 text-xs opacity-75">
                  ({tag._count.events})
                </span>
              </Link>
            );
          })}
        </div>

        {selectedTags.length > 0 && (
          <div className="mt-3 text-sm text-gray-600">
            Showing events tagged with: {selectedTags.join(", ")}
          </div>
        )}
      </div>

      <div className="mb-6">
        <p className="text-sm text-gray-500">
          Found {events.length} events
          {selectedTags.length > 0 && ` matching your filters`}
        </p>
      </div>

      {events.length === 0 ? (
        <div className="rounded-lg border border-gray-200 p-8 text-center">
          <p className="text-gray-500">
            {selectedTags.length > 0
              ? "No events found matching your selected tags."
              : "No events found."}
          </p>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <div
              key={event.id}
              className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm transition-shadow hover:shadow-md"
            >
              <div className="p-6">
                <div className="mb-3">
                  <h2 className="text-xl font-semibold text-gray-900">
                    {event.title}
                  </h2>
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
                          backgroundColor: tag.color
                            ? `${tag.color}20`
                            : "#f3f4f6",
                          color: tag.color || "#374151",
                        }}
                      >
                        {tag.name}
                      </span>
                    ))}
                  </div>
                )}

                {event.description && (
                  <p className="mb-4 line-clamp-2 text-gray-600">
                    {event.description}
                  </p>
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
                    className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${
                      event.status === "PUBLISHED"
                        ? "bg-green-100 text-green-800"
                        : "bg-yellow-100 text-yellow-800"
                    }`}
                  >
                    {event.status}
                  </span>

                  {event.websiteUrl && (
                    <a
                      href={event.websiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-indigo-600 hover:text-indigo-500"
                    >
                      More info →
                    </a>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
