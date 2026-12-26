"use client";

import type { ReactNode } from "react";
import { AlertTriangle, ArrowRight, CheckCircle2, Coffee, Info } from "lucide-react";
import { cn } from "@/lib/cn";
import { ICON } from "@/lib/icones";
import { formatarDataCurta } from "@/lib/format";
import { RODADAS_TREINO, RODADA_DELOAD, type StatusPrograma } from "@/lib/program";
import { ultimosDias } from "@/lib/serieGarmin";
import {
  nivelBodyBattery,
  nivelSono,
  nivelVfc,
  type AvaliacaoVfc,
  type DiaGarmin,
  type NivelMetrica,
  type Prontidao,
} from "@/lib/prontidao";
import type { GarminBiometria } from "@/lib/garminHoje";
import type { SessaoTreino } from "@/lib/tipos";
import { Card } from "@/components/ui/Card";
import { ProntidaoBanner } from "@/components/ProntidaoBanner";
import { MiniSerie } from "@/components/hoje/MiniSerie";
import { Explica } from "@/components/hoje/Explica";

interface ResumoHojeProps {
  sessao: SessaoTreino | null;
  nomeSessao: string;
  status: StatusPrograma | null;
  numExercicios: number;
  numSeries: number;
  retomar: boolean;
  onComecar: () => void;
  prontidao: Prontidao | null;
  ignorarProntidao: boolean;
  onAlternarProntidao: () => void;
  biometria: GarminBiometria | null;
  carregando: boolean;
  dias: DiaGarmin[];
  vfc: AvaliacaoVfc | null;
  hojeISO: string;
  /** Cards de contexto abaixo da grade (programa, bike...). */
  children?: ReactNode;
}

const NIVEL_TEXTO: Record<NivelMetrica, string> = { bom: "text-accent", atencao: "text-warn", alerta: "text-danger", sem_dado: "text-ink-faint" };
const NIVEL_ROTULO: Record<NivelMetrica, string> = { bom: "ok", atencao: "atenção", alerta: "baixo", sem_dado: "sem dado" };

const VEREDITO = {
  normal: { Icone: CheckCircle2, texto: "Recuperação ok", cor: "text-accent" },
  atencao: { Icone: AlertTriangle, texto: "Recuperação: atenção", cor: "text-warn" },
  baixa: { Icone: AlertTriangle, texto: "Recuperação baixa", cor: "text-danger" },
  sem_dados: { Icone: Info, texto: "Sem dados de hoje", cor: "text-ink-faint" },
} as const;

// Tela Hoje em blocos. O treino de hoje é sempre o primeiro: a recuperação vem depois porque
// só informa o treino (e o ajuste dela já aparece dentro do card do treino).
export function ResumoHoje(p: ResumoHojeProps) {
  const defasado = Boolean(p.biometria?.data && p.biometria.data !== p.hojeISO);
  const ajuste = p.prontidao?.ajuste ?? null;

  return (
    <div className="grid grid-cols-2 gap-3">
      <CardTreino {...p} ajuste={ajuste} />

      <div className={cn("t-skel col-span-2", !p.carregando && "is-revealed")} aria-busy={p.carregando}>
        {p.carregando && (
          <div className="t-skel-skeleton is-pulsing space-y-3" aria-label="Carregando dados de recuperação">
            <div className="t-skel-bar h-24 rounded-xl bg-base-700" />
            <div className="grid grid-cols-2 gap-3">
              <div className="t-skel-bar h-32 rounded-xl bg-base-700" />
              <div className="t-skel-bar h-32 rounded-xl bg-base-700" />
            </div>
          </div>
        )}

        {!p.carregando && !p.biometria && (
          <div className="t-skel-content">
            <Card compacto className="flex items-start gap-3">
              <Info aria-hidden="true" size={ICON.md} className="mt-0.5 shrink-0 text-ink-faint" />
              <div>
                <h2 className="text-sm font-semibold text-ink">Sem dados do Garmin</h2>
                <p className="text-xs text-ink-muted">O relógio ainda não sincronizou. O treino segue como programado.</p>
              </div>
            </Card>
          </div>
        )}

        {!p.carregando && p.biometria && (
          <div className="t-skel-content grid grid-cols-2 gap-3">
            <BlocosGarmin {...p} defasado={defasado} />
          </div>
        )}
      </div>

      {p.children && <div className="col-span-2 flex flex-col gap-3">{p.children}</div>}
    </div>
  );
}

function CardTreino(p: ResumoHojeProps & { ajuste: Prontidao["ajuste"] }) {
  if (!p.sessao || !p.status) {
    return (
      <Card className="col-span-2 flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
          <Coffee aria-hidden="true" size={ICON.md} />
        </div>
        <div>
          <h2 className="text-base font-semibold text-ink">Dia de recuperação</h2>
          <p className="text-xs text-ink-muted">Hidratação e sono contam como treino hoje.</p>
        </div>
      </Card>
    );
  }

  const { status } = p;
  const rodadaTxt = status.isDeload ? "Deload" : `Rodada ${status.rodada} de ${RODADAS_TREINO}`;
  const ajusteTxt = p.ignorarProntidao
    ? "Ajuste de recuperação desligado hoje"
    : p.ajuste
      ? `Recuperação ${p.prontidao?.nivel === "baixa" ? "baixa" : "em atenção"}: RIR +${p.ajuste.rirExtra}, carga sem subir hoje`
      : null;

  return (
    <section aria-label="Treino de hoje" className="col-span-2 rounded-2xl bg-brand p-5 text-on-solid">
      <div className="flex items-center gap-5">
        <span aria-hidden="true" className="font-display text-[88px] font-semibold leading-[0.8] tracking-tighter">
          {p.sessao}
        </span>
        <div className="min-w-0">
          <h2 className="text-xs font-medium text-on-solid/75">Treino de hoje</h2>
          <p className="text-xl font-semibold leading-6">{p.nomeSessao}</p>
          <p className="mt-1 text-[13px] tabular-nums text-on-solid/85">
            Meso {status.meso}, {rodadaTxt.toLowerCase()}
          </p>
          <p className="text-[13px] tabular-nums text-on-solid/85">
            {p.numExercicios} exercícios, {p.numSeries} séries
          </p>
        </div>
      </div>

      <div className="mt-4 flex gap-1" role="img" aria-label={`Mesociclo ${status.meso}: ${rodadaTxt.toLowerCase()}`}>
        {Array.from({ length: RODADA_DELOAD }, (_, i) => {
          const r = i + 1;
          return (
            <span
              key={r}
              className={cn(
                "h-2 flex-1 rounded-sm",
                r < status.rodada && "bg-on-solid",
                r === status.rodada && "bg-on-solid outline outline-2 outline-offset-2 outline-on-solid",
                r > status.rodada && (r === RODADA_DELOAD ? "bg-on-solid/30" : "bg-on-solid/20"),
              )}
            />
          );
        })}
      </div>
      <div className="mt-1.5 flex justify-between font-mono text-xs text-on-solid/80">
        <span>Rodada {Math.min(status.rodada, RODADA_DELOAD - 1)}</span>
        <span>Deload na {RODADA_DELOAD}</span>
      </div>

      {ajusteTxt && <p className="mt-3 text-[13px] leading-5 text-on-solid">{ajusteTxt}</p>}
      {ajusteTxt && !p.ignorarProntidao && <p className="mt-1 text-xs leading-5 text-on-solid/80">RIR é quantas repetições ainda sobrariam antes de falhar. RIR +1 é parar uma repetição mais longe da falha.</p>}

      <button
        type="button"
        onClick={p.onComecar}
        className="t-press mt-4 flex h-12 w-full items-center justify-between rounded-xl bg-on-solid px-4 text-base font-semibold text-brand hover:opacity-90 focus-visible:outline-on-solid"
      >
        <span className="flex items-center gap-2">
          {p.retomar ? "Voltar ao treino" : "Começar treino"}
          <ArrowRight aria-hidden="true" size={ICON.md} />
        </span>
        <span className="text-sm font-medium tabular-nums">{p.numSeries} séries</span>
      </button>
    </section>
  );
}

function BlocosGarmin(p: ResumoHojeProps & { defasado: boolean }) {
  const b = p.biometria!;
  const veredito = p.prontidao ? VEREDITO[p.prontidao.nivel] : null;
  const sono = b.sonoHoras ?? null;
  const bb = b.bodyBattery ?? null;
  const hrv = b.hrvMs ?? null;
  const nSono = p.defasado ? "sem_dado" : nivelSono(sono, b.sonoScore ?? null);
  const nBb = p.defasado ? "sem_dado" : nivelBodyBattery(bb);
  const nVfc = p.defasado ? "sem_dado" : nivelVfc(p.vfc);

  return (
    <>
      <Card className="col-span-2">
        <div className="mb-2 flex items-center justify-between gap-2">
          <h2 className="text-xs font-medium text-ink-muted">Prontidão de hoje</h2>
          {p.defasado && b.data && <span className="text-xs font-semibold text-brand">Dado de {formatarDataCurta(b.data)}</span>}
        </div>
        {veredito && p.prontidao && (
          <div className="flex items-start gap-2" role="status">
            <veredito.Icone aria-hidden="true" size={ICON.md} className={cn("mt-0.5 shrink-0", veredito.cor)} />
            <div className="min-w-0">
              <p className={cn("text-lg font-semibold leading-6", veredito.cor)}>{veredito.texto}</p>
              {p.prontidao.nivel !== "normal" && p.prontidao.motivos.length > 0 && (
                <p className="mt-0.5 text-sm text-ink-muted">{p.prontidao.motivos.slice(0, 3).join(", ")}</p>
              )}
            </div>
          </div>
        )}
        {p.defasado && <p className="mt-2 text-xs text-ink-muted">O último dado não é de hoje. Escolha a carga pelo que o corpo diz.</p>}
        <Explica metrica="prontidao" nivel={p.defasado ? "sem_dado" : p.prontidao?.nivel === "normal" ? "bom" : p.prontidao?.nivel === "atencao" ? "atencao" : p.prontidao?.nivel === "baixa" ? "alerta" : "sem_dado"} />
        {p.prontidao?.ajuste && (
          <div className="mt-3 -mb-3">
            <ProntidaoBanner prontidao={p.prontidao} ignorado={p.ignorarProntidao} onAlternar={p.onAlternarProntidao} />
          </div>
        )}
      </Card>

      <Card compacto>
        <Titulo rotulo="Sono" nivel={nSono} />
        <Valor valor={sono !== null ? `${String(sono).replace(".", ",")} h` : "—"} detalhe={b.sonoScore != null ? `nota ${b.sonoScore}` : null} />
        <MiniSerie tipo="barras" valores={ultimosDias(p.dias, p.hojeISO, "sonoHoras")} rotulo="Horas de sono nos últimos 7 dias" className="mt-2" />
        <Explica metrica="sono" nivel={nSono} />
      </Card>

      <Card compacto>
        <Titulo rotulo="Body Battery" nivel={nBb} />
        <Valor valor={bb !== null ? String(bb) : "—"} detalhe="ao acordar" />
        <MiniSerie tipo="barras" valores={ultimosDias(p.dias, p.hojeISO, "bodyBatteryAcordar")} rotulo="Body Battery ao acordar nos últimos 7 dias" className="mt-2" />
        <Explica metrica="bodyBattery" nivel={nBb} />
      </Card>

      <Card className="col-span-2">
        <Titulo rotulo="VFC contra a sua base" nivel={nVfc} />
        <Valor
          valor={hrv !== null ? `${hrv} ms` : "—"}
          detalhe={p.vfc?.baseMs != null ? `base ${Math.round(p.vfc.baseMs)} ms` : p.vfc?.nivel === "sem_base" ? `base em formação, ${p.vfc.diasBase} dias` : null}
        />
        <MiniSerie
          tipo="linha"
          larga
          valores={ultimosDias(p.dias, p.hojeISO, "hrvMs")}
          faixa={p.vfc?.faixaMs ?? null}
          rotulo={`VFC nos últimos 7 dias${p.vfc?.faixaMs ? `, faixa da base de ${p.vfc.faixaMs[0]} a ${p.vfc.faixaMs[1]} ms` : ""}`}
          className="mt-3"
        />
        {p.vfc?.mediaRecenteMs != null && (
          <p className="mt-2 text-xs text-ink-muted">Média de 7 dias: {String(Math.round(p.vfc.mediaRecenteMs * 10) / 10).replace(".", ",")} ms. A VFC só pesa na prontidão com histórico suficiente.</p>
        )}
        <Explica metrica="vfc" nivel={nVfc} />
      </Card>
    </>
  );
}

function Titulo({ rotulo, nivel }: { rotulo: string; nivel: NivelMetrica }) {
  return (
    <div className="flex items-baseline justify-between gap-2">
      <h2 className="text-xs font-medium text-ink-muted">{rotulo}</h2>
      <span className={cn("text-xs font-semibold", NIVEL_TEXTO[nivel])}>{NIVEL_ROTULO[nivel]}</span>
    </div>
  );
}

function Valor({ valor, detalhe }: { valor: string; detalhe: string | null }) {
  return (
    <p className="mt-1 flex items-baseline gap-2">
      <span className="font-display text-[28px] font-semibold leading-8 tabular-nums text-ink">{valor}</span>
      {detalhe && <span className="text-xs text-ink-muted">{detalhe}</span>}
    </p>
  );
}
