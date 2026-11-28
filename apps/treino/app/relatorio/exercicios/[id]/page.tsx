"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, Dumbbell, Trophy } from "lucide-react";
import { EstadoVazio } from "@/components/EstadoVazio";
import { getLog } from "@/lib/storage";
import { ICON } from "@/lib/icones";
import { getExercicio } from "@/lib/exercicios";
import { historicoExercicio, recordesPessoais, type PontoHistorico, type RecordesPessoais } from "@/lib/relatorio";
import { GrupoBadge } from "@/components/GrupoBadge";
import { Card } from "@/components/ui/Card";
import { useDadosAtualizados } from "@/hooks/useDadosAtualizados";
import { GraficoLinha } from "@/components/GraficoLinha";
import { formatarDataCurta, formatarKg } from "@/lib/format";

// Datas em que o 1RM estimado superou todos os anteriores (a primeira sessão não conta).
function datasDePR(hist: PontoHistorico[]): Set<string> {
  const prs = new Set<string>();
  let melhor = -Infinity;
  hist.forEach((p, i) => {
    if (p.melhor1RM > melhor + 1e-9) {
      if (i > 0) prs.add(p.data);
      melhor = p.melhor1RM;
    }
  });
  return prs;
}

function GraficoEvolucao({ hist, prs }: { hist: PontoHistorico[]; prs: Set<string> }) {
  const x = (i: number) => (hist.length === 1 ? 0.5 : i / (hist.length - 1));
  return (
    <GraficoLinha
      series={[
        {
          classeLinha: "stroke-ink-faint",
          larguraLinha: 1.5,
          tracejada: true,
          pontos: hist.map((p, i) => ({ chave: p.data, x: x(i), y: p.cargaMaxKg })),
        },
        {
          classeLinha: "stroke-brand",
          marcadores: true,
          pontos: hist.map((p, i) => ({ chave: p.data, x: x(i), y: p.melhor1RM, destaque: prs.has(p.data) })),
        },
      ]}
      escala={{ spanMinimo: 1, margemPct: 0.1, pisoZero: true, formatarTick: (n) => String(Math.round(n)) }}
      padLeft={36}
      rotuloInicio={formatarDataCurta(hist[0].data)}
      rotuloFim={formatarDataCurta(hist[hist.length - 1].data)}
      ariaLabel="Gráfico de evolução do 1RM estimado e da carga máxima"
      legenda={
        <figcaption className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-4 bg-brand" aria-hidden="true" /> 1RM estimado
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block w-4 border-t-2 border-dashed border-ink-faint" aria-hidden="true" /> Carga máxima
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-accent" aria-hidden="true" /> Recorde
          </span>
        </figcaption>
      }
    />
  );
}

export default function ExercicioEvolucaoPage() {
  const params = useParams<{ id: string }>();
  const id = decodeURIComponent(params.id);
  const exercicio = getExercicio(id);
  const [hist, setHist] = useState<PontoHistorico[] | null>(null);
  const [recordes, setRecordes] = useState<RecordesPessoais | null>(null);
  const versaoDados = useDadosAtualizados();

  useEffect(() => {
    setHist(historicoExercicio(id, getLog()));
    setRecordes(recordesPessoais(id, undefined, getLog()));
  }, [id, versaoDados]);

  const prs = hist ? datasDePR(hist) : new Set<string>();

  return (
    <div className="p-4 space-y-5">
      <Link href="/relatorio/exercicios" className="inline-flex min-h-11 items-center gap-1 text-xs font-medium text-ink-muted hover:text-ink">
        <ArrowLeft aria-hidden="true" size={ICON.sm} /> Exercícios
      </Link>

      <header className="space-y-1.5">
        <h1 className="text-xl font-semibold text-ink">{exercicio?.nome ?? "Exercício não encontrado"}</h1>
        {exercicio && <GrupoBadge grupo={exercicio.grupoMuscular} />}
      </header>

      {hist && hist.length === 0 && (
        <EstadoVazio Icone={Dumbbell} texto="Sem séries com carga e reps para este exercício." />
      )}

      {hist && hist.length > 0 && recordes && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <Card compacto>
              <p className="text-xs text-ink-muted">Melhor 1RM estimado</p>
              <p className="text-lg font-bold text-ink">{formatarKg(recordes.melhor1RM!.kg)} kg</p>
              <p className="text-xs text-ink-faint">
                {formatarKg(recordes.melhor1RM!.cargaKg)} kg × {recordes.melhor1RM!.reps} · {formatarDataCurta(recordes.melhor1RM!.data)}
              </p>
            </Card>
            <Card compacto>
              <p className="text-xs text-ink-muted">Maior carga</p>
              <p className="text-lg font-bold text-ink">{formatarKg(recordes.cargaMax!.kg)} kg</p>
              <p className="text-xs text-ink-faint">{formatarDataCurta(recordes.cargaMax!.data)}</p>
            </Card>
          </div>

          <Card as="section">
            <GraficoEvolucao hist={hist} prs={prs} />
          </Card>

          <Card as="section">
            <h2 className="mb-2 text-base font-semibold text-ink">Sessões</h2>
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-ink-faint">
                  <th className="py-1 font-medium">Data</th>
                  <th className="py-1 font-medium">Melhor série</th>
                  <th className="py-1 text-right font-medium">1RM est.</th>
                  <th className="py-1 text-right font-medium">Volume</th>
                </tr>
              </thead>
              <tbody>
                {[...hist].reverse().map((p) => (
                  <tr key={p.data} className="border-t border-line/60 text-ink">
                    <td className="py-1.5">{formatarDataCurta(p.data)}</td>
                    <td className="py-1.5">
                      {formatarKg(p.melhorSerie.cargaKg)} × {p.melhorSerie.reps}
                    </td>
                    <td className="py-1.5 text-right">
                      <span className="inline-flex items-center gap-1">
                        {prs.has(p.data) && <Trophy aria-label="Recorde" size={ICON.xs} className="text-accent" />}
                        {formatarKg(p.melhor1RM)}
                      </span>
                    </td>
                    <td className="py-1.5 text-right text-ink-muted">{Math.round(p.volumeKg)} kg</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </>
      )}
    </div>
  );
}
