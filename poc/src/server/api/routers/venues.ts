import { z } from "zod";
import { createTRPCRouter, publicProcedure } from "~/server/api/trpc";

export const venuesRouter = createTRPCRouter({
  // Get all venues
  getAll: publicProcedure.query(async ({ ctx }) => {
    return ctx.db.venue.findMany({
      orderBy: {
        name: "asc",
      },
    });
  }),

  // Get venue by ID
  getById: publicProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      return ctx.db.venue.findUnique({
        where: { id: input.id },
        include: {
          events: {
            where: {
              startTime: {
                gte: new Date(), // Only future events
              },
              status: "PUBLISHED",
            },
            orderBy: {
              startTime: "asc",
            },
          },
        },
      });
    }),

  // Get venue by slug
  getBySlug: publicProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ ctx, input }) => {
      return ctx.db.venue.findUnique({
        where: { slug: input.slug },
        include: {
          events: {
            where: {
              startTime: {
                gte: new Date(), // Only future events
              },
              status: "PUBLISHED",
            },
            orderBy: {
              startTime: "asc",
            },
          },
        },
      });
    }),
});
