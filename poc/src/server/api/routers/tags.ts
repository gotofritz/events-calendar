import { z } from "zod";
import { createTRPCRouter, publicProcedure } from "~/server/api/trpc";

export const tagsRouter = createTRPCRouter({
  // Get all tags
  getAll: publicProcedure.query(async ({ ctx }) => {
    return ctx.db.eventTag.findMany({
      include: {
        parent: true,
        children: true,
        _count: {
          select: { events: true },
        },
      },
      orderBy: {
        name: "asc",
      },
    });
  }),

  // Get top-level tags (no parent)
  getTopLevel: publicProcedure.query(async ({ ctx }) => {
    return ctx.db.eventTag.findMany({
      where: {
        parentId: null,
      },
      include: {
        children: true,
        _count: {
          select: { events: true },
        },
      },
      orderBy: {
        name: "asc",
      },
    });
  }),

  // Get tag by slug with its events
  getBySlug: publicProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ ctx, input }) => {
      return ctx.db.eventTag.findUnique({
        where: { slug: input.slug },
        include: {
          parent: true,
          children: true,
          events: {
            include: {
              venue: true,
              tags: true,
            },
            where: {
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
