import { eventsRouter } from "~/server/api/routers/events";
import { tagsRouter } from "~/server/api/routers/tags";
import { venuesRouter } from "~/server/api/routers/venues";
import { createCallerFactory, createTRPCRouter } from "~/server/api/trpc";

/**
 * This is the primary router for your server.
 *
 * All routers added in /api/routers should be manually added here.
 */
export const appRouter = createTRPCRouter({
  events: eventsRouter,
  venues: venuesRouter,
  tags: tagsRouter,
});

// export type definition of API
export type AppRouter = typeof appRouter;

/**
 * Create a server-side caller for the tRPC API.
 * @example
 * const trpc = createCaller(createContext);
 * const res = await trpc.events.getAll();
 */
export const createCaller = createCallerFactory(appRouter);
