import { type NextRequest, NextResponse } from "next/server";
import { createCaller } from "~/server/api/root";
import { createTRPCContext } from "~/server/api/trpc";

export async function GET(request: NextRequest) {
  try {
    // Create tRPC context and caller
    const ctx = await createTRPCContext({ req: request });
    const caller = createCaller(ctx);

    // Call tRPC procedure
    const tags = await caller.tags.getAll();

    // Return JSON response
    return NextResponse.json({
      success: true,
      data: tags,
      count: tags.length,
    });
  } catch (error) {
    console.error("Tags API error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch tags" },
      { status: 500 },
    );
  }
}
