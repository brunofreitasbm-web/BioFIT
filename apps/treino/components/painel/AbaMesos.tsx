"use client";

import { useState } from "react";
import { MapaMeso } from "@/components/MapaMeso";
import { Cartao } from "@/components/painel/Cartao";
import { cn } from "@/lib/cn";
import { formatarDataCurta } from "@/lib/format";
import type { DadosMesos, ResumoMeso } from "@/lib/painel/mesos";
import { GRUPOS_SEM_META, META_SERIES_SEMANA } from "@/lib/relatorio";

const PAPEL: Record<number, string> = { 1: "Base e adaptação", 2: "Acúmulo de volume", 3: "Intensificação" };
const ESCALA = META_SERIES_SEMANA.max * 1.25;
const num = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 1 });

function BarraGrupo({ grupo, planejado, feito }: { grupo: string; planejado: number; feito: number | null }) {
  const semMeta = GRUPOS_SEM_META.includes(grupo as never);
  const abaixo = feito !== null && planejado > 0 && feito < planejado * 0.8;
  const pct = (v: number) => `${Math.min(100, (v / ESCALA) * 100)}%`;
  return (
    <li className="text-xs">
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <span className="font-medium text-ink">{grupo}</span>
        <span className="tabular-nums text-ink-muted">
          {feito === null ? "não começou" : <span className={cn(abaixo && "font-semibold text-warn")}>{num(feito)} feitas</span>}
          {" · "}
          {num(planejado)} planejadas
        </span>
      </div>
      <div className="relative h-4 w-full overflow-hidden rounded-sm bg-base-700">
        {!semMeta && (
          <span
            aria-hidden="true"
            className="absolute inset-y-0 bg-accent/25"
            style={{ left: pct(META_SERIES_SEMANA.min), width: `${((META_SERIES_SEMANA.max - META_SERIES_SEMANA.min) / ESCALA) * 100}%` }}
          />
        )}
        <span aria-hidden="true" className="absolute inset-y-0 left-0 border-r-2 border-ink/70 bg-ink/10" style={{ width: pct(planejado) }} />
        {feito !== null && <span className={cn("absolute bottom-0 left-0 h-2 rounded-r-sm", abaixo ? "bg-warn" : "bg-brand")} style={{ width: pct(feito) }} />}
      </div>
    </li>
  );
}

function ResumoLinha({ m }: { m: ResumoMeso }) {
  return (
    <tr className="border-t border-line/60">
      <th scope="row" className="py-2 pr-3 text-left font-semibold text-ink">
        Meso {m.meso}
        {m.atual && <span className="ml-1.5 rounded-full border border-brand/50 px-1.5 text-[10px] font-medium text-brand">atual</span>}
      </th>
      <td className="py-2 pr-3 text-ink-muted">{PAPEL[m.meso] ?? "Variação do ciclo"}</td>
      <td className="py-2 pr-3 text-right tabular-nums text-ink">{m.seriesPlanejadasSemana}</td>
      <td className="py-2 pr-3 text-right tabular-nums text-ink">{m.sessoesFeitas}</td>
      <td className="py-2 text-right tabular-nums text-ink-muted">{m.semanas === null ? "–" : num(m.semanas)}</td>
    </tr>
  );
}

export function AbaMesos({ d }: { d: DadosMesos | null }) {
  const inicial = d ? (d.mesos.find((m) => m.atual)?.meso ?? 1) : 1;
  const [mesoSel, setMesoSel] = useState(inicial);
  if (!d) return <p className="py-12 text-center text-ink-muted">Sem histórico de treino sincronizado para montar a trilha.</p>;

  const meso = d.mesos.find((m) => m.meso === mesoSel) ?? d.mesos[0];
  const maxSessoes = Math.max(...d.frequencia.map((f) => f.sessoes), 1);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="lg:col-span-2">
        <MapaMeso status={d.status} sessoes={d.sessoesMeso} daVez={d.daVez} />
      </div>

      <Cartao titulo="Os mesos lado a lado" sub="Séries diretas por semana: uma rodada (A a E) equivale a uma semana.">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[340px] text-xs">
            <thead className="text-ink-faint">
              <tr>
                <th className="pb-1 text-left font-medium">Meso</th>
                <th className="pb-1 text-left font-medium">Papel</th>
                <th className="pb-1 text-right font-medium">Planej./sem</th>
                <th className="pb-1 text-right font-medium">Sessões</th>
                <th className="pb-1 text-right font-medium">Semanas</th>
              </tr>
            </thead>
            <tbody>
              {d.mesos.map((m) => (
                <ResumoLinha key={m.meso} m={m} />
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[11px] text-ink-faint">Sessões e semanas só contam as rodadas de treino. O deload tem metade das séries e distorceria a média.</p>
      </Cartao>

      <Cartao titulo="Sessões por tipo" sub="Quantas vezes cada sessão da trilha foi concluída (todos os mesos).">
        <ul className="space-y-2">
          {d.frequencia.map((f) => {
            const fraca = f.sessoes < maxSessoes * 0.75;
            return (
              <li key={f.tipo} className="flex items-center gap-2 text-xs">
                <span className="w-5 font-mono font-semibold text-ink">{f.tipo}</span>
                <div className="relative h-3.5 flex-1 overflow-hidden rounded-sm bg-base-700">
                  <span className={cn("absolute inset-y-0 left-0 rounded-r-sm", fraca ? "bg-warn" : "bg-brand")} style={{ width: `${(f.sessoes / maxSessoes) * 100}%` }} />
                </div>
                <span className="w-24 text-right tabular-nums text-ink-muted">
                  {f.sessoes}
                  {f.ultimaData && <span className="text-ink-faint"> · {formatarDataCurta(f.ultimaData)}</span>}
                </span>
              </li>
            );
          })}
        </ul>
        <p className="mt-3 text-[11px] text-ink-faint">Barra âmbar: menos de 75% da sessão mais feita. A data é a última vez que foi concluída.</p>
      </Cartao>

      <Cartao className="lg:col-span-2" titulo="Planejado × feito por grupo" sub="Séries diretas por semana. A faixa verde é a meta de 10 a 20; o traço escuro marca o que o meso prescreve.">
        <div className="mb-3 flex gap-1 rounded-full border border-line bg-base-800 p-1 text-xs font-medium" role="group" aria-label="Meso">
          {d.mesos.map((m) => (
            <button
              key={m.meso}
              type="button"
              aria-pressed={mesoSel === m.meso}
              onClick={() => setMesoSel(m.meso)}
              className={cn("flex-1 rounded-full px-3 py-1.5", mesoSel === m.meso ? "bg-brand text-on-solid" : "text-ink-muted hover:text-ink")}
            >
              Meso {m.meso}
            </button>
          ))}
        </div>
        <ul className="grid gap-x-8 gap-y-3 md:grid-cols-2">
          {meso.grupos.map((g) => (
            <BarraGrupo key={g.grupo} {...g} />
          ))}
        </ul>
        <p className="mt-3 text-[11px] text-ink-faint">
          Só séries diretas, sem o trabalho indireto dos secundários. Por isso os números ficam abaixo dos do relatório do app. Barra âmbar: feito abaixo de 80% do planejado. Postura e core não têm meta.
        </p>
      </Cartao>
    </div>
  );
}
