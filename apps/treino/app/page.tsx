"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { diasTreinadosUnicos, getDataInicio, getHistorico, getLog, getSessaoAtiva, getSessaoEscolhida, iniciarSessao, migrarParaMeso1, reabrirSessao, seriesDoExercicioNaData, setSessaoEscolhida, terminarSessao, ultimaExecucao } from "@/lib/storage";
import { pararDescanso } from "@/lib/timerDescanso";
import { recordesPessoais } from "@/lib/relatorio";
import { getStatusAderencia, getStatusPrograma, sessaoSugerida as calcularSessaoSugerida } from "@/lib/program";
import { somaDias, toISODate } from "@/lib/datas";
import { REDUCAO_DELOAD_PCT } from "@/lib/progressao";
import { sessaoEfetiva as calcularSessaoEfetiva } from "@/lib/sessaoDoDia";
import { getSessaoCompleta, SESSAO_LABEL, SESSAO_NOME } from "@/lib/exercicios";
import { calcularStreak, gerarInsightHoje, gerarInsightProximo } from "@/lib/motivacao";
import { ExercicioCard } from "@/components/ExercicioCard";
import { GuiaModal } from "@/components/GuiaModal";
import { SeletorSessao } from "@/components/SeletorSessao";
import { TreinoTimer, type OperacoesTreino } from "@/components/TreinoTimer";
import { BikeIndoorCard } from "@/components/BikeIndoorCard";
import { ResumoPrograma } from "@/components/ResumoPrograma";
import { ReguaMeso } from "@/components/ReguaMeso";
import type { EscolhaDoDia, ExercicioEfetivo, SessaoTreino } from "@/lib/tipos";
import { AlertTriangle, CalendarClock, Coffee, CheckCircle2, LayoutGrid } from "lucide-react";
import { ICON } from "@/lib/icones";
import { cn } from "@/lib/cn";
import { useDadosAtualizados } from "@/hooks/useDadosAtualizados";
import { PREF_UI, usePrefLocal } from "@/hooks/usePrefLocal";
import dynamic from "next/dynamic";
import { DetalhesDoDia } from "@/components/DetalhesDoDia";
import { GarminCard } from "@/components/GarminCard";
import { buscarGarminHoje, type GarminBiometria } from "@/lib/garminHoje";
import { ProntidaoBanner } from "@/components/ProntidaoBanner";
import { ResumoHoje } from "@/components/hoje/ResumoHoje";
import { avaliarProntidao, diasDaJanela, type AvaliacaoVfc } from "@/lib/prontidao";
import { contextoIntegradoLocal } from "@/lib/ai/contextoLocal";
import { biometriaParaContexto, contextoBaseDe } from "@/lib/ai/contextoBase";
import type { ContextoTreinoIA, GarminJanela } from "@/lib/ai/prompts";


// O Coach só é baixado na primeira vez que abre; depois fica montado para manter a conversa.
const AiCoachModal = dynamic(() => import("@/components/ai/AiCoachModal").then((m) => m.AiCoachModal), { ssr: false });

const DIAS_SEMANA_LABEL = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
const MESES_LABEL = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

const OPERACOES_TREINO: OperacoesTreino<SessaoTreino> = { getSessaoAtiva, iniciarSessao, reabrirSessao, terminarSessao, pararDescanso, nomeSessao: SESSAO_NOME };

export default function HojePage() {
  const [pronto, setPronto] = useState(false);
  const [dataInicio, setDataInicioState] = useState<string>("");
  const [hoje] = useState(() => new Date());
  const [escolha, setEscolha] = useState<EscolhaDoDia | null>(null);
  const [exercicioAbertoId, setExercicioAbertoId] = useState<string | null>(null);
  const [progressoPorExercicio, setProgressoPorExercicio] = useState<Record<string, { feitas: number; total: number }>>({});
  const [coachAberto, setCoachAberto] = useState(false);
  const [coachJaAberto, setCoachJaAberto] = useState(false);
  const [coachExercicio, setCoachExercicio] = useState<ExercicioEfetivo | null>(null);
  const [garminBiometria, setGarminBiometria] = useState<GarminBiometria | null>(null);
  const [garminCarregando, setGarminCarregando] = useState(false);
  const [garminJanela, setGarminJanela] = useState<GarminJanela | null>(null);
  const [garminVfc, setGarminVfc] = useState<AvaliacaoVfc | null>(null);
  // null = ainda não escolhido: abre no resumo, ou direto no treino se ele já começou hoje.
  const [modo, setModo] = useState<"resumo" | "treino" | null>(null);

  const hojeISO = toISODate(hoje);
  // Preferência só deste aparelho (não entra no backup): "ignorar o ajuste de recuperação hoje".
  const [ignorarProntidao, definirIgnorarProntidao] = usePrefLocal(PREF_UI.prontidaoIgnorada(hojeISO));
  const alternarProntidao = () => definirIgnorarProntidao(!ignorarProntidao);
  // Sobe quando o sync traz algo gravado fora deste aparelho (ex.: pelo MCP): remonta os
  // cards que leem o storage no mount.
  const versaoDados = useDadosAtualizados();

  useEffect(() => {
    migrarParaMeso1(hojeISO);
    setPronto(true);
    setGarminCarregando(true);
    void buscarGarminHoje().then((garmin) => {
      if (garmin) {
        setGarminBiometria(garmin.biometria);
        setGarminJanela(garmin.janela);
        setGarminVfc(garmin.vfc);
      }
      setGarminCarregando(false);
    });
  }, [hojeISO]);

  useEffect(() => {
    setDataInicioState(getDataInicio() ?? hojeISO);
    setEscolha(getSessaoEscolhida(hojeISO));
  }, [hojeISO, versaoDados]);

  const historico = pronto ? getHistorico() : null;
  const sessaoSugerida = historico ? calcularSessaoSugerida(dataInicio, hojeISO, historico) : "A";
  const sessaoEfetiva = historico ? calcularSessaoEfetiva(dataInicio, hojeISO, escolha, historico) : null;
  const status = historico ? getStatusPrograma(dataInicio, hojeISO, sessaoEfetiva, historico) : null;
  const aderencia = historico ? getStatusAderencia(dataInicio, hojeISO, historico) : null;
  const mesoAtual = status?.meso;
  const diasGarmin = useMemo(() => diasDaJanela(garminJanela?.diario ?? []), [garminJanela]);
  const prontidao = useMemo(
    () => (garminBiometria ? avaliarProntidao(diasGarmin, hojeISO, Boolean(status?.isDeload), garminVfc) : null),
    [garminBiometria, diasGarmin, hojeISO, status?.isDeload, garminVfc],
  );
  const ajusteRecuperacao = prontidao?.ajuste && !ignorarProntidao ? prontidao.ajuste : null;
  const exercicios = useMemo(
    () => (sessaoEfetiva && mesoAtual !== undefined ? getSessaoCompleta(sessaoEfetiva, mesoAtual) : []),
    [sessaoEfetiva, mesoAtual],
  );

  const aderenciaVisivel = aderencia && hojeISO <= somaDias(aderencia.fim, 7) ? aderencia : null;
  const alertaAderencia = aderenciaVisivel?.decisao === "CAIR_UPPER_LOWER";
  const insightHoje = status ? gerarInsightHoje(status, hojeISO, sessaoEfetiva, diasTreinadosUnicos()) : null;
  const insightProximo = status ? gerarInsightProximo(sessaoEfetiva, sessaoSugerida, status.meso) : null;

  // Fluxo guiado: mantém só um exercício da sessão principal aberto por vez. Ao completar
  // todas as séries do exercício aberto, avança sozinho para o próximo pendente da lista.
  useEffect(() => {
    if (exercicios.length === 0) {
      setExercicioAbertoId(null);
      return;
    }
    setExercicioAbertoId((atual) => {
      if (atual) {
        const aindaNaLista = exercicios.some((e) => e.id === atual);
        const p = progressoPorExercicio[atual];
        if (aindaNaLista && (!p || p.feitas < p.total)) return atual;
      }
      const proximo = exercicios.find((e) => {
        const p = progressoPorExercicio[e.id];
        return !p || p.feitas < p.total;
      });
      return proximo ? proximo.id : null;
    });
  }, [exercicios, progressoPorExercicio]);

  const handleToggleExercicio = useCallback((id: string) => {
    setExercicioAbertoId((atual) => (atual === id ? null : id));
  }, []);

  function escolher(valor: EscolhaDoDia) {
    setSessaoEscolhida(hojeISO, valor);
    setEscolha(valor);
  }

  const handleProgresso = useCallback((exercicioId: string, feitas: number, total: number) => {
    setProgressoPorExercicio((prev) => {
      const atual = prev[exercicioId];
      if (atual && atual.feitas === feitas && atual.total === total) return prev;
      return { ...prev, [exercicioId]: { feitas, total } };
    });
  }, []);

  const handleAbrirCoach = useCallback((ex?: ExercicioEfetivo) => {
    setCoachExercicio(ex ?? (exercicioAbertoId ? exercicios.find((e) => e.id === exercicioAbertoId) ?? null : null));
    setCoachJaAberto(true);
    setCoachAberto(true);
  }, [exercicioAbertoId, exercicios]);

  const contextoCoach: ContextoTreinoIA | null = status ? {
    ...contextoBaseDe(sessaoEfetiva, status),
    exercicioAtual: coachExercicio ? {
      id: coachExercicio.id,
      nome: coachExercicio.nome,
      grupoMuscular: coachExercicio.grupoMuscular,
      seriesPrescritas: coachExercicio.series,
      repsPrescritas: coachExercicio.reps,
      descanso: coachExercicio.descanso,
      partida: coachExercicio.partida,
      composto: coachExercicio.composto,
      notas: coachExercicio.notas,
    } : null,
    seriesHoje: coachExercicio ? seriesDoExercicioNaData(coachExercicio.id, hojeISO) : undefined,
    historicoUltimaSessao: coachExercicio ? ultimaExecucao(coachExercicio.id, hojeISO) : undefined,
    recorde1RM: coachExercicio ? recordesPessoais(coachExercicio.id, hojeISO, getLog()).melhor1RM?.kg ?? null : null,
    biometriaGarmin: garminBiometria ? biometriaParaContexto(garminBiometria) : null,
    streakDias: calcularStreak(hojeISO, diasTreinadosUnicos()),
    ...(coachAberto ? contextoIntegradoLocal(garminJanela) : {}),
  } : null;

  if (!pronto) {
    return (
      <div className="p-4" aria-busy="true" aria-live="polite">
        <span className="sr-only">Carregando dados do treino do dia...</span>
        <div className="mb-4 animate-pulse space-y-2">
          <div className="h-3 w-20 rounded bg-base-600" />
          <div className="h-6 w-48 rounded bg-base-600" />
        </div>
        <div className="animate-pulse space-y-2">
          <div className="h-24 rounded-xl bg-base-600" />
          <div className="h-16 rounded-xl bg-base-600" />
          <div className="h-16 rounded-xl bg-base-600" />
        </div>
      </div>
    );
  }

  const progressoSessao = exercicios.reduce(
    (acc, ex) => {
      const p = progressoPorExercicio[ex.id];
      const total = p?.total ?? ex.series;
      const feitas = p ? Math.min(p.feitas, total) : 0;
      return { feitas: acc.feitas + feitas, total: acc.total + total };
    },
    { feitas: 0, total: 0 },
  );
  const progressoSessaoPct = progressoSessao.total > 0 ? Math.min(100, (progressoSessao.feitas / progressoSessao.total) * 100) : 0;
  const treinoConcluido = progressoSessao.total > 0 && progressoSessao.feitas >= progressoSessao.total;
  const numSeries = exercicios.reduce((acc, ex) => acc + ex.series, 0);
  const jaTreinouHoje = diasTreinadosUnicos().includes(hojeISO) || Boolean(sessaoEfetiva && getSessaoAtiva(hojeISO, sessaoEfetiva));
  // Dia de descanso não tem lista de exercícios: só o resumo.
  const modoEfetivo = !sessaoEfetiva ? "resumo" : (modo ?? (jaTreinouHoje ? "treino" : "resumo"));
  const noResumo = modoEfetivo === "resumo";

  function comecarTreino() {
    if (sessaoEfetiva && !getSessaoAtiva(hojeISO, sessaoEfetiva)) iniciarSessao(hojeISO, sessaoEfetiva);
    setModo("treino");
  }

  return (
    <div className="p-4">
      <header className="mb-4 flex items-end justify-between">
        <div className="flex items-end gap-3.5">
          {sessaoEfetiva && !noResumo && (
            <span aria-hidden="true" className="font-display text-[104px] font-bold leading-[0.8] tracking-tighter text-brand">
              {sessaoEfetiva}
            </span>
          )}
          <div className="pb-1">
            <p className="font-mono text-[13px] text-ink-muted">
              {DIAS_SEMANA_LABEL[hoje.getDay()]} · {hoje.getDate()} {MESES_LABEL[hoje.getMonth()]}
            </p>
            <h1 className="text-[26px] font-semibold leading-none text-ink">
              {noResumo ? (
                "Hoje"
              ) : sessaoEfetiva ? (
                <>
                  <span className="sr-only">Treino {sessaoEfetiva} · </span>
                  {SESSAO_NOME[sessaoEfetiva]}
                </>
              ) : (
                "Dia de descanso"
              )}
            </h1>
          </div>
        </div>
        <div className="flex items-center gap-1">
          {!noResumo && (
            <button
              type="button"
              onClick={() => setModo("resumo")}
              className="toque flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-ink-muted"
            >
              <LayoutGrid aria-hidden="true" size={ICON.sm} />
              Resumo
            </button>
          )}
          <GuiaModal dataInicio={dataInicio} onDataInicioChange={setDataInicioState} />
        </div>
      </header>

      {noResumo && (
        <ResumoHoje
          sessao={sessaoEfetiva}
          nomeSessao={sessaoEfetiva ? SESSAO_NOME[sessaoEfetiva] : ""}
          status={status}
          numExercicios={exercicios.length}
          numSeries={numSeries}
          retomar={jaTreinouHoje}
          onComecar={comecarTreino}
          prontidao={prontidao}
          ignorarProntidao={ignorarProntidao}
          onAlternarProntidao={alternarProntidao}
          biometria={garminBiometria}
          carregando={garminCarregando}
          dias={diasGarmin}
          vfc={garminVfc}
          hojeISO={hojeISO}
        >
          {status && <ResumoPrograma status={status} aderencia={aderenciaVisivel} insight={insightHoje} />}
          <BikeIndoorCard key={`bike:${versaoDados}`} hojeISO={hojeISO} />
          <SeletorSessao hojeISO={hojeISO} sessaoSugerida={sessaoSugerida} valorAtual={escolha} onEscolher={escolher} />
          {insightProximo && (
            <div className="flex gap-3 rounded-xl border vidro p-3 shadow-panel">
              <CalendarClock aria-hidden="true" size={ICON.md} className="mt-0.5 shrink-0 text-ink-muted" />
              <div>
                <p className="text-sm font-semibold text-ink">{insightProximo.titulo}</p>
                <p className="mt-1 text-sm text-ink-muted">{insightProximo.mensagem}</p>
              </div>
            </div>
          )}
        </ResumoHoje>
      )}

      {!noResumo && (
        <>
        {sessaoEfetiva && status && <ReguaMeso status={status} />}

        {sessaoEfetiva && exercicios.length > 0 && (
          <div className="sticky top-0 z-sticky -mx-4 mb-3 vidro-barra border-b px-4 py-2">
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-semibold text-ink">
                {treinoConcluido ? (
                  <>
                    <CheckCircle2 size={ICON.md} className="anim-confirmar text-accent" />
                    <span>Treino Concluído!</span>
                  </>
                ) : (
                  <span>Progresso da Sessão</span>
                )}
              </span>
              <span className="font-medium text-ink-muted">
                {progressoSessao.feitas} de {progressoSessao.total} séries ({Math.round(progressoSessaoPct)}%)
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-base-600">
              <div
                className={cn(
                  "h-full rounded-full transition-[width,background-color] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]",
                  treinoConcluido ? "bg-accent" : "bg-gradient-to-r from-brand to-brand-hover shadow-[0_0_10px_rgb(var(--c-brand)/0.5)]",
                )}
                style={{ width: `${progressoSessaoPct}%` }}
              />
            </div>
          </div>
        )}

        {sessaoEfetiva && status && <TreinoTimer key={`timer:${versaoDados}`} hojeISO={hojeISO} sessaoTipo={sessaoEfetiva} operacoes={OPERACOES_TREINO} />}

        {status?.isDeload && sessaoEfetiva && (
          <p className="mb-3 flex items-center gap-2 rounded-xl border border-danger/30 bg-danger-soft px-3 py-2.5 text-xs font-semibold text-danger">
            <AlertTriangle aria-hidden="true" size={ICON.sm} className="shrink-0" />
            Deload: metade das séries, carga −{REDUCAO_DELOAD_PCT}%, longe da falha
          </p>
        )}

        {sessaoEfetiva && status && <ProntidaoBanner prontidao={prontidao} ignorado={ignorarProntidao} onAlternar={alternarProntidao} />}

        {!sessaoEfetiva && (
          <div className="mb-4 flex items-center gap-3 rounded-xl border vidro p-4 shadow-panel">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
              <Coffee aria-hidden="true" size={ICON.md} />
            </div>
            <div>
              <h2 className="text-base font-semibold text-ink">Dia de recuperação</h2>
              <p className="text-xs text-ink-muted">Hidratação e sono contam como treino hoje.</p>
            </div>
          </div>
        )}

        {sessaoEfetiva && status && (
          <section className="mb-4">
            <h2 className="mb-2.5 text-base font-bold tracking-tight text-ink">{SESSAO_LABEL[sessaoEfetiva]}</h2>
            <ol className="relative">
              <span aria-hidden="true" className="absolute bottom-4 left-4 top-4 w-0.5 -translate-x-1/2 bg-line/60" />
              {exercicios.map((ex, i) => {
                const p = progressoPorExercicio[ex.id];
                const feito = Boolean(p && p.total > 0 && p.feitas >= p.total);
                const aberto = exercicioAbertoId === ex.id;
                return (
                  <li key={ex.id} className="relative flex gap-3 pb-2.5">
                    <span
                      aria-hidden="true"
                      className={cn(
                        "relative z-[1] flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 font-mono text-sm font-semibold",
                        feito && "border-accent bg-accent text-on-solid",
                        !feito && aberto && "border-brand bg-brand text-on-solid",
                        !feito && !aberto && "border-line bg-base-900 text-ink",
                      )}
                    >
                      {i + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <ExercicioCard
                        exercicio={ex}
                        status={status}
                        data={hojeISO}
                        expandido={aberto}
                        onToggleExpandido={() => handleToggleExercicio(ex.id)}
                        onProgresso={handleProgresso}
                        onConsultarCoach={handleAbrirCoach}
                        ajusteRecuperacao={ajusteRecuperacao}
                      />
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
        )}

        <DetalhesDoDia forcarAberto={!sessaoEfetiva || alertaAderencia}>
          <SeletorSessao hojeISO={hojeISO} sessaoSugerida={sessaoSugerida} valorAtual={escolha} onEscolher={escolher} />

          <GarminCard biometria={garminBiometria} carregando={garminCarregando} prontidao={prontidao} dias={diasGarmin} hojeISO={hojeISO} vfc={garminVfc} />

          {status && <ResumoPrograma status={status} aderencia={aderenciaVisivel} insight={insightHoje} />}

          <BikeIndoorCard key={`bike:${versaoDados}`} hojeISO={hojeISO} />

          {insightProximo && (
            <div className="mt-2 flex gap-3 rounded-xl border vidro p-3 shadow-panel">
              <CalendarClock aria-hidden="true" size={ICON.md} className="mt-0.5 shrink-0 text-ink-muted" />
              <div>
                <p className="text-sm font-semibold text-ink">{insightProximo.titulo}</p>
                <p className="mt-1 text-sm text-ink-muted">{insightProximo.mensagem}</p>
              </div>
            </div>
          )}
        </DetalhesDoDia>
        </>
      )}

      {coachJaAberto && (
        <AiCoachModal
          aberto={coachAberto}
          onFechar={() => setCoachAberto(false)}
          contextoInicial={contextoCoach}
        />
      )}
    </div>
  );
}

