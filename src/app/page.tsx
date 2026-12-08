import { CosmicWatchProvider } from "@/components/cw/store";
import { Shell } from "@/components/cw/shell";
import { DashboardBody } from "@/components/cw/dashboard";
import { getDataset } from "@/lib/cw/db";

// The dataset is read on the server (SQLite → CSV fallback) and passed to the
// client as initial state, so the dashboard renders fully on first paint —
// no loading spinner and no extra /api/data round-trip. The route is statically
// generated at build time on Vercel.
export default async function Home() {
  let initialData: Awaited<ReturnType<typeof getDataset>> | undefined;
  try {
    initialData = await getDataset();
  } catch (err) {
    console.error("Server-side dataset load failed:", err);
  }

  return (
    <CosmicWatchProvider initialData={initialData}>
      <Shell>
        <DashboardBody />
      </Shell>
    </CosmicWatchProvider>
  );
}
