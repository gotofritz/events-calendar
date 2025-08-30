import { z } from "zod";
import { createTRPCRouter, publicProcedure } from "~/server/api/trpc";

export const eventsRouter = createTRPCRouter({
  // Get all events
  getAll: publicProcedure.query(async ({ ctx }) => {
    return ctx.db.event.findMany({
      include: {
        venue: true, // Include venue details
      },
      orderBy: {
        startTime: "asc",
      },
    });
  }),

  // Get event by ID
  getById: publicProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      return ctx.db.event.findUnique({
        where: { id: input.id },
        include: {
          venue: true,
        },
      });
    }),

  // Get event by slug
  getBySlug: publicProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ ctx, input }) => {
      return ctx.db.event.findUnique({
        where: { slug: input.slug },
        include: {
          venue: true,
        },
      });
    }),

  // Get upcoming events (next 30 days)
  getUpcoming: publicProcedure.query(async ({ ctx }) => {
    const now = new Date();
    const thirtyDaysFromNow = new Date();
    thirtyDaysFromNow.setDate(now.getDate() + 30);

    return ctx.db.event.findMany({
      where: {
        startTime: {
          gte: now,
          lte: thirtyDaysFromNow,
        },
        status: "PUBLISHED",
      },
      include: {
        venue: true,
      },
      orderBy: {
        startTime: "asc",
      },
      take: 10,
    });
  }),

  // Create new event
  create: publicProcedure
    .input(
      z.object({
        title: z.string().min(1),
        description: z.string().optional(),
        slug: z.string().min(1),
        venueId: z.string(),
        startTime: z.date(),
        endTime: z.date(),
        price: z.number().min(0).default(0),
        websiteUrl: z.string().url().optional(),
        status: z
          .enum(["DRAFT", "PUBLISHED", "CANCELLED", "POSTPONED"])
          .default("PUBLISHED"),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.db.event.create({
        data: input,
        include: {
          venue: true,
        },
      });
    }),
});
