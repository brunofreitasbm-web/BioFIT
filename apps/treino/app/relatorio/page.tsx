"use client";

import { useEffect, useState } from "react";
import { calcularVolumePorGrupo, evolucaoRecente, resumoBike, resumoForca, semanasNoPeriodo, totalSeriesNoPeriodo, type EvolucaoRecente, type ResumoBike, type ResumoForca, type VolumeGrupo } from "@/lib/relatorio";
import { getDataInicio, getHistorico, getTodosBikeIndoor, getTodasSessoes } from "@/lib/storage";
import type { StatusPrograma } from "@/lib/program";
import { toISODate } from "@/lib/datas";
import { mapaMesoDe } from "@/lib/mapaMeso";
import { MapaMeso } from "@/components/MapaMeso";
import { cn } from "@/lib/cn";
import { RelatorioTabs } from "@/components/RelatorioTabs";
import { SeletorPeriodo, type Periodo } from "@/components/SeletorPeriodo";
import { formatarDataBR, formatarDuracaoMs, formatarHora } from "@/lib/format";
import { BackupCard } from "@/components/BackupCard";
import { MapaMuscular } from "@/components/MapaMuscular";
import { SeriesPorMusculo } from "@/components/SeriesPorMusculo";
import { EvolucaoRM } from "@/components/EvolucaoRM";
import { BarChart3, Dumbbell, Bike, Check, History, Timer, TrendingUp } from "lucide-react";
import { EstadoVazio } from "@/components/EstadoVazio";
import { ICON, STROKE } from "@/lib/icones";
import { useDadosAtualizados } from "@/hooks/useDadosAtualizados";
import { Card } from "@/components/ui/Card";
import { Kpi } from "@/components/ui/Kpi";

export default function RelatorioPage() {
  const [periodo, setPeriodo] = useState<Periodo>(7);
  const [volumes, setVolumes] = useState<VolumeGrupo[] | null>(null);
  const [semanas, setSemanas] = useState(1);
  const [evolucao, setEvolucao] = useState<EvolucaoRecente[]>([]);
  const [historicoCompleto, setHistoricoCompleto] = useState(false);
  const versaoDados = useDadosAtualizados();

  const [mapaMeso, setMapaMeso] = useState<ReturnType<typeof mapaMesoDe> | null>(null);

  const [bike, setBike] = useState<ResumoBike>({ minutos: 0, sessoes: 0 });
  const [forca, setForca] = useState<ResumoForca>({ sessoes: [], concluidas: 0, minutos: 0 });
  const sessoesForca = forca.sessoes;

  useEffect(() => {
    const agora = new Date();
    const historico = getHistorico();
    setVolumes(calcularVolumePorGrupo(periodo, agora, historico.log));
    setSemanas(semanasNoPeriodo(periodo, agora, historico.log));
    setEvolucao(evolucaoRecente(6, historico.log));

    const inicio = getDataInicio();
    setMapaMeso(inicio ? mapaMesoDe(historico, inicio, toISODate(agora)) : null);

    setBike(resumoBike(periodo, agora, getTodosBikeIndoor()));
    setForca(resumoForca(periodo, agora, getTodasSessoes()));
  }, [periodo, versaoDados]);

  return (
    <div className="p-4 space-y-6">
      <header className="mb-2 space-y-2">
        <h1 className="text-3xl font-extrabold uppercase leading-none text-ink">Relatório</h1>
        <RelatorioTabs />
      </header>

      {mapaMeso && <MapaMeso status={mapaMeso.status} sessoes={mapaMeso.sessoes} daVez={mapaMeso.daVez} />}

      <SeletorPeriodo valor={periodo} onChange={setPeriodo} />

      <div className="grid grid-cols-3 gap-2">
        <Kpi Icone={Dumbbell} valor={String(forca.concluidas)} rotulo="sessões" />
        <Kpi Icone={BarChart3} valor={volumes ? String(totalSeriesNoPeriodo(volumes)) : "–"} rotulo="séries" />
        <Kpi Icone={Timer} valor={String(forca.minutos)} rotulo="min de treino" />
      </div>
      {bike.sessoes > 0 && (
        <p className="flex items-center gap-2 text-xs text-ink-muted">
          <Bike aria-hidden="true" size={ICON.sm} className="text-accent" />
          Bike indoor: {bike.sessoes} sessão(ões) · {bike.minutos} min
        </p>
      )}

      {volumes && (
        <Card as="section" className="space-y-3">
          <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
            <BarChart3 aria-hidden="true" size={ICON.md} className="text-ink-muted" /> Volume por Grupo Muscular
          </h2>
          {volumes.filter((v) => v.seriesFeitas > 0).length === 0 ? (
            <EstadoVazio Icone={BarChart3} texto="Nenhuma série registrada no período selecionado." />
          ) : (
            <>
              <SeriesPorMusculo volumes={volumes} semanas={semanas} />
              <MapaMuscular volumes={volumes} />
            </>
          )}
          <p className="text-center text-xs text-ink-faint">
            Inclui séries indiretas (meia série para o músculo auxiliar, ex.: supino → tríceps).
          </p>
        </Card>
      )}

      {evolucao.length > 0 && (
        <Card as="section">
          <h2 className="mb-1 flex items-center gap-2 text-base font-semibold text-ink">
            <TrendingUp aria-hidden="true" size={ICON.md} className="text-ink-muted" /> 1RM estimado
          </h2>
          <p className="mb-1 text-xs text-ink-muted">Última sessão contra a anterior, em kg.</p>
          <EvolucaoRM itens={evolucao} />
        </Card>
      )}

      <Card as="section" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
            <History aria-hidden="true" size={ICON.md} className="text-ink-muted" /> Histórico de Treinos Diários
          </h2>
          <span className="text-xs text-ink-faint">{sessoesForca.length} registro(s)</span>
        </div>

        {sessoesForca.length === 0 ? (
          <EstadoVazio Icone={Dumbbell} texto="Nenhum treino iniciado ou concluído no período selecionado." />
        ) : (
          <div className="space-y-2.5">
            {(historicoCompleto ? sessoesForca : sessoesForca.slice(0, 5)).map((sessao, index) => {
              const estaConcluido = Boolean(sessao.fimISO);
              const inicioHora = formatarHora(sessao.inicioISO);
              const fimHora = sessao.fimISO ? formatarHora(sessao.fimISO) : null;
              const duracaoMs = sessao.fimISO
                ? new Date(sessao.fimISO).getTime() - new Date(sessao.inicioISO).getTime()
                : 0;

              return (
                <div
                  key={`${sessao.data}-${sessao.sessaoTipo}-${index}`}
                  className="flex items-center justify-between rounded-lg border border-line/60 bg-base-900 px-3.5 py-3"
                >
                  <div className="flex items-center gap-3">
                    <span className={cn("text-xs font-bold px-2 py-0.5 rounded-md", estaConcluido ? "bg-accent-soft text-accent" : "bg-brand-soft text-brand")}>
                      {sessao.sessaoTipo}
                    </span>
                    <div>
                      <p className="text-xs font-semibold text-ink">{formatarDataBR(sessao.data)}</p>
                      <p className="text-xs text-ink-muted">
                        Início: {inicioHora} {fimHora ? `· Fim: ${fimHora}` : "· Em andamento"}
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    {estaConcluido ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2.5 py-1 text-xs font-medium text-accent">
                        <Check aria-hidden="true" size={ICON.xs} strokeWidth={STROKE.forte} /> {formatarDuracaoMs(duracaoMs)}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2.5 py-1 text-xs font-medium text-brand">
                        <Timer aria-hidden="true" size={ICON.xs} strokeWidth={STROKE.forte} /> Em andamento
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {sessoesForca.length > 5 && (
          <button
            type="button"
            onClick={() => setHistoricoCompleto((v) => !v)}
            aria-expanded={historicoCompleto}
            className="toque min-h-11 w-full text-center text-xs font-semibold text-brand"
          >
            {historicoCompleto ? "Mostrar menos" : `Ver todos (${sessoesForca.length})`}
          </button>
        )}
      </Card>

      <BackupCard />
    </div>
  );
}
