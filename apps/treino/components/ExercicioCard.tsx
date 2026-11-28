"use client";

import { useEffect, useState } from "react";
import { useBackLayers } from "@/hooks/useBackHandler";
import { ArrowRight, ChevronDown, Image as ImageIcon, Layers, Lightbulb, ListOrdered, Check, Link2, Sparkles, TrendingUp, Trophy, Zap } from "lucide-react";
import { MenuAcoes, type AcaoMenu } from "./MenuAcoes";
import { SerieEmFoco } from "./SerieEmFoco";
import { proximaSerie, valoresIniciais } from "@/lib/serieEmFoco";
import { ICON, STROKE } from "@/lib/icones";
import type { ExercicioEfetivo, SerieRegistrada } from "@/lib/tipos";
import { GrupoBadge } from "./GrupoBadge";
import { ImagemExercicio } from "./ImagemExercicio";
import { cn } from "@/lib/cn";
import { parseDescansoSegundos } from "@/lib/descanso";
import { derivarExercicio } from "@/lib/exercicioDia";
import type { Prontidao } from "@/lib/prontidao";
import { recordesPessoais } from "@/lib/relatorio";
import type { StatusPrograma } from "@/lib/program";
import { getLog, getPalpite, salvarPalpite, seriesDoExercicioNaData, ultimaExecucao, upsertSerie } from "@/lib/storage";
import { kgComVirgula } from "@/lib/format";
import { iniciarDescanso } from "@/lib/timerDescanso";
import { useDadosAtualizados } from "@/hooks/useDadosAtualizados";

// `exercicio` é a posição da sessão já resolvida para o mesociclo corrente. Não existe troca
// manual: os exercícios mudam todos juntos na virada do mesociclo.
export function ExercicioCard({
  exercicio,
  status,
  data,
  expandido,
  onToggleExpandido,
  onProgresso,
  onConsultarCoach,
  ajusteRecuperacao,
}: {
  exercicio: ExercicioEfetivo;
  status: StatusPrograma;
  data: string;
  expandido: boolean;
  onToggleExpandido: () => void;
  onProgresso: (exercicioId: string, feitas: number, total: number) => void;
  onConsultarCoach: (exercicio: ExercicioEfetivo) => void;
  ajusteRecuperacao: Prontidao["ajuste"];
}) {
  const [series, setSeries] = useState<SerieRegistrada[]>([]);
  const [ultima, setUltima] = useState<SerieRegistrada[]>([]);
  const [anterior, setAnterior] = useState<SerieRegistrada[]>([]);
  const [recorde1RMAnterior, setRecorde1RMAnterior] = useState<number | null>(null);
  // Incrementa a cada toque na sugestão para a linha de input repopular os campos.
  const [preenchimento, setPreenchimento] = useState<{ kg: string; reps: string; n: number } | null>(null);
  const [fotoAberta, setFotoAberta] = useState(false);
  const [dicasAbertas, setDicasAbertas] = useState(false);
  const [focoAberto, setFocoAberto] = useState(false);

  // Botão/gesto voltar do celular fecha a série em foco e a foto aberta (ver hooks/useBackHandler).
  useBackLayers([
    { active: fotoAberta, back: () => setFotoAberta(false) },
    { active: focoAberto, back: () => setFocoAberto(false) },
  ]);
  const [seriesIndividuais, setSeriesIndividuais] = useState(false);
  const [erroSalvar, setErroSalvar] = useState(false);
  const [palpite, setPalpite] = useState("");
  // Sobe quando o sync traz dados gravados fora deste aparelho: o card relê o storage.
  const versaoDados = useDadosAtualizados();

  useEffect(() => {
    setSeries(seriesDoExercicioNaData(exercicio.id, data));
    const ult = ultimaExecucao(exercicio.id, data);
    setUltima(ult);
    setAnterior(ult.length > 0 ? ultimaExecucao(exercicio.id, ult[0].data) : []);
    setRecorde1RMAnterior(recordesPessoais(exercicio.id, data, getLog()).melhor1RM?.kg ?? null);
    setPreenchimento(null);
    setPalpite(getPalpite(exercicio.id, data)?.toString() ?? "");
    setDicasAbertas(false);
    setSeriesIndividuais(false);
  }, [exercicio.id, data, versaoDados]);

  const {
    totalSeries,
    feitas,
    completo,
    alvo,
    ultimaSerieHoje,
    repsEmSegundos,
    cargaInicial,
    sugestao,
    rirAlvoHoje,
    bateuPR,
    e1rmHoje,
    ultimaResumo,
    partidaTexto,
    realCalibracao,
    erroCalibracao,
  } = derivarExercicio({ exercicio, status, series, ultima, anterior, recorde1RMAnterior, palpite, ajusteRecuperacao });

  useEffect(() => {
    onProgresso(exercicio.id, feitas, totalSeries);
  }, [onProgresso, exercicio.id, feitas, totalSeries]);

  function registrar(serieNumero: number, kgStr: string, repsStr: string, registradoEm: string, rirNovo?: number | null): boolean {
    const existente = series.find((s) => s.serieNumero === serieNumero);
    return upsertSerie({
      exercicioId: exercicio.id,
      sessao: exercicio.sessao,
      data,
      serieNumero,
      cargaKg: kgStr === "" ? null : Number(kgStr),
      reps: repsStr === "" ? null : Number(repsStr),
      rir: rirNovo !== undefined ? rirNovo : existente?.rir ?? null,
      registradoEm,
    });
  }

  function aposSalvar(salvou: boolean) {
    setErroSalvar(!salvou);
    setSeries(seriesDoExercicioNaData(exercicio.id, data));
    // Biset: o 1º exercício do par emenda direto no 2º, sem descanso entre eles; o timer
    // só corre depois do 2º.
    const emendaNoBiset = exercicio.bisetCom !== undefined && exercicio.ordem < exercicio.bisetCom;
    if (salvou && !emendaNoBiset) {
      const segundos = parseDescansoSegundos(exercicio.descanso);
      if (segundos) iniciarDescanso(segundos, `${exercicio.sessao}${exercicio.ordem} · ${exercicio.nome}`);
    }
  }

  function confirmarSerie(serieNumero: number, kgStr: string, repsStr: string) {
    aposSalvar(registrar(serieNumero, kgStr, repsStr, new Date().toISOString()));
  }

  // Replica a mesma carga/reps para todas as séries do exercício de uma vez.
  function confirmarTodas(kgStr: string, repsStr: string) {
    const agora = new Date().toISOString();
    let salvouTudo = true;
    for (let n = 1; n <= totalSeries; n++) salvouTudo = registrar(n, kgStr, repsStr, agora) && salvouTudo;
    aposSalvar(salvouTudo);
  }

  function salvarRir(valor: string) {
    if (!ultimaSerieHoje) return;
    const salvou = upsertSerie({ ...ultimaSerieHoje, rir: valor === "" ? null : Number(valor) });
    setErroSalvar(!salvou);
    setSeries(seriesDoExercicioNaData(exercicio.id, data));
  }

  function salvarPalpiteAtual(valor: string) {
    setPalpite(valor);
    const n = Number(valor);
    if (valor !== "" && Number.isFinite(n) && n > 0) {
      setErroSalvar(!salvarPalpite({ data, exercicioId: exercicio.id, palpite: n }));
    }
  }

  function valoresFoco(n: number): { kgInicial: string; repsInicial: string } {
    const v = valoresIniciais(n, series, ultima, sugestao, cargaInicial);
    return { kgInicial: v.kg, repsInicial: v.reps };
  }

  const acoes: AcaoMenu[] = [
    ...(exercicio.imagem ? [{ label: "Ver foto", Icon: ImageIcon, onSelect: () => setFotoAberta(true) }] : []),
    ...(exercicio.notas
      ? [{ label: dicasAbertas ? "Esconder notas" : "Notas", Icon: Lightbulb, onSelect: () => setDicasAbertas((v) => !v) }]
      : []),
    { label: "BioFIT Coach", Icon: Sparkles, onSelect: () => onConsultarCoach(exercicio) },
    {
      label: seriesIndividuais ? "Usar 1 campo para todas" : "Ajustar série por série",
      Icon: seriesIndividuais ? Layers : ListOrdered,
      onSelect: () => setSeriesIndividuais((v) => !v),
    },
  ];

  return (
    <div
      className={cn(
        "vidro rounded-xl border transition-colors duration-200",
        completo && "vidro-ok",
      )}
    >
      <div className="flex w-full items-center gap-2 p-3 text-left">
        <button
          type="button"
          onClick={onToggleExpandido}
          aria-expanded={expandido}
          className="flex min-h-12 min-w-0 flex-1 items-center gap-2 text-left"
        >
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-base-600 px-1.5 py-0.5 text-xs font-bold tabular-nums text-ink-muted">
                {exercicio.sessao}
                {exercicio.ordem}
              </span>
              <span className="line-clamp-2 min-w-0 text-[15px] font-semibold leading-tight tracking-tight text-ink">{exercicio.nome}</span>
              {completo && (
                <span className="anim-confirmar flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent text-on-solid">
                  <Check aria-hidden="true" size={ICON.xs} strokeWidth={STROKE.forte} />
                </span>
              )}
              {bateuPR && (
                <span className="anim-pr inline-flex shrink-0 items-center gap-0.5 rounded-full bg-accent-soft px-1.5 py-0.5 text-[11px] font-bold text-accent">
                  <Trophy aria-hidden="true" size={ICON.xs} strokeWidth={STROKE.forte} /> PR
                </span>
              )}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-ink-muted">
                {totalSeries}×{exercicio.reps} · {exercicio.descanso}
              </span>
              {exercicio.bisetCom && (
                <span className="inline-flex items-center gap-0.5 text-xs font-medium text-brand">
                  <Link2 aria-hidden="true" size={ICON.xs} /> biset
                </span>
              )}
              {alvo.testeFalha && (
                <span className="inline-flex items-center gap-0.5 text-xs font-medium text-danger">
                  <Zap aria-hidden="true" size={ICON.xs} /> teste de falha
                </span>
              )}
            </div>
          </div>
          <ChevronDown
            aria-hidden="true"
            size={ICON.md}
            className={cn("shrink-0 text-ink-faint transition-transform duration-200", expandido && "rotate-180")}
          />
        </button>

        {expandido && <MenuAcoes acoes={acoes} rotulo={`Mais ações de ${exercicio.nome}`} />}
      </div>

      {expandido && (
        <div className="anim-revelar border-t border-line p-3 pt-3">
          {erroSalvar && (
            <p role="alert" className="mb-2 text-xs font-medium text-danger">
              Não foi possível salvar no dispositivo. Tente novamente.
            </p>
          )}
          <div className="mb-2 flex flex-wrap items-center gap-1.5">
            <GrupoBadge grupo={exercicio.grupoMuscular} />
            <span className="text-xs text-ink-faint">
              RIR alvo {rirAlvoHoje} · {alvo.label}
              {ajusteRecuperacao && (
                <span className="text-brand">
                  {" "}
                  · ajustado pela recuperação{alvo.testeFalha ? " (evite a falha hoje)" : ""}
                </span>
              )}
            </span>
          </div>
          <p className="mb-2 text-xs text-ink-muted">{ultimaResumo ?? partidaTexto}</p>
          {ajusteRecuperacao && ajusteRecuperacao.reduzirSeries > 0 && totalSeries > 2 && (
            <p className="mb-2 text-xs text-brand">
              Recuperação baixa: se precisar, {totalSeries - ajusteRecuperacao.reduzirSeries} séries bastam hoje.
            </p>
          )}
          {exercicio.notas && dicasAbertas && (
            <p className="mb-3 flex gap-2 rounded-lg bg-base-700 px-3 py-2 text-sm text-ink-muted">
              <Lightbulb aria-hidden="true" size={ICON.sm} className="mt-0.5 shrink-0 text-ink-faint" />
              {exercicio.notas}
            </p>
          )}
          <button
            type="button"
            onClick={() => setFocoAberto(true)}
            className="toque mb-2 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand px-3 text-base font-bold text-on-solid"
          >
            {proximaSerie(series, totalSeries) !== null ? `Registrar série ${proximaSerie(series, totalSeries)} em foco` : "Revisar séries em foco"}
          </button>
          {sugestao && (
            <button
              type="button"
              onClick={() =>
                setPreenchimento((p) => ({ kg: String(sugestao.cargaKg), reps: String(sugestao.repsPreencher), n: (p?.n ?? 0) + 1 }))
              }
              className="mb-2 flex min-h-11 w-full items-center gap-2 rounded-lg border border-brand/30 bg-brand-soft px-3 py-2 text-left"
              aria-label={`Usar sugestão: ${sugestao.cargaKg} kg por ${sugestao.repsAlvo} repetições`}
            >
              <TrendingUp aria-hidden="true" size={ICON.sm} className="shrink-0 text-brand" />
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-semibold text-brand">
                  Hoje: {kgComVirgula(sugestao.cargaKg)} kg × {sugestao.repsAlvo}
                </span>
                <span className="block truncate text-xs text-ink-muted">{sugestao.motivo}</span>
              </span>
              <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-brand">
                usar <ArrowRight aria-hidden="true" size={ICON.xs} />
              </span>
            </button>
          )}

          {alvo.testeFalha && (
            <div className="mb-3 rounded-lg border border-danger/30 bg-danger-soft px-3 py-2">
              <p className="mb-1.5 text-xs text-danger">
                Antes da {totalSeries}ª série: quantas reps você ACHA que faz até a falha? Depois vá até a falha técnica.
              </p>
              <div className="flex items-center gap-2 text-xs">
                <input
                  type="number"
                  inputMode="numeric"
                  min="1"
                  max="99"
                  placeholder="palpite"
                  aria-label="Palpite de repetições até a falha"
                  value={palpite}
                  onChange={(e) => salvarPalpiteAtual(e.target.value)}
                  className="w-20 rounded-lg border border-line bg-base-700 px-2 py-2 text-ink focus:border-brand focus:outline-none"
                />
                <span className="text-ink-muted">
                  {realCalibracao === null
                    ? "O real vem da última série registrada"
                    : `Real: ${realCalibracao}${erroCalibracao !== null ? ` · erro ${erroCalibracao > 0 ? "+" : ""}${erroCalibracao}` : ""}`}
                </span>
              </div>
            </div>
          )}

          <p className="mb-1.5 text-xs text-ink-faint">
            {feitas}/{totalSeries} séries{e1rmHoje ? ` · e1RM hoje ${e1rmHoje}` : ""}
          </p>

          {seriesIndividuais ? (
            <div className="grid grid-cols-[1.25rem_1fr_1fr_auto] items-center gap-x-2.5 gap-y-2 text-xs">
              <span className="text-ink-faint">Série</span>
              <span className="text-ink-faint">Carga (kg)</span>
              <span className="text-ink-faint">{repsEmSegundos ? "Seg" : "Reps"}</span>
              <span />
              {Array.from({ length: totalSeries }, (_, i) => i + 1).map((n) => {
                const s = series.find((x) => x.serieNumero === n);
                return (
                  <LinhaSerie
                    key={n}
                    n={n}
                    totalSeries={totalSeries}
                    salva={s}
                    ultimaValor={ultima.find((x) => x.serieNumero === n)}
                    feita={s !== undefined && (s.cargaKg !== null || s.reps !== null)}
                    cargaInicial={cargaInicial}
                    cargaOpcional={exercicio.pesoCorporal}
                    onConfirmar={(kg, reps) => confirmarSerie(n, kg, reps)}
                  />
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-[1fr_1fr_auto] items-center gap-x-2.5 text-xs">
              <span className="mb-1 text-xs font-medium text-ink-muted">Carga (kg)</span>
              <span className="mb-1 text-xs font-medium text-ink-muted">{repsEmSegundos ? "Seg" : "Reps"}</span>
              <span />
              <LinhaSerie
                n={null}
                totalSeries={totalSeries}
                salva={series.find((s) => s.serieNumero === 1)}
                ultimaValor={ultima.find((s) => s.serieNumero === 1)}
                feita={completo && totalSeries > 0}
                cargaInicial={cargaInicial}
                cargaOpcional={exercicio.pesoCorporal}
                preenchimento={preenchimento}
                onConfirmar={confirmarTodas}
              />
            </div>
          )}

          {completo && !alvo.testeFalha && !status.isDeload && (
            <div className="mt-3 flex items-center gap-2 text-xs">
              <label htmlFor={`rir-${exercicio.id}`} className="text-ink-muted">
                RIR da última série
              </label>
              <input
                id={`rir-${exercicio.id}`}
                type="number"
                inputMode="numeric"
                min="0"
                max="10"
                step="1"
                placeholder="0-5"
                value={ultimaSerieHoje?.rir ?? ""}
                onChange={(e) => salvarRir(e.target.value)}
                className="w-16 rounded-lg border border-line bg-base-700 px-2 py-2 text-ink focus:border-brand focus:outline-none"
              />
            </div>
          )}
        </div>
      )}

      {focoAberto && (
        <SerieEmFoco
          key={proximaSerie(series, totalSeries) ?? "fim"}
          nome={exercicio.nome}
          posicao={`${exercicio.sessao}${exercicio.ordem}`}
          descricao={`${exercicio.grupoMuscular} · ${totalSeries}×${exercicio.reps} · ${exercicio.descanso} · RIR alvo ${rirAlvoHoje}`}
          totalSeries={totalSeries}
          serieNumero={proximaSerie(series, totalSeries)}
          series={series}
          {...valoresFoco(proximaSerie(series, totalSeries) ?? totalSeries)}
          repsEmSegundos={repsEmSegundos}
          cargaOpcional={exercicio.pesoCorporal}
          ultimaResumo={ultimaResumo}
          sugestaoTexto={sugestao ? `Hoje: ${kgComVirgula(sugestao.cargaKg)} kg × ${sugestao.repsAlvo}` : null}
          onConfirmar={(n, kg, reps, rir) => aposSalvar(registrar(n, kg, reps, new Date().toISOString(), rir))}
          onFechar={() => setFocoAberto(false)}
        />
      )}

      {fotoAberta && exercicio.imagem && (
        <ImagemExercicio pasta={exercicio.imagem} titulo={exercicio.nome} onClose={() => setFotoAberta(false)} />
      )}
    </div>
  );
}

// Uma linha de carga/reps com o botão de confirmar. `n` é o número da série; `null` é a linha
// única que confirma as `totalSeries` de uma vez, todas com a mesma carga/reps (as séries em si
// continuam existindo e ficam acessíveis via "Ajustar série por série").
function LinhaSerie({
  n,
  totalSeries,
  salva,
  ultimaValor,
  feita,
  cargaInicial,
  cargaOpcional,
  preenchimento,
  onConfirmar,
}: {
  n: number | null;
  totalSeries: number;
  salva: SerieRegistrada | undefined;
  ultimaValor: SerieRegistrada | undefined;
  feita: boolean;
  cargaInicial: number | null;
  cargaOpcional: boolean;
  preenchimento?: { kg: string; reps: string; n: number } | null;
  onConfirmar: (kg: string, reps: string) => void;
}) {
  const cargaSalva = salva?.cargaKg;
  const repsSalvas = salva?.reps;
  const repsUltima = ultimaValor?.reps;
  const [kg, setKg] = useState(() => (cargaSalva ?? cargaInicial ?? "").toString());
  const [reps, setReps] = useState(() => (repsSalvas ?? repsUltima ?? "").toString());

  // Repopula os campos se o registro salvo mudar por fora (ex.: dado carregado do storage).
  useEffect(() => {
    setKg((cargaSalva ?? cargaInicial ?? "").toString());
    setReps((repsSalvas ?? repsUltima ?? "").toString());
  }, [cargaSalva, repsSalvas, cargaInicial, repsUltima]);

  // Toque em "usar" na sugestão de progressão: sobrescreve os campos (sem confirmar).
  useEffect(() => {
    if (!preenchimento) return;
    setKg(preenchimento.kg);
    setReps(preenchimento.reps);
  }, [preenchimento]);

  const isDisabled = !entradaValida(kg, reps, cargaOpcional);
  const alvo = n === null ? "todas as séries" : `série ${n}`;

  return (
    <>
      {n !== null && <span className="text-center text-sm font-semibold tabular-nums text-ink-muted">{n}</span>}
      <input
        type="number"
        inputMode="decimal"
        min="0"
        max="999"
        step="0.5"
        placeholder={cargaOpcional ? "opcional" : "kg"}
        aria-label={`Carga em quilos, ${alvo}`}
        value={kg}
        onChange={(e) => setKg(e.target.value)}
        className="campo-serie"
      />
      <input
        type="number"
        inputMode="numeric"
        min="0"
        max="999"
        step="1"
        placeholder={repsUltima != null ? `${repsUltima}` : "reps"}
        aria-label={`Repetições, ${alvo}`}
        value={reps}
        onChange={(e) => setReps(e.target.value)}
        className="campo-serie"
      />
      <button
        type="button"
        disabled={isDisabled}
        onClick={() => !isDisabled && onConfirmar(kg, reps)}
        className={cn(
          "toque flex h-12 w-12 shrink-0 items-center justify-center rounded-full border text-base font-semibold",
          isDisabled
            ? "cursor-not-allowed border-line bg-base-800 text-ink-faint opacity-40"
            : feita
            ? "anim-confirmar border-accent bg-accent text-on-solid"
            : "border-brand bg-brand text-on-solid shadow-sm hover:bg-brand-hover",
        )}
        aria-label={n === null ? `Confirmar as ${totalSeries} séries` : `Confirmar série ${n}`}
      >
        <Check aria-hidden="true" size={ICON.md} strokeWidth={STROKE.forte} />
      </button>
    </>
  );
}

// Reps sempre obrigatórias; carga obrigatória exceto em exercício de peso corporal
// (extensão torácica, prancha lateral), onde vazio = sem carga extra.
function entradaValida(kg: string, reps: string, cargaOpcional: boolean): boolean {
  const repsNum = Number(reps);
  if (!reps.trim() || isNaN(repsNum) || repsNum <= 0) return false;
  if (!kg.trim()) return cargaOpcional;
  const kgNum = Number(kg);
  return !isNaN(kgNum) && (cargaOpcional ? kgNum >= 0 : kgNum > 0);
}
