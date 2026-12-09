import { NextResponse } from "next/server";

// Thin proxy to the Python FastAPI inference service (ml_service/).
// The model itself is NEVER reimplemented in JavaScript — this route only
// forwards validated JSON to ML_API_URL and relays the response.
export const dynamic = "force-dynamic";

const API_URL = process.env.ML_API_URL ?? "https://cosmicwatch-api.vercel.app";
const TIMEOUT_MS = 10_000;

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  try {
    const upstream = await fetch(`${API_URL}/predict`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    const payload = await upstream.json();
    return NextResponse.json(payload, { status: upstream.status });
  } catch (err) {
    console.error("ML inference service unreachable:", err);
    return NextResponse.json(
      {
        error:
          "The ML inference service is not reachable. Start it with `uvicorn main:app --port 8000` in ml_service/ (see README — ML API setup), or set ML_API_URL to a deployed service URL.",
      },
      { status: 502 }
    );
  }
}
