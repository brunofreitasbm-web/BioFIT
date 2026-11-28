import type { ReactNode } from "react";

// Gráfico de linhas em SVG sem biblioteca. O chamador decide a posição x (0 a 1) de cada
// ponto: proporcional à data ou ao índice.

export interface PontoLinha {
  chave: string;
  x: number;
  y: number;
  destaque?: boolean;
}

export interface SerieLinha {
  pontos: PontoLinha[];
  /** classe de stroke da linha */
  classeLinha: string;
  larguraLinha?: number;
  tracejada?: boolean;
  /** desenha um círculo por ponto (maior e verde quando `destaque`) */
  marcadores?: boolean;
}

export interface EscalaY {
  /** faixa mínima: abaixo dela os extremos abrem em ±este valor */
  spanMinimo: number;
  margemPct: number;
  /** não deixa o eixo descer abaixo de zero */
  pisoZero?: boolean;
  /** rótulos nos extremos dos dados (sem a margem) em vez dos extremos do eixo */
  ticksNosDados?: boolean;
  formatarTick: (n: number) => string;
}

const W = 320;
const H = 170;
const PAD = { top: 12, right: 12, bottom: 22 };

interface Props {
  series: SerieLinha[];
  escala: EscalaY;
  padLeft: number;
  rotuloInicio: string;
  rotuloFim: string;
  ariaLabel: string;
  legenda?: ReactNode;
}

export function GraficoLinha({ series, escala, padLeft, rotuloInicio, rotuloFim, ariaLabel, legenda }: Props) {
  const valores = series.flatMap((s) => s.pontos.map((p) => p.y));
  let min = Math.min(...valores);
  let max = Math.max(...valores);
  if (max - min < escala.spanMinimo) {
    min -= escala.spanMinimo;
    max += escala.spanMinimo;
  }
  const margem = (max - min) * escala.margemPct;
  min = escala.pisoZero ? Math.max(0, min - margem) : min - margem;
  max += margem;
  const ticks = escala.ticksNosDados ? [min + margem, (min + max) / 2, max - margem] : [min, (min + max) / 2, max];

  const larguraUtil = W - padLeft - PAD.right;
  const alturaUtil = H - PAD.top - PAD.bottom;
  const unico = series[0].pontos.length === 1;
  const x = (p: PontoLinha) => padLeft + (unico ? larguraUtil / 2 : p.x * larguraUtil);
  const y = (v: number) => PAD.top + (1 - (v - min) / (max - min)) * alturaUtil;
  const caminho = (s: SerieLinha) =>
    s.pontos.map((p, i) => `${i === 0 ? "M" : "L"}${x(p).toFixed(1)},${y(p.y).toFixed(1)}`).join(" ");

  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={ariaLabel}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={padLeft} x2={W - PAD.right} y1={y(t)} y2={y(t)} className="stroke-line" strokeWidth={1} />
            <text x={padLeft - 4} y={y(t) + 3} textAnchor="end" fontSize={9} className="fill-ink-faint">
              {escala.formatarTick(t)}
            </text>
          </g>
        ))}
        <text x={padLeft} y={H - 6} fontSize={9} className="fill-ink-faint">
          {rotuloInicio}
        </text>
        {!unico && (
          <text x={W - PAD.right} y={H - 6} textAnchor="end" fontSize={9} className="fill-ink-faint">
            {rotuloFim}
          </text>
        )}
        {!unico &&
          series.map((s, i) => (
            <path
              key={i}
              d={caminho(s)}
              fill="none"
              className={s.classeLinha}
              strokeWidth={s.larguraLinha ?? 2}
              strokeDasharray={s.tracejada ? "4 3" : undefined}
            />
          ))}
        {series.flatMap((s) =>
          s.marcadores
            ? s.pontos.map((p) =>
                p.destaque ? (
                  <circle key={p.chave} cx={x(p)} cy={y(p.y)} r={4.5} className="fill-accent stroke-base-800" strokeWidth={1.5} />
                ) : (
                  <circle key={p.chave} cx={x(p)} cy={y(p.y)} r={3} className="fill-brand" />
                ),
              )
            : [],
        )}
      </svg>
      {legenda}
    </figure>
  );
}
