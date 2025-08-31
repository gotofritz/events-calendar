import { z } from "zod";
import { createTRPCRouter, publicProcedure } from "~/server/api/trpc";

export const eventsRouter = createTRPCRouter({
  // Get all events with optional filtering
  getAll: publicProcedure
    .input(
      z
        .object({
          tagSlugs: z.array(z.string()).optional(),
          startDate: z.date().optional(),
          endDate: z.date().optional(),
        })
        .optional(),
    )
    .query(async ({ ctx, input }) => {
      const { tagSlugs, startDate, endDate } = input || {};

      return ctx.db.event.findMany({
        where: {
          status: "PUBLISHED",
          ...(startDate && { startTime: { gte: startDate } }),
          ...(endDate && { startTime: { lte: endDate } }),
          ...(tagSlugs &&
            tagSlugs.length > 0 && {
              tags: {
                some: {
                  slug: { in: tagSlugs },
                },
              },
            }),
        },
        include: {
          venue: true,
          tags: true,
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
          tags: true,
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
          tags: true,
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
        tags: true,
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
        tagIds: z.array(z.string()).optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const { tagIds, ...eventData } = input;

      return ctx.db.event.create({
        data: {
          ...eventData,
          ...(tagIds && {
            tags: {
              connect: tagIds.map((id) => ({ id })),
            },
          }),
        },
        include: {
          venue: true,
          tags: true,
        },
      });
    }),
});
