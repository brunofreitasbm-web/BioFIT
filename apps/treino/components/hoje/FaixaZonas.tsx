import { cn } from "@/lib/cn";

// Um segmento por série da sessão; lima = feita. Dá a "pista" inteira do treino num relance.
export function FaixaZonas({ feitas, total }: { feitas: number; total: number }) {
  if (total <= 0) return null;
  return (
    <div
      role="progressbar"
      aria-label="Séries concluídas"
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={feitas}
      className="mb-3 flex items-center gap-2"
    >
      <div className="flex flex-1 gap-[3px]">
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={cn("h-2 flex-1 transition-colors duration-300", i < feitas ? "bg-brand" : "bg-base-600")} />
        ))}
      </div>
      <span className="font-mono text-xs font-semibold tabular-nums text-ink-muted">
        {feitas}/{total}
      </span>
    </div>
  );
}
