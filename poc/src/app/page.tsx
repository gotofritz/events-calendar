import Link from "next/link";
import { api } from "~/trpc/server";
import { formatPrice } from "~/utils/format";

export default async function HomePage() {
  // Get some upcoming events for the homepage preview
  const upcomingEvents = await api.events.getUpcoming();
  const venues = await api.venues.getAll();

  const avgPrice =
    upcomingEvents.length > 0
      ? upcomingEvents.reduce((sum, e) => sum + e.price, 0) /
        upcomingEvents.length
      : 0;

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Hero Section */}
      <div className="mb-12 text-center">
        <h1 className="mb-4 text-5xl font-bold text-gray-900">
          Events Calendar
        </h1>
        <p className="mx-auto max-w-2xl text-xl text-gray-600">
          Discover live events happening in Berlin. From concerts to theater,
          find your next great experience.
        </p>
      </div>

      {/* Navigation Cards */}
      <div className="mb-12 grid gap-6 md:grid-cols-2">
        <Link
          href="/events"
          className="group rounded-lg border border-gray-200 bg-white p-8 text-center shadow-sm transition-all hover:border-indigo-300 hover:shadow-md"
        >
          <div className="mb-4 text-4xl">🎭</div>
          <h2 className="mb-2 text-2xl font-semibold text-gray-900 group-hover:text-indigo-600">
            Browse Events
          </h2>
          <p className="text-gray-600">
            Explore all upcoming events in the city
          </p>
        </Link>

        <Link
          href="/venues"
          className="group rounded-lg border border-gray-200 bg-white p-8 text-center shadow-sm transition-all hover:border-indigo-300 hover:shadow-md"
        >
          <div className="mb-4 text-4xl">🏛️</div>
          <h2 className="mb-2 text-2xl font-semibold text-gray-900 group-hover:text-indigo-600">
            Discover Venues
          </h2>
          <p className="text-gray-600">Find the best event venues in Berlin</p>
        </Link>
      </div>

      {/* Quick Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg bg-indigo-50 p-6 text-center">
          <div className="text-3xl font-bold text-indigo-600">
            {upcomingEvents.length}
          </div>
          <div className="text-sm text-indigo-800">Upcoming Events</div>
        </div>

        <div className="rounded-lg bg-green-50 p-6 text-center">
          <div className="text-3xl font-bold text-green-600">
            {venues.length}
          </div>
          <div className="text-sm text-green-800">Active Venues</div>
        </div>

        <div className="rounded-lg bg-purple-50 p-6 text-center">
          <div className="text-3xl font-bold text-purple-600">
            {upcomingEvents.filter((e) => e.price === 0).length}
          </div>
          <div className="text-sm text-purple-800">Free Events</div>
        </div>

        <div className="rounded-lg bg-orange-50 p-6 text-center">
          <div className="text-3xl font-bold text-orange-600">
            {formatPrice(avgPrice, { showFree: false })}
          </div>
          <div className="text-sm text-orange-800">Avg. Price</div>
        </div>
      </div>
    </div>
  );
}
