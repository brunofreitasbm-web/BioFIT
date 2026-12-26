"use client";

import { useState, type CSSProperties } from "react";
import { HelpCircle } from "lucide-react";
import { Gauge } from "@/components/painel/graficos/Gauge";
import { CurvaIntraday } from "@/components/painel/graficos/CurvaIntraday";
import { Acordeao, NumeroSutil } from "@/components/ui/Motion";
import { cn } from "@/lib/cn";
import { formatarDataBR } from "@/lib/format";
import {
  divergenciaComGarmin,
  pesosPercentuais,
  PRONTIDAO_LEVE_MIN,
  PRONTIDAO_MODERADO_MIN,
  PRONTIDAO_PESADO_MIN,
  ROTULOS_COMPONENTES,
  type ChaveComponente,
} from "@/lib/painel/prontidao";
import type { DadosPainel } from "@/lib/painel/dados";
import { Cartao, Metrica } from "./Cartao";

const REC: Record<string, string> = {
  pesado: "Treino pesado",
  moderado: "Treino normal",
  leve: "Treino leve",
  recuperar: "Recuperar",
};

const REC_BADGE: Record<string, string> = {
  pesado: "border-accent/50 bg-accent-soft text-accent",
  moderado: "border-brand/50 bg-brand-soft text-brand",
  leve: "border-warn/50 bg-warn/15 text-warn",
  recuperar: "border-danger/50 bg-danger-soft text-danger",
};

const NIVEL_GARMIN: Record<string, string> = {
  LOW: "baixa",
  MODERATE: "moderada",
  HIGH: "alta",
  PRIME: "máxima",
  POOR: "ruim",
  FAIR: "razoável",
  GOOD: "boa",
};

const MIN_DIAS_CALIBRACAO = 5;

const h = (min: number | null) => (min === null ? "—" : `${Math.floor(min / 60)}h${String(Math.round(min % 60)).padStart(2, "0")}`);
const n = (v: number | null, un = "") => (v === null ? "—" : `${v}${un}`);

function estiloNota(nota: number): { barra: string; texto: string; nivel: string } {
  if (nota >= PRONTIDAO_PESADO_MIN) return { barra: "bg-accent", texto: "text-accent", nivel: "Ótimo" };
  if (nota >= PRONTIDAO_MODERADO_MIN) return { barra: "bg-brand", texto: "text-brand", nivel: "Bom" };
  if (nota >= PRONTIDAO_LEVE_MIN) return { barra: "bg-warn", texto: "text-warn", nivel: "Atenção" };
  return { barra: "bg-danger", texto: "text-danger", nivel: "Baixo" };
}

function detalheLegivel(chave: ChaveComponente, detalhe: string): string {
  const matchZ = detalhe.match(/^(.+?)\s*\(z\s*([+-]?\d+(?:\.\d+)?)\)$/);
  if (matchZ) {
    const valor = matchZ[1];
    const z = Number(matchZ[2]);
    const zFmt = matchZ[2].replace(".", ",");
    let faixa = "dentro da sua média";
    if (chave === "fcRepouso") {
      if (z >= 0.8) faixa = "acima da sua média";
      else if (z <= -0.8) faixa = "melhor que a média";
    } else {
      if (z >= 0.8) faixa = "acima da sua média";
      else if (z <= -0.8) faixa = "abaixo da sua média";
    }
    return `${valor} · ${faixa} (z ${zFmt})`;
  }
  const matchCarga = detalhe.match(/^(\d+(?:\.\d+)?)× o habitual$/);
  if (matchCarga) {
    const r = Number(matchCarga[1]);
    const rFmt = matchCarga[1].replace(".", ",");
    const desc = r < 0.8 ? "carga leve nos últimos 3 dias" : r <= 1.2 ? "dentro do seu habitual" : "carga elevada nos últimos 3 dias";
    return `${rFmt}× o habitual · ${desc}`;
  }
  return detalhe;
}

export function AbaHoje({
  d,
  dataSelecionada,
  onSincronizar,
}: {
  d: DadosPainel;
  dataSelecionada?: string;
  onSincronizar?: () => Promise<void> | void;
}) {
  const [explicarPesos, setExplicarPesos] = useState(false);

  const idxEncontrado = dataSelecionada ? d.painel.dias.findIndex((item) => item.data === dataSelecionada) : -1;
  const idx = idxEncontrado >= 0 ? idxEncontrado : d.painel.dias.length - 1;
  const dia = d.painel.dias[idx];
  const p = d.prontidaoSerie[idx] ?? d.prontidaoHoje;
  const div = divergenciaComGarmin(d.painel.dias, d.prontidaoSerie);
  const curva = d.painel.intraday.find((c) => c.data === dia.data && c.tipo === "body_battery");
  const treinosDoDia = d.painel.treinos
    .filter((t) => t.data === dia.data)
    .map((t) => {
      const inicio = Date.parse(t.inicioUtc);
      return { inicio, fim: inicio + (t.duracaoMin ?? 30) * 60_000, rotulo: t.tipo.replace(/_/g, " ") };
    });

  const percentuais = pesosPercentuais(p.componentes.map((c) => c.peso));
  const presentes = new Set<ChaveComponente>(p.componentes.map((c) => c.chave));
  const faltantes = (Object.keys(ROTULOS_COMPONENTES) as ChaveComponente[])
    .filter((chave) => !presentes.has(chave))
    .map((chave) => ROTULOS_COMPONENTES[chave]);

  const faltamCalibracao = Math.max(0, MIN_DIAS_CALIBRACAO - div.n);
  const calibracaoPct = Math.min(100, Math.round((div.n / MIN_DIAS_CALIBRACAO) * 100));
  const ehUltimoDia = dia.data === d.hoje;

  return (
    <div className="grid gap-4 md:grid-cols-3">
      <Cartao titulo="Prontidão BioFIT" sub={`Referência: ${formatarDataBR(dia.data)}`}>
        <Gauge
          valor={p.score}
          rotulo="de 100"
          badge={p.recomendacao ? REC[p.recomendacao] : undefined}
          badgeClassName={p.recomendacao ? REC_BADGE[p.recomendacao] : undefined}
          sub={p.texto}
        />
        <p className="mt-2 text-center text-xs leading-snug text-ink-faint">
          Linha de base com {p.diasDeBase} dias de VFC (confiança {p.confianca}).
        </p>

        {p.componentes.length > 0 && (
          <div className="mt-4">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Composição (100%)</span>
              {faltantes.length > 0 && (
                <button
                  type="button"
                  onClick={() => setExplicarPesos((v) => !v)}
                  aria-expanded={explicarPesos}
                  className="t-press inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-xs text-ink-faint hover:text-ink"
                  title="Por que os pesos mudaram?"
                >
                  <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Pesos ajustados</span>
                </button>
              )}
            </div>

            {faltantes.length > 0 && (
              <Acordeao aberto={explicarPesos}>
                <p className="mb-3 rounded-lg border border-line bg-base-900/70 p-2.5 text-xs leading-relaxed text-ink-muted">
                  Os pesos foram reescalonados para somar 100% porque{" "}
                  <strong className="text-ink">{faltantes.join(", ")}</strong> não {faltantes.length === 1 ? "estava disponível" : "estavam disponíveis"} neste dia.
                </p>
              </Acordeao>
            )}

            <ul className="space-y-3">
              {p.componentes.map((c, i) => {
                const st = estiloNota(c.nota);
                return (
                  <li key={c.chave} className="text-xs">
                    <div className="mb-1 flex items-baseline justify-between gap-2">
                      <span className="font-medium text-ink">
                        {c.rotulo} <span className="font-normal text-ink-faint">({percentuais[i]}%)</span>
                      </span>
                      <span className="flex items-center gap-1.5 tabular-nums">
                        <span className={cn("font-semibold", st.texto)}>{st.nivel}</span>
                        <NumeroSutil valor={String(c.nota)} className="font-semibold text-ink" />
                      </span>
                    </div>
                    <div
                      className="t-progress bg-base-600"
                      role="progressbar"
                      aria-valuenow={c.nota}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`${c.rotulo}: ${c.nota} de 100 (${st.nivel})`}
                    >
                      <div className={cn("t-progress-fill", st.barra)} style={{ "--value": c.nota / 100 } as CSSProperties} />
                    </div>
                    <div className="mt-1 text-xs leading-snug text-ink-faint">{detalheLegivel(c.chave, c.detalhe)}</div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </Cartao>

      <div className="space-y-4 md:col-span-2">
        <Cartao
          titulo="Esta manhã"
          sub={ehUltimoDia ? "Valores do último dia sincronizado" : `Valores registrados em ${formatarDataBR(dia.data)}`}
        >
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            <Metrica
              rotulo="Sono"
              valor={h(dia.sonoMin)}
              sub={dia.sonoScore !== null ? `score ${dia.sonoScore}` : undefined}
              dicaVazio="Dado não registrado na última sincronização. Verifique se usou o relógio para dormir."
            />
            <Metrica
              rotulo="VFC"
              valor={n(dia.hrvMs, " ms")}
              sub={dia.hrvMediaSemanal !== null ? `semana ${dia.hrvMediaSemanal}` : undefined}
              dicaVazio="Dado não registrado na última sincronização. A VFC é medida durante o sono com o relógio no pulso."
            />
            <Metrica rotulo="FC repouso" valor={n(dia.fcRepouso, " bpm")} />
            <Metrica
              rotulo="Body Battery"
              valor={n(dia.bodyBatteryAcordar)}
              sub={dia.bodyBatteryMax !== null ? `máx ${dia.bodyBatteryMax}` : undefined}
            />
            <Metrica rotulo="Estresse" valor={n(dia.estresse)} />
            <Metrica rotulo="Passos" valor={dia.passos === null ? "—" : dia.passos.toLocaleString("pt-BR")} />
          </div>
        </Cartao>

        <Cartao titulo="BioFIT × Garmin" sub="Duas leituras independentes da mesma manhã">
          <div className="grid gap-3 sm:grid-cols-2">
            <Metrica
              rotulo="Training Readiness (Garmin)"
              valor={n(dia.prontidaoGarmin)}
              sub={dia.prontidaoNivel ? (NIVEL_GARMIN[dia.prontidaoNivel] ?? dia.prontidaoNivel.toLowerCase()) : undefined}
              dicaVazio="Dado não registrado na última sincronização. Disponível em relógios Garmin compatíveis com Training Readiness."
            />
            <Metrica
              rotulo="Prontidão BioFIT"
              valor={n(p.score)}
              sub={p.recomendacao ? REC[p.recomendacao] : undefined}
            />
          </div>
          {div.n < MIN_DIAS_CALIBRACAO || div.mediaDif === null ? (
            <div className="mt-3 rounded-lg border border-line/60 bg-base-900/50 p-3">
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="font-medium text-ink">Calibração da comparação</span>
                <span className="tabular-nums text-ink-muted">
                  {div.n} de {MIN_DIAS_CALIBRACAO} dias
                </span>
              </div>
              <div
                className="t-progress bg-base-600"
                role="progressbar"
                aria-valuenow={div.n}
                aria-valuemin={0}
                aria-valuemax={MIN_DIAS_CALIBRACAO}
                aria-label={`Calibração: ${div.n} de ${MIN_DIAS_CALIBRACAO} dias com ambas as leituras`}
              >
                <div className="t-progress-fill bg-brand" style={{ "--value": Math.max(div.n > 0 ? 0.12 : 0, calibracaoPct / 100) } as CSSProperties} />
              </div>
              <p className="mt-1.5 text-xs leading-snug text-ink-muted">
                {faltamCalibracao === 1
                  ? "Falta 1 dia com ambas as leituras (BioFIT e Garmin) para liberar a comparação."
                  : `Faltam ${faltamCalibracao} dias com ambas as leituras (BioFIT e Garmin) para liberar a comparação.`}
              </p>
            </div>
          ) : (
            <p className="mt-3 text-xs leading-relaxed text-ink-muted">
              Em {div.n} dias, o BioFIT ficou em média {Math.abs(div.mediaDif)} pontos {div.mediaDif >= 0 ? "acima" : "abaixo"} da Garmin. Quando as duas divergem muito num dia, vale olhar qual componente puxou a diferença.
            </p>
          )}
        </Cartao>

        <Cartao titulo="Body Battery no dia" sub="Faixas âmbar = treinos registrados no relógio">
          <CurvaIntraday
            pontos={curva?.pontos ?? []}
            rotulo="Body Battery"
            treinos={treinosDoDia}
            onSincronizar={onSincronizar}
          />
        </Cartao>
      </div>
    </div>
  );
}
