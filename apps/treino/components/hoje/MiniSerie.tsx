import { cn } from "@/lib/cn";

// Série dos últimos dias em SVG, na mesma escala do eixo. O último valor (hoje) leva a cor da
// marca; os anteriores ficam neutros. Dia sem leitura vira um traço no chão, não um zero.
// `faixa` desenha a banda da linha de base pessoal atrás da linha (usada na VFC).
export function MiniSerie({
  valores,
  tipo,
  rotulo,
  faixa,
  larga,
  className,
}: {
  valores: (number | null)[];
  tipo: "barras" | "linha";
  rotulo: string;
  faixa?: [number, number] | null;
  /** Para o card de largura total: viewBox mais largo, sem sobra nas laterais. */
  larga?: boolean;
  className?: string;
}) {
  const W = larga ? 320 : 160;
  const H = larga ? 72 : 56;
  const PAD = 4;
  const lidos = valores.filter((v): v is number => v !== null);
  if (lidos.length === 0) return null;

  const extremos = [...lidos, ...(faixa ?? [])];
  const min = tipo === "barras" ? 0 : Math.min(...extremos);
  const max = Math.max(...extremos);
  const span = max - min || 1;
  const y = (v: number) => H - PAD - ((v - min) / span) * (H - PAD * 2);
  const passo = W / valores.length;
  const x = (i: number) => passo * i + passo / 2;

  const pontos = valores.map((v, i) => (v === null ? null : { x: x(i), y: y(v) }));
  const ultimo = valores.length - 1;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={rotulo} className={cn("w-full overflow-visible", className)}>
      {faixa && <rect x={0} y={y(faixa[1])} width={W} height={Math.max(2, y(faixa[0]) - y(faixa[1]))} rx={2} className="fill-ink/10" />}
      {tipo === "barras" &&
        valores.map((v, i) => {
          const larg = Math.min(14, passo - 6);
          if (v === null) return <rect key={i} x={x(i) - larg / 2} y={H - PAD - 1} width={larg} height={1.5} rx={0.75} className="fill-line" />;
          const topo = y(v);
          return <rect key={i} x={x(i) - larg / 2} y={topo} width={larg} height={H - PAD - topo} rx={2} className={i === ultimo ? "fill-brand" : "fill-base-500"} />;
        })}
      {tipo === "linha" && (
        <>
          <polyline
            fill="none"
            strokeWidth={1.5}
            strokeLinejoin="round"
            strokeLinecap="round"
            className="stroke-ink-faint"
            points={pontos
              .filter((p): p is { x: number; y: number } => p !== null)
              .map((p) => `${p.x},${p.y}`)
              .join(" ")}
          />
          {pontos.map((p, i) => (p ? <circle key={i} cx={p.x} cy={p.y} r={i === ultimo ? 3.5 : 2} className={i === ultimo ? "fill-brand" : "fill-ink-faint"} /> : null))}
        </>
      )}
    </svg>
  );
}
