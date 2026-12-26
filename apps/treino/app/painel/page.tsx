"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, Calendar, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { AbaCarga } from "@/components/painel/AbaCarga";
import { AbaCorpo } from "@/components/painel/AbaCorpo";
import { AbaCruzamentos } from "@/components/painel/AbaCruzamentos";
import { AbaMesos } from "@/components/painel/AbaMesos";
import { AbaHoje } from "@/components/painel/AbaHoje";
import { AbaRecuperacao } from "@/components/painel/AbaRecuperacao";
import { AbaRoadmap } from "@/components/painel/AbaRoadmap";
import { RoadmapPrevisoes } from "@/components/painel/RoadmapPrevisoes";
import type { ExercicioE1rm, MetaGrupo } from "@/lib/painel/previsoes";
import { AbaMontar } from "@/components/painel/AbaMontar";
import { useTabsDeslizantes } from "@/components/ui/Motion";
import { gruposAbaixo } from "@/lib/montarTreino";
import { cn } from "@/lib/cn";
import { somaDias } from "@/lib/datas";
import { formatarDataBR } from "@/lib/format";
import { cruzarIntervalos, type MedicaoCorpo } from "@/lib/painel/intervalos";
import { montarDadosPainel } from "@/lib/painel/dados";
import type { DadosMesos } from "@/lib/painel/mesos";
import type { DiaForca, PainelGarmin } from "@/lib/painel/tipos";

type Aba = "Hoje" | "Recuperação" | "Carga" | "Ciclos" | "Correlações" | "Corpo" | "Roadmap" | "Montar treino";

const ABAS_ANALISE: { id: Exclude<Aba, "Montar treino">; rotulo: string; dica: string }[] = [
  { id: "Hoje", rotulo: "Hoje", dica: "Prontidão, métricas da manhã e curva do dia" },
  { id: "Recuperação", rotulo: "Recuperação", dica: "Tendências de sono, VFC, FC de repouso e estresse" },
  { id: "Carga", rotulo: "Carga", dica: "Volume de treino, carga aguda/crônica e ACWR" },
  { id: "Ciclos", rotulo: "Ciclos", dica: "Mesociclos e fases planejadas × realizadas do programa" },
  { id: "Correlações", rotulo: "Correlações", dica: "Cruzamentos entre sono, carga de treino e recuperação" },
  { id: "Corpo", rotulo: "Corpo", dica: "Composição corporal e medidas" },
  { id: "Roadmap", rotulo: "Roadmap", dica: "Metas por grupo, previsões de 1RM e próximos ciclos" },
];

const PERIODOS = [
  { rotulo: "30 dias", dias: 30 },
  { rotulo: "60 dias", dias: 60 },
  { rotulo: "90 dias", dias: 90 },
  { rotulo: "Tudo", dias: 400 },
];

interface Carregado {
  garmin: PainelGarmin;
  forca: DiaForca[];
  corpo: MedicaoCorpo[];
  mesos: DadosMesos | null;
  metas: MetaGrupo[];
  e1rm: ExercicioE1rm[];
  avisos: string[];
}
type Estado = { tipo: "carregando" } | { tipo: "vazio"; msg: string } | { tipo: "erro" } | { tipo: "ok"; dados: Carregado };

export default function Painel() {
  const [estado, setEstado] = useState<Estado>({ tipo: "carregando" });
  const [aba, setAba] = useState<Aba>("Hoje");
  const [periodo, setPeriodo] = useState(90);
  const [dataSelecionada, setDataSelecionada] = useState<string | null>(null);
  const { barRef: abasBarRef, pillRef: abasPillRef } = useTabsDeslizantes(aba === "Montar treino" ? null : aba);
  const { barRef: periodoBarRef, pillRef: periodoPillRef } = useTabsDeslizantes(aba === "Recuperação" ? String(periodo) : null);

  const buscarDados = useCallback(async (signal?: AbortSignal, silencioso = false) => {
    try {
      const r = await fetch("/api/painel/dados", { signal, cache: "no-store" });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const j = await r.json();
      if (j?.disponivel) {
        setEstado({
          tipo: "ok",
          dados: {
            garmin: j.garmin,
            forca: j.forca ?? [],
            corpo: j.corpo ?? [],
            mesos: j.mesos ?? null,
            metas: j.metas ?? [],
            e1rm: j.e1rm ?? [],
            avisos: j.avisos ?? [],
          },
        });
      } else if (!silencioso) {
        setEstado({ tipo: "vazio", msg: j?.motivo ?? "Sem dados." });
      }
    } catch (e) {
      if ((e as Error)?.name !== "AbortError") {
        if (!silencioso) setEstado({ tipo: "erro" });
        else throw e;
      }
    }
  }, []);

  useEffect(() => {
    const controle = new AbortController();
    void buscarDados(controle.signal, false);
    return () => controle.abort();
  }, [buscarDados]);

  const carregado = estado.tipo === "ok" ? estado.dados : null;
  const abaixoDaMeta = useMemo(() => gruposAbaixo(carregado?.mesos?.mesos.find((m) => m.atual)?.grupos ?? []), [carregado]);
  const dados = useMemo(() => (carregado ? montarDadosPainel(carregado.garmin, carregado.forca) : null), [carregado]);
  const intervalos = useMemo(() => (carregado && dados ? cruzarIntervalos(carregado.corpo, carregado.forca, dados.painel.dias) : []), [carregado, dados]);

  const datasDisponiveis = useMemo(() => (dados ? dados.painel.dias.map((d) => d.data) : []), [dados]);
  const idxData = useMemo(() => {
    if (datasDisponiveis.length === 0) return -1;
    if (!dataSelecionada) return datasDisponiveis.length - 1;
    const i = datasDisponiveis.indexOf(dataSelecionada);
    return i >= 0 ? i : datasDisponiveis.length - 1;
  }, [datasDisponiveis, dataSelecionada]);

  const dataAtual = idxData >= 0 ? datasDisponiveis[idxData] : null;
  const temAnterior = idxData > 0;
  const temProxima = idxData >= 0 && idxData < datasDisponiveis.length - 1;

  const irDiaAnterior = useCallback(() => {
    if (idxData > 0) setDataSelecionada(datasDisponiveis[idxData - 1]);
  }, [idxData, datasDisponiveis]);

  const irProximoDia = useCallback(() => {
    if (idxData >= 0 && idxData < datasDisponiveis.length - 1) setDataSelecionada(datasDisponiveis[idxData + 1]);
  }, [idxData, datasDisponiveis]);

  useEffect(() => {
    if (aba !== "Hoje" || datasDisponiveis.length < 2) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const alvo = e.target as HTMLElement | null;
      const tag = alvo?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || alvo?.isContentEditable) return;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        irDiaAnterior();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        irProximoDia();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [aba, datasDisponiveis.length, irDiaAnterior, irProximoDia]);

  // O período só afeta séries longas; prontidão e carga sempre usam o histórico todo.
  const diasVisiveis = useMemo(() => {
    if (!dados) return [];
    const corte = somaDias(dados.hoje, -(periodo - 1));
    return dados.painel.dias.filter((d) => d.data >= corte);
  }, [dados, periodo]);

  return (
    // Tela própria: cobre a moldura do app de treino (largura de celular). Não altera o app.
    <div className="fixed inset-0 z-painel overflow-y-auto bg-base-900 text-ink">
      <div className="mx-auto max-w-7xl px-4 py-6 md:px-8">
        <header className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <Link
              href="/"
              className="mb-1.5 inline-flex items-center gap-1 text-xs font-medium text-ink-muted transition-colors hover:text-ink"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Voltar ao treino
            </Link>
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink">Painel geral</h1>
            <p className="mt-0.5 text-sm leading-snug text-ink-muted">
              Treino, recuperação e corpo no mesmo lugar.
              {dados &&
                ` Garmin de ${formatarDataBR(dados.painel.dias[0].data)} a ${formatarDataBR(dados.hoje)} (${dados.painel.dias.length} dias).`}
            </p>
          </div>

          {aba === "Hoje" && dados && dataAtual && (
            <div
              className="flex items-center gap-1 rounded-full border border-line bg-base-800 p-1 text-xs font-medium"
              role="group"
              aria-label="Selecionar data de referência"
            >
              <button
                type="button"
                onClick={irDiaAnterior}
                disabled={!temAnterior}
                aria-label="Dia anterior (seta esquerda)"
                title="Dia anterior (←)"
                className="t-press t-press--icon flex h-7 w-7 items-center justify-center rounded-full text-ink-muted hover:bg-base-700 hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <label className="relative inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold text-ink hover:bg-base-700">
                <Calendar className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                <span className="sr-only">Data de referência</span>
                <select
                  value={dataAtual}
                  onChange={(e) => setDataSelecionada(e.target.value)}
                  aria-label="Escolher data de referência"
                  className="cursor-pointer appearance-none bg-transparent pr-1 text-xs font-semibold tabular-nums text-ink focus:shadow-none"
                >
                  {[...datasDisponiveis].reverse().map((iso) => (
                    <option key={iso} value={iso} className="bg-base-800 text-ink">
                      {formatarDataBR(iso)}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                onClick={irProximoDia}
                disabled={!temProxima}
                aria-label="Próximo dia (seta direita)"
                title="Próximo dia (→)"
                className="t-press t-press--icon flex h-7 w-7 items-center justify-center rounded-full text-ink-muted hover:bg-base-700 hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
              {temProxima && (
                <button
                  type="button"
                  onClick={() => setDataSelecionada(dados.hoje)}
                  className="ml-0.5 rounded-full bg-base-700 px-2.5 py-1 text-xs font-medium text-ink transition-colors hover:bg-base-600"
                >
                  Mais recente
                </button>
              )}
            </div>
          )}

          {aba === "Recuperação" && (
            <div
              ref={periodoBarRef}
              className="t-tabs flex gap-1 rounded-full border border-line bg-base-800 p-1 text-xs font-medium"
              role="group"
              aria-label="Período"
            >
              <span ref={periodoPillRef} className="t-tabs-pill" aria-hidden="true" />
              {PERIODOS.map((p) => (
                <button
                  key={p.dias}
                  type="button"
                  onClick={() => setPeriodo(p.dias)}
                  aria-pressed={periodo === p.dias}
                  className={cn(
                    "t-tab rounded-full px-3 py-1.5",
                    periodo === p.dias ? "font-semibold text-on-solid" : "text-ink-muted hover:text-ink",
                  )}
                >
                  {p.rotulo}
                </button>
              ))}
            </div>
          )}
        </header>

        <div className="mb-5 flex flex-wrap items-center justify-between gap-2" role="tablist" aria-label="Seções do painel">
          <div
            ref={abasBarRef}
            className="t-tabs flex min-w-0 flex-1 gap-1 overflow-x-auto rounded-full border border-line bg-base-800 p-1 text-sm font-medium"
          >
            <span ref={abasPillRef} className="t-tabs-pill" aria-hidden="true" />
            {ABAS_ANALISE.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={aba === item.id}
                title={item.dica}
                onClick={() => setAba(item.id)}
                className={cn(
                  "t-tab flex-1 whitespace-nowrap rounded-full px-3.5 py-2",
                  aba === item.id ? "font-semibold text-on-solid" : "text-ink-muted hover:text-ink",
                )}
              >
                {item.rotulo}
              </button>
            ))}
          </div>

          <button
            type="button"
            role="tab"
            aria-selected={aba === "Montar treino"}
            onClick={() => setAba("Montar treino")}
            className={cn(
              "t-press inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold",
              aba === "Montar treino"
                ? "border-brand bg-brand text-on-solid shadow-sm"
                : "border-brand/70 bg-brand-soft/40 text-brand hover:bg-brand-soft",
            )}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Montar treino
          </button>
        </div>

        {carregado?.avisos.map((a) => (
          <p key={a} className="mb-4 rounded-lg border border-brand/40 bg-brand-soft p-3 text-xs text-ink-muted">
            {a}
          </p>
        ))}

        {estado.tipo === "erro" && <p className="py-16 text-center text-danger">Não consegui carregar os dados. Tente de novo em instantes.</p>}
        {estado.tipo === "vazio" && (
          <div className="space-y-4">
            <p className="py-8 text-center text-ink-muted">{estado.msg}</p>
            {aba === "Roadmap" && <AbaRoadmap />}
          </div>
        )}

        {(estado.tipo === "carregando" || (dados && carregado)) && (
          <div className={cn("t-skel", Boolean(dados && carregado) && "is-revealed")} aria-busy={estado.tipo === "carregando"}>
            {estado.tipo === "carregando" && (
              <div className="t-skel-skeleton is-pulsing grid gap-4 md:grid-cols-3" aria-label="Carregando painel">
                <div className="t-skel-bar h-96 rounded-xl border border-line/40 bg-base-800" />
                <div className="space-y-4 md:col-span-2">
                  <div className="t-skel-bar h-28 rounded-xl border border-line/40 bg-base-800" />
                  <div className="t-skel-bar h-36 rounded-xl border border-line/40 bg-base-800" />
                  <div className="t-skel-bar h-44 rounded-xl border border-line/40 bg-base-800" />
                </div>
              </div>
            )}

            {dados && carregado && (
              <div className="t-skel-content" role="tabpanel">
                {aba === "Hoje" && (
                  <AbaHoje
                    d={dados}
                    dataSelecionada={dataAtual ?? dados.hoje}
                    onSincronizar={() => buscarDados(undefined, true)}
                  />
                )}
                {aba === "Recuperação" && <AbaRecuperacao dias={diasVisiveis} />}
                {aba === "Carga" && <AbaCarga d={dados} />}
                {aba === "Ciclos" && <AbaMesos d={carregado.mesos} />}
                {aba === "Correlações" && <AbaCruzamentos d={dados} />}
                {aba === "Corpo" && <AbaCorpo corpo={carregado.corpo} intervalos={intervalos} />}
                {aba === "Roadmap" && (
                  <>
                    <RoadmapPrevisoes mesos={carregado.mesos} metas={carregado.metas} e1rm={carregado.e1rm} hoje={dados.hoje} />
                    <AbaRoadmap />
                  </>
                )}
                {aba === "Montar treino" && <AbaMontar abaixo={abaixoDaMeta} />}
              </div>
            )}
          </div>
        )}
        {estado.tipo !== "ok" && aba === "Montar treino" && <AbaMontar abaixo={[]} />}
      </div>
    </div>
  );
}
