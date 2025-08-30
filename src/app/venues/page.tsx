import { api } from "~/trpc/server";

export default async function VenuesPage() {
  const venues = await api.venues.getAll();

  const formatVenueType = (type: string) => {
    return type
      .replace(/_/g, " ")
      .toLowerCase()
      .replace(/\b\w/g, (l) => l.toUpperCase());
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="mb-4 text-4xl font-bold text-gray-900">Event Venues</h1>
        <p className="text-lg text-gray-600">
          Discover the best venues hosting live events in Berlin
        </p>
      </div>

      <div className="mb-6">
        <p className="text-sm text-gray-500">Found {venues.length} venues</p>
      </div>

      {venues.length === 0 ? (
        <div className="rounded-lg border border-gray-200 p-8 text-center">
          <p className="text-gray-500">No venues found.</p>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {venues.map((venue) => (
            <div
              key={venue.id}
              className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm transition-shadow hover:shadow-md"
            >
              <div className="p-6">
                <div className="mb-3">
                  <h2 className="text-xl font-semibold text-gray-900">
                    {venue.name}
                  </h2>
                  <p className="text-sm text-indigo-600">
                    {formatVenueType(venue.venueType)}
                  </p>
                </div>

                {venue.description && (
                  <p className="mb-4 text-gray-600">{venue.description}</p>
                )}

                <div className="space-y-2 text-sm text-gray-500">
                  <div className="flex items-center">
                    <span className="mr-2">📍</span>
                    <span>{venue.address}</span>
                  </div>

                  <div className="flex items-center">
                    <span className="mr-2">🏙️</span>
                    <span>
                      {venue.city} {venue.postalCode}
                    </span>
                  </div>

                  {venue.capacity && (
                    <div className="flex items-center">
                      <span className="mr-2">👥</span>
                      <span>{venue.capacity} capacity</span>
                    </div>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between">
                  {venue.website && (
                    <a
                      href={venue.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-indigo-600 hover:text-indigo-500"
                    >
                      Visit website →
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
