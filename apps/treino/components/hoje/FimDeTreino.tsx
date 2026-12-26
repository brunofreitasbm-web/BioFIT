"use client";

import Link from "next/link";
import { CheckSucesso, NumeroPop } from "@/components/ui/Motion";
import { kgComVirgula } from "@/lib/format";
import type { ResumoTreino } from "@/lib/resumoTreino";

// Peak-End: o treino termina com números e recordes, não com uma barra cheia.
export function FimDeTreino({
  resumo,
  nomes,
  onFechar,
}: {
  resumo: ResumoTreino;
  nomes: Record<string, string>;
  onFechar: () => void;
}) {
  const volume = Math.round(resumo.volumeKg).toLocaleString("pt-BR");
  return (
    <section aria-label="Treino concluído" className="anim-revelar mb-4 border-2 border-brand p-4">
      <div className="flex items-center gap-2.5">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand text-on-solid">
          <CheckSucesso size={18} />
        </span>
        <h2 className="text-2xl font-extrabold uppercase leading-none tracking-tight text-brand">Treino concluído</h2>
      </div>
      <dl className="mt-3 flex gap-6">
        <div>
          <dt className="font-mono text-xs uppercase tracking-[0.08em] text-ink-muted">Séries</dt>
          <dd className="text-3xl font-extrabold tabular-nums text-ink">
            <NumeroPop valor={String(resumo.series)} />
          </dd>
        </div>
        <div>
          <dt className="font-mono text-xs uppercase tracking-[0.08em] text-ink-muted">Volume (kg)</dt>
          <dd className="text-3xl font-extrabold tabular-nums text-ink">
            <NumeroPop valor={volume} />
          </dd>
        </div>
        <div>
          <dt className="font-mono text-xs uppercase tracking-[0.08em] text-ink-muted">Recordes</dt>
          <dd className="text-3xl font-extrabold tabular-nums text-ink">
            <NumeroPop valor={String(resumo.recordes.length)} />
          </dd>
        </div>
      </dl>
      {resumo.recordes.length > 0 && (
        <ul className="mt-3 border-t border-line">
          {resumo.recordes.map((r) => (
            <li key={`${r.exercicioId}-${r.faixa}`} className="flex items-baseline justify-between border-b border-line py-2 text-sm">
              <span className="min-w-0 truncate text-ink">{nomes[r.exercicioId] ?? r.exercicioId}</span>
              <span className="ml-3 shrink-0 font-mono font-bold tabular-nums text-brand">
                {kgComVirgula(r.cargaKg)} kg × {r.reps}
              </span>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-4 flex gap-2">
        <button type="button" onClick={onFechar} className="t-press h-12 flex-1 rounded bg-brand text-sm font-extrabold uppercase tracking-[0.06em] text-on-solid">
          Fechar
        </button>
        <Link href="/relatorio" className="t-press flex h-12 flex-1 items-center justify-center rounded border border-line text-sm font-bold uppercase tracking-[0.06em] text-ink">
          Relatório
        </Link>
      </div>
    </section>
  );
}
