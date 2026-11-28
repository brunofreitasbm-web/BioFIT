import { executarSync } from "@/lib/servidor/garminSync";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Sync diário com a Garmin Connect Personal API, disparado pelo Vercel Cron (vercel.json).
// A lógica e a documentação dos parâmetros estão em lib/servidor/garminSync.ts.
export const GET = (req: Request) => executarSync(req);
