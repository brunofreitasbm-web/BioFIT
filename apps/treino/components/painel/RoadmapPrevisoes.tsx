"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";
import { numeroBR } from "@/lib/format";
import { ateODeload, projetar1RM, simularCarga, simularVolume, type ExercicioE1rm, type MetaGrupo } from "@/lib/painel/previsoes";
import type { DadosMesos } from "@/lib/painel/mesos";
import { META_SERIES_SEMANA } from "@/lib/relatorio";
import { SESSOES } from "@/lib/exercicios";
import { somaDias } from "@/lib/datas";
import { Cartao } from "./Cartao";

const SITUACAO = { abaixo: "abaixo da meta", dentro: "dentro da meta", acima: "acima da meta", sem_meta: "sem meta" } as const;
const COR = { abaixo: "text-warn", dentro: "text-accent", acima: "text-danger", sem_meta: "text-ink-muted" } as const;
const dm = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

function Passo({ rotulo, valor, onMenos, onMais, un }: { rotulo: string; valor: number; onMenos: () => void; onMais: () => void; un: string }) {
  const b = "grid h-11 w-11 place-items-center rounded-full border border-line bg-base-800 text-lg text-ink";
  return (
    <div className="flex items-center justify-between gap-3 py-1">
      <span className="text-sm text-ink-muted">{rotulo}</span>
      <span className="flex items-center gap-2">
        <button type="button" className={b} onClick={onMenos} aria-label={`Diminuir ${rotulo}`}>−</button>
        <b className="min-w-[72px] text-center tabular-nums text-ink">{numeroBR(valor, 2)} {un}</b>
        <button type="button" className={b} onClick={onMais} aria-label={`Aumentar ${rotulo}`}>+</button>
      </span>
    </div>
  );
}

// Roadmap com o que o app já registrou: fila de sessões e deload, metas por grupo, projeção de 1RM e simulador.
export function RoadmapPrevisoes({ mesos, metas, e1rm, hoje }: { mesos: DadosMesos | null; metas: MetaGrupo[]; e1rm: ExercicioE1rm[]; hoje: string }) {
  const [grupo, setGrupo] = useState<string | null>(null);
  const [extra, setExtra] = useState(2);
  const [exId, setExId] = useState<string | null>(null);
  const [kg, setKg] = useState(1.25);
  const [sem, setSem] = useState(8);

  const status = mesos?.status;
  const ordem = SESSOES as readonly string[];
  const i0 = Math.max(0, ordem.indexOf(mesos?.daVez ?? "A"));
  const fila = Array.from({ length: 10 }, (_, i) => ordem[(i0 + i) % ordem.length]);
  const deload = status ? ateODeload(status, hoje) : null;
  const comMeta = metas.filter((m) => m.situacao !== "sem_meta").sort((a, b) => a.seriesPorSemana - b.seriesPorSemana);
  const g = comMeta.find((m) => m.grupo === grupo) ?? comMeta[0];
  const ex = e1rm.find((x) => x.id === exId) ?? e1rm[0];
  const projs = e1rm.map((x) => ({ x, p: projetar1RM(x.pontos) }));
  const exProj = ex ? projetar1RM(ex.pontos) : null;
  const simV = g ? simularVolume(g.seriesPorSemana, extra) : null;

  return (
    <div className="mb-4 grid gap-4 lg:grid-cols-2">
      {status && deload && (
        <Cartao className="lg:col-span-2" titulo="Próximas sessões" sub="A fila segue a ordem A → E. Dias de descanso deslocam as datas.">
          <ol className="flex flex-wrap gap-2" aria-label="Fila de sessões">
            {fila.map((t, i) => (
              <li key={i} className={cn("grid min-w-[56px] place-items-center rounded-lg border px-3 py-2 text-sm font-bold", i === 0 ? "border-brand bg-brand-soft text-ink" : "border-line text-ink-muted")}>
                {t}<small className="font-normal">{i === 0 ? "próxima" : ""}</small>
              </li>
            ))}
          </ol>
          <p className="mt-3 text-sm text-ink-muted">
            {status.isDeload ? `Você está no deload do meso ${status.meso}. ${deload.textoDeload}` : `Faltam ${deload.sessoes} sessões de treino até o deload do meso ${status.meso} (rodada ${status.rodada} de 4), por volta de ${dm(deload.dataISO!)} no ritmo de 5 por semana. ${deload.textoDeload}`}
          </p>
        </Cartao>
      )}

      {comMeta.length > 0 && (
        <Cartao titulo="Metas de séries por grupo" sub={`Séries diretas por semana nos últimos 28 dias, contra a meta de ${META_SERIES_SEMANA.min} a ${META_SERIES_SEMANA.max}.`}>
          <ul className="divide-y divide-line/60">
            {comMeta.map((m) => (
              <li key={m.grupo} className="flex items-center justify-between gap-3 py-2 text-sm">
                <span className="text-ink">{m.grupo}</span>
                <span className="flex items-center gap-2">
                  <span className="h-1.5 w-24 overflow-hidden rounded-full bg-line" aria-hidden="true"><span className="block h-full bg-brand" style={{ width: `${Math.min(100, (m.seriesPorSemana / META_SERIES_SEMANA.max) * 100)}%` }} /></span>
                  <b className="w-10 text-right tabular-nums text-ink">{numeroBR(m.seriesPorSemana, 1)}</b>
                  <span className={cn("w-28 text-xs", COR[m.situacao])}>{SITUACAO[m.situacao]}</span>
                </span>
              </li>
            ))}
          </ul>
        </Cartao>
      )}

      {projs.length > 0 && (
        <Cartao titulo="Projeção de 1RM" sub="Tendência linear do 1RM estimado dos últimos 60 dias, daqui a 4 semanas. Estimativa, não promessa.">
          <table className="w-full text-sm">
            <thead><tr className="text-left text-[11px] uppercase tracking-wider text-ink-muted"><th className="py-1">Exercício</th><th className="text-right">Hoje</th><th className="text-right">Em 4 sem.</th><th className="text-right">Por sem.</th></tr></thead>
            <tbody className="[&_td]:border-t [&_td]:border-line/60 [&_td]:py-2">
              {projs.map(({ x, p }) => (
                <tr key={x.id}>
                  <td className="text-ink">{x.nome}</td>
                  {p ? (<><td className="text-right tabular-nums">{numeroBR(p.atual, 0)}</td><td className="text-right tabular-nums">{numeroBR(p.futuro, 0)}</td><td className="text-right tabular-nums">{p.porSemana >= 0 ? "+" : ""}{numeroBR(p.porSemana, 1)}</td></>) : (<td colSpan={3} className="text-right text-xs text-ink-faint">poucos dados</td>)}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-xs text-ink-faint">Valores em kg. Pede 4 ou mais sessões em pelo menos 14 dias.</p>
        </Cartao>
      )}

      {(g || ex) && (
        <Cartao className="lg:col-span-2" titulo="Simulador" sub="E se eu mudasse o volume ou a carga? Mostra o efeito no ritmo atual.">
          <div className="grid gap-6 md:grid-cols-2">
            {g && simV && (
              <div>
                <h3 className="text-sm font-bold text-ink">Séries extras por semana</h3>
                <div className="my-2 flex flex-wrap gap-2" role="group" aria-label="Grupo muscular">
                  {comMeta.map((m) => <button key={m.grupo} type="button" aria-pressed={m.grupo === g.grupo} onClick={() => setGrupo(m.grupo)} className={cn("min-h-[44px] rounded-full border px-3 text-xs font-medium", m.grupo === g.grupo ? "border-brand bg-brand-soft text-ink" : "border-line text-ink-muted")}>{m.grupo}</button>)}
                </div>
                <Passo rotulo="Séries extras" valor={extra} un="/sem" onMenos={() => setExtra((v) => Math.max(0, v - 1))} onMais={() => setExtra((v) => Math.min(10, v + 1))} />
                <p className="mt-2 text-sm text-ink-muted">{g.grupo}: de <b className="text-ink">{numeroBR(g.seriesPorSemana, 1)}</b> para <b className={COR[simV.situacao]}>{numeroBR(simV.depois, 1)}</b> séries por semana, {SITUACAO[simV.situacao]}.</p>
              </div>
            )}
            {ex && (
              <div>
                <h3 className="text-sm font-bold text-ink">Ganho de carga</h3>
                <label className="my-2 block text-xs text-ink-muted">Exercício
                  <select className="mt-1 block min-h-[44px] w-full rounded-lg border border-line bg-base-800 px-3 text-sm text-ink" value={ex.id} onChange={(e) => setExId(e.target.value)}>
                    {e1rm.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}
                  </select>
                </label>
                <Passo rotulo="Ganho por semana" valor={kg} un="kg" onMenos={() => setKg((v) => Math.max(0, Math.round((v - 1.25) * 100) / 100))} onMais={() => setKg((v) => Math.min(5, Math.round((v + 1.25) * 100) / 100))} />
                <Passo rotulo="Horizonte" valor={sem} un="sem." onMenos={() => setSem((v) => Math.max(2, v - 2))} onMais={() => setSem((v) => Math.min(16, v + 2))} />
                {exProj ? (
                  <p className="mt-2 text-sm text-ink-muted">1RM de <b className="text-ink">{numeroBR(exProj.atual, 0)} kg</b> hoje para <b className="text-ink">{numeroBR(simularCarga(exProj.atual, kg, sem), 0)} kg</b> em {sem} semanas, contra {numeroBR(simularCarga(exProj.atual, exProj.porSemana, sem), 0)} kg se a tendência atual continuar ({exProj.porSemana >= 0 ? "+" : ""}{numeroBR(exProj.porSemana, 1)} kg por semana).</p>
                ) : <p className="mt-2 text-sm text-ink-faint">Poucos dados deste exercício para simular.</p>}
              </div>
            )}
          </div>
          <p className="mt-3 text-xs text-ink-faint">Simulação linear: ignora deload, platôs e recuperação.</p>
        </Cartao>
      )}
    </div>
  );
}
