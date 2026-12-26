"use client";

import { useState } from "react";
import { ChevronDown, HelpCircle, RefreshCw, Watch } from "lucide-react";
import { Acordeao, BotaoCarregando } from "@/components/ui/Motion";
import { numeroBR } from "@/lib/format";

interface FaixaTreino {
  inicio: number; // ms epoch
  fim: number;
  rotulo: string;
}

const W = 520;
const H = 170;
const PAD = { top: 10, right: 10, bottom: 24, left: 34 };
const hora = (ms: number) => new Date(ms).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Belem" });

// Curva de um dia (Body Battery ou estresse, 0–100) com os treinos sombreados por cima.
export function CurvaIntraday({
  pontos,
  rotulo,
  treinos = [],
  onSincronizar,
}: {
  pontos: [number, number][];
  rotulo: string;
  treinos?: FaixaTreino[];
  onSincronizar?: () => Promise<void> | void;
}) {
  const [mostrarGuia, setMostrarGuia] = useState(false);

  if (pontos.length < 2) {
    return (
      <div className="flex flex-col items-center rounded-lg border border-dashed border-line bg-base-900/40 px-4 py-6 text-center">
        <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full border border-line bg-base-800 text-ink-muted">
          <Watch className="h-5 w-5" aria-hidden="true" />
        </div>
        <p className="text-sm font-medium text-ink">Sem curva de {rotulo.toLowerCase()} neste dia</p>
        <p className="mt-1 max-w-md text-xs leading-relaxed text-ink-muted">
          O relógio pode não ter sido sincronizado ainda ou ficou fora do pulso durante este período.
        </p>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          {onSincronizar && (
            <BotaoCarregando
              onExecutar={onSincronizar}
              className="inline-flex items-center justify-center rounded-full border border-brand/60 bg-brand-soft/60 px-3.5 py-1.5 text-xs font-semibold text-brand hover:bg-brand-soft disabled:opacity-60"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Sincronizar agora
            </BotaoCarregando>
          )}
          <div className="t-acc" data-open={mostrarGuia ? "true" : "false"}>
            <button
              type="button"
              onClick={() => setMostrarGuia((v) => !v)}
              aria-expanded={mostrarGuia}
              className="t-press inline-flex items-center gap-1.5 rounded-full border border-line bg-base-800 px-3 py-1.5 text-xs font-medium text-ink-muted hover:text-ink"
            >
              <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{mostrarGuia ? "Ocultar guia" : "Ver guia de sincronização"}</span>
              <span className="t-acc-chevron" aria-hidden="true">
                <ChevronDown className="h-3.5 w-3.5" />
              </span>
            </button>
          </div>
        </div>
        <Acordeao aberto={mostrarGuia} className="w-full max-w-md">
          <ol className="mt-3 list-decimal space-y-1 rounded-lg border border-line bg-base-800/80 p-3 pl-7 text-left text-xs leading-relaxed text-ink-muted">
            <li>Abra o app <strong className="text-ink">Garmin Connect</strong> no celular e aguarde o ícone de sincronização concluir.</li>
            <li>Use o relógio no pulso ao longo do dia e para dormir — pausas longas interrompem a curva de Body Battery, Sono e VFC.</li>
            <li>Depois que os dados aparecerem no Garmin Connect, clique em <strong className="text-ink">Sincronizar agora</strong> para recarregar o painel.</li>
          </ol>
        </Acordeao>
      </div>
    );
  }

  const t0 = pontos[0][0];
  const t1 = pontos[pontos.length - 1][0];
  const w = W - PAD.left - PAD.right;
  const h = H - PAD.top - PAD.bottom;
  const X = (t: number) => PAD.left + ((t - t0) / Math.max(1, t1 - t0)) * w;
  const Y = (v: number) => PAD.top + (1 - v / 100) * h;
  const caminho = pontos.map((p, i) => `${i === 0 ? "M" : "L"}${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join(" ");
  const marcas = [t0, t0 + (t1 - t0) / 2, t1];
  const ultimo = pontos[pontos.length - 1][1];

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="h-auto w-full"
      role="img"
      aria-label={`${rotulo} ao longo do dia, de ${hora(t0)} a ${hora(t1)}. Último valor ${numeroBR(ultimo, 0)}.`}
    >
      {[0, 50, 100].map((v) => (
        <g key={v}>
          <line x1={PAD.left} x2={W - PAD.right} y1={Y(v)} y2={Y(v)} className="stroke-line" strokeWidth={1} />
          <text x={PAD.left - 4} y={Y(v) + 4} textAnchor="end" fontSize={12} className="fill-ink-muted">
            {v}
          </text>
        </g>
      ))}
      {treinos
        .filter((t) => t.fim >= t0 && t.inicio <= t1)
        .map((t) => (
          <g key={t.inicio}>
            <rect
              x={X(Math.max(t.inicio, t0))}
              y={PAD.top}
              width={Math.max(2, X(Math.min(t.fim, t1)) - X(Math.max(t.inicio, t0)))}
              height={h}
              className="fill-warn/25"
            />
            <text x={X(Math.max(t.inicio, t0)) + 3} y={PAD.top + 12} fontSize={11} className="fill-warn">
              {t.rotulo}
            </text>
          </g>
        ))}
      <path d={caminho} fill="none" className="stroke-accent" strokeWidth={2} strokeLinejoin="round" />
      {marcas.map((t, i) => (
        <text key={i} x={X(t)} y={H - 5} textAnchor={i === 0 ? "start" : i === 2 ? "end" : "middle"} fontSize={12} className="fill-ink-muted">
          {hora(t)}
        </text>
      ))}
    </svg>
  );
}
