import { type NextRequest, NextResponse } from "next/server";
import { createCaller } from "~/server/api/root";
import { createTRPCContext } from "~/server/api/trpc";

export async function GET(request: NextRequest) {
  try {
    // Create tRPC context and caller
    const ctx = await createTRPCContext({ req: request });
    const caller = createCaller(ctx);

    // Call tRPC procedure
    const venues = await caller.venues.getAll();

    // Return JSON response
    return NextResponse.json({
      success: true,
      data: venues,
      count: venues.length,
    });
  } catch (error) {
    console.error("Venues API error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch venues" },
      { status: 500 },
    );
  }
}
