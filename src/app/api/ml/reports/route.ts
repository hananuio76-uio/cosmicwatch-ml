import { NextResponse } from "next/server";
import { ML_REPORTS } from "@/lib/cw/ml";

// Pre-rendered once at build time from ml-reports.json (generated from the real
// ml/ artifacts) — no Python needed to serve the static ML report data.
export const dynamic = "force-static";

export async function GET() {
  return NextResponse.json(ML_REPORTS);
}
