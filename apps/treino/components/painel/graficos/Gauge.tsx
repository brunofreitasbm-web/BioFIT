import { cn } from "@/lib/cn";
import { PRONTIDAO_LEVE_MIN, PRONTIDAO_MODERADO_MIN, PRONTIDAO_PESADO_MIN } from "@/lib/painel/prontidao";

// Medidor semicircular 0–100. A cor segue a recomendação, mas o número e o texto também
// aparecem: a cor nunca é o único canal de informação.

const COR = (v: number) =>
  v >= PRONTIDAO_PESADO_MIN ? "stroke-accent" : v >= PRONTIDAO_MODERADO_MIN ? "stroke-brand" : v >= PRONTIDAO_LEVE_MIN ? "stroke-warn" : "stroke-danger";

export function Gauge({
  valor,
  rotulo,
  badge,
  badgeClassName,
  sub,
}: {
  valor: number | null;
  rotulo: string;
  badge?: string;
  badgeClassName?: string;
  sub?: string;
}) {
  const R = 70;
  const C = Math.PI * R;
  const v = valor === null ? 0 : Math.min(100, Math.max(0, valor));
  const arco = `M ${90 - R} 90 A ${R} ${R} 0 0 1 ${90 + R} 90`;
  return (
    <figure className="mx-auto w-full max-w-[240px]">
      <svg viewBox="0 0 180 104" className="h-auto w-full" role="img" aria-label={`${rotulo}: ${valor ?? "sem dados"} de 100`}>
        <path d={arco} fill="none" className="stroke-base-600" strokeWidth={12} strokeLinecap="round" />
        {valor !== null && (
          <path d={arco} fill="none" className={COR(v)} strokeWidth={12} strokeLinecap="round" strokeDasharray={`${(v / 100) * C} ${C}`} />
        )}
        <text x={90} y={78} textAnchor="middle" className="fill-ink font-display" fontSize={40} fontWeight={700}>
          {valor ?? "—"}
        </text>
        <text x={90} y={98} textAnchor="middle" className="fill-ink-muted" fontSize={12}>
          {rotulo}
        </text>
      </svg>
      {(badge || sub) && (
        <figcaption className="mt-2 flex flex-col items-center gap-1.5 text-center">
          {badge && (
            <span className={cn("inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold", badgeClassName)}>
              {badge}
            </span>
          )}
          {sub && <p className="text-xs leading-relaxed text-ink-muted">{sub}</p>}
        </figcaption>
      )}
    </figure>
  );
}
