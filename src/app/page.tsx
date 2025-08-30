import { api } from "~/trpc/server";

export default async function HomePage() {
  // Server-side tRPC calls - using our new routers
  const events = await api.events.getAll();
  const venues = await api.venues.getAll();

  return (
    <main className="container mx-auto px-4 py-8">
      <h1 className="mb-8 text-4xl font-bold">Events Calendar</h1>

      <div className="grid gap-8 lg:grid-cols-2">
        <div>
          <h2 className="mb-4 text-2xl font-semibold">
            Events ({events.length})
          </h2>
          <div className="space-y-4">
            {events.map((event) => (
              <div key={event.id} className="rounded-lg border p-4">
                <h3 className="font-semibold">{event.title}</h3>
                <p className="text-sm text-gray-600">{event.description}</p>
                <p className="text-sm">
                  <strong>Venue:</strong> {event.venue.name}
                </p>
                <p className="text-sm">
                  <strong>Date:</strong> {event.startTime.toLocaleDateString()}
                </p>
                <p className="text-sm">
                  <strong>Price:</strong>{" "}
                  {event.price === 0 ? "Free" : `€${event.price}`}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div>
          <h2 className="mb-4 text-2xl font-semibold">
            Venues ({venues.length})
          </h2>
          <div className="space-y-4">
            {venues.map((venue) => (
              <div key={venue.id} className="rounded-lg border p-4">
                <h3 className="font-semibold">{venue.name}</h3>
                <p className="text-sm text-gray-600">{venue.description}</p>
                <p className="text-sm">
                  <strong>Location:</strong> {venue.address}, {venue.city}
                </p>
                <p className="text-sm">
                  <strong>Type:</strong> {venue.venueType}
                </p>
                {venue.capacity && (
                  <p className="text-sm">
                    <strong>Capacity:</strong> {venue.capacity}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
