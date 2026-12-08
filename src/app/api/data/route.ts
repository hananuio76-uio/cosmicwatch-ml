import { NextResponse } from "next/server";
import { getDataset } from "@/lib/cw/db";

// force-static: the JSON is pre-rendered once at build time and served as a
// static file. No serverless function runs on each request — fast + reliable.
export const dynamic = "force-static";

export async function GET() {
  try {
    const data = await getDataset();
    return NextResponse.json(data);
  } catch (err) {
    console.error("Failed to load CosmicWatch dataset:", err);
    return NextResponse.json(
      { error: "Failed to load dataset from SQLite database." },
      { status: 500 }
    );
  }
}
