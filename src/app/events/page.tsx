import { api } from "~/trpc/server";

export default async function EventsPage() {
  const events = await api.events.getAll();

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

      <div className="mb-6">
        <p className="text-sm text-gray-500">Found {events.length} events</p>
      </div>

      {events.length === 0 ? (
        <div className="rounded-lg border border-gray-200 p-8 text-center">
          <p className="text-gray-500">No events found.</p>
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
