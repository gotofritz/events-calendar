import { type NextRequest, NextResponse } from "next/server";
import { createCaller } from "~/server/api/root";
import { createTRPCContext } from "~/server/api/trpc";
import { createSlug } from "~/utils/format";

export async function GET(request: NextRequest) {
  try {
    // Create tRPC context and caller
    const ctx = await createTRPCContext({ req: request });
    const caller = createCaller(ctx);

    // Parse query parameters
    const { searchParams } = new URL(request.url);
    const tags = searchParams.get("tags");
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");

    // Build input for tRPC call
    const input: {
      tagSlugs?: string[];
      startDate?: Date;
      endDate?: Date;
    } = {};

    if (tags) {
      input.tagSlugs = tags.split(",").map((tag) => tag.trim());
    }

    if (startDate) {
      input.startDate = new Date(startDate);
    }

    if (endDate) {
      input.endDate = new Date(endDate);
    }

    // Call tRPC procedure
    const events = await caller.events.getAll(
      Object.keys(input).length > 0 ? input : undefined,
    );

    // Return JSON response
    return NextResponse.json({
      success: true,
      data: events,
      count: events.length,
    });
  } catch (error) {
    console.error("Events API error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch events" },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      title?: string;
      slug?: string;
      description?: string;
      venueId?: string;
      startTime?: string;
      endTime?: string;
      price?: string | number;
      websiteUrl?: string;
      status?: string;
      tagIds?: string[];
    };

    // Create tRPC context and caller
    const ctx = await createTRPCContext({ req: request });
    const caller = createCaller(ctx);

    // Validate required fields
    const { title, venueId, startTime, endTime } = body;
    if (!title || !venueId || !startTime || !endTime) {
      return NextResponse.json(
        {
          success: false,
          error: "Missing required fields: title, venueId, startTime, endTime",
        },
        { status: 400 },
      );
    }

    // Convert date strings to Date objects
    const eventData = {
      title,
      slug: body.slug || createSlug(title), // Use utility function
      description: body.description,
      venueId,
      startTime: new Date(startTime),
      endTime: new Date(endTime),
      price: body.price ? parseFloat(body.price.toString()) : 0,
      websiteUrl: body.websiteUrl,
      status:
        (body.status as "DRAFT" | "PUBLISHED" | "CANCELLED" | "POSTPONED") ||
        "PUBLISHED",
      tagIds: body.tagIds,
    };

    // Call tRPC procedure
    const event = await caller.events.create(eventData);

    return NextResponse.json(
      {
        success: true,
        data: event,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Create event API error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to create event" },
      { status: 500 },
    );
  }
}
