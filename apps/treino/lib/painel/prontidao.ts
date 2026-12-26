import { arred, ehNum, media } from "@/lib/numeros";
import { limitar, zscore } from "./estatistica";
import { somaDias } from "@/lib/datas";
import type { DiaRecuperacao } from "./tipos";

// Prontidão BioFIT (0–100): quanto o corpo está pronto para um treino pesado hoje.
//
// Cada componente vira uma nota de 0 a 100 contra a LINHA DE BASE PESSOAL (até 60 dias antes),
// não contra uma tabela populacional: 42 ms de VFC é ótimo para um e ruim para outro.
// O score é a média ponderada dos componentes que existem no dia, com os pesos renormalizados.
// A diferença para o "Training Readiness" da Garmin é, em si, um dado: quando divergem, um dos
// dois está vendo algo que o outro não vê.

// Ajuste aqui conforme o que o senhor observa no próprio corpo. A soma não precisa dar 1.
const PESOS_PADRAO = {
  hrv: 0.3, // o sinal mais sensível ao estado autonômico
  fcRepouso: 0.2,
  sono: 0.25,
  bodyBattery: 0.15,
  carga: 0.1, // carga dos últimos 3 dias contra o habitual
} as const;

export const ROTULOS_COMPONENTES: Record<ChaveComponente, string> = {
  hrv: "VFC",
  fcRepouso: "FC de repouso",
  sono: "Sono",
  bodyBattery: "Body Battery",
  carga: "Carga 72 h",
};

/** Converte pesos que somam 1 em inteiros percentuais que somam exatamente 100 (método dos maiores restos). */
export function pesosPercentuais(pesos: number[]): number[] {
  if (pesos.length === 0) return [];
  const exatos = pesos.map((p) => p * 100);
  const pisos = exatos.map((v) => Math.floor(v));
  let resto = 100 - pisos.reduce((a, b) => a + b, 0);
  const ordem = exatos
    .map((v, i) => ({ i, frac: v - pisos[i] }))
    .sort((a, b) => b.frac - a.frac || a.i - b.i);
  for (let k = 0; k < resto && k < ordem.length; k++) {
    pisos[ordem[k].i] += 1;
  }
  return pisos;
}

export type ChaveComponente = keyof typeof PESOS_PADRAO;

interface ComponenteProntidao {
  chave: ChaveComponente;
  rotulo: string;
  nota: number; // 0–100
  peso: number; // já renormalizado
  detalhe: string;
}

type Recomendacao = "pesado" | "moderado" | "leve" | "recuperar";

export interface Prontidao {
  data: string;
  score: number | null;
  componentes: ComponenteProntidao[];
  recomendacao: Recomendacao | null;
  texto: string;
  diasDeBase: number; // dias de VFC na linha de base: confiança sobe com isso
  confianca: "baixa" | "media" | "alta";
}

const JANELA_BASE_DIAS = 60;

// Notas mínimas (0–100) de cada recomendação; abaixo de PRONTIDAO_LEVE_MIN é "recuperar".
export const PRONTIDAO_PESADO_MIN = 75;
export const PRONTIDAO_MODERADO_MIN = 55;
export const PRONTIDAO_LEVE_MIN = 35;

export function recomendacaoDe(score: number): Recomendacao {
  return score >= PRONTIDAO_PESADO_MIN ? "pesado" : score >= PRONTIDAO_MODERADO_MIN ? "moderado" : score >= PRONTIDAO_LEVE_MIN ? "leve" : "recuperar";
}

const TEXTOS: Record<Recomendacao, string> = {
  pesado: "Pronto para carga alta: pode buscar as séries de topo.",
  moderado: "Evite falhar nas primeiras séries.",
  leve: "Reduza o volume em cerca de 30% ou mantenha a carga com RIR maior.",
  recuperar: "Priorize descanso, sono e caminhada leve.",
};

// Neutro (no seu normal) = 70: um dia comum cai em "moderado"; só acima do normal chega a "pesado".
const notaZ = (z: number, sinal: 1 | -1 = 1) => limitar(70 + sinal * z * 20);

function baseAnterior(dias: DiaRecuperacao[], data: string, campo: (d: DiaRecuperacao) => number | null) {
  const ini = somaDias(data, -JANELA_BASE_DIAS);
  return dias.filter((d) => d.data >= ini && d.data < data).map(campo);
}

function notaSono(d: DiaRecuperacao): { nota: number; detalhe: string } | null {
  if (!ehNum(d.sonoMin)) return ehNum(d.sonoScore) ? { nota: d.sonoScore, detalhe: `score Garmin ${d.sonoScore}` } : null;
  const duracao = limitar(d.sonoMin / 480, 0, 1);
  const horas = arred(d.sonoMin / 60);
  if (ehNum(d.sonoProfundoMin) && ehNum(d.sonoRemMin)) {
    const restaurador = (d.sonoProfundoMin + d.sonoRemMin) / d.sonoMin;
    const qualidade = limitar(restaurador / 0.4, 0, 1);
    return {
      nota: Math.round(100 * (0.6 * duracao + 0.4 * qualidade)),
      detalhe: `${horas} h, ${Math.round(restaurador * 100)}% profundo+REM`,
    };
  }
  return { nota: Math.round(100 * duracao), detalhe: `${horas} h` };
}

// `carga72` vem de carga.ts (carga72Relativa). 1 = habitual; ≥ 2 = o dobro do normal.
export function calcularProntidao(
  dias: DiaRecuperacao[],
  data: string,
  opcoes: { carga72?: number | null } = {},
): Prontidao {
  const dia = dias.find((d) => d.data === data);
  const brutos: Omit<ComponenteProntidao, "peso">[] = [];

  if (dia) {
    const baseHrv = baseAnterior(dias, data, (d) => d.hrvMs);
    const zHrv = zscore(dia.hrvMs, baseHrv);
    if (zHrv !== null) {
      brutos.push({ chave: "hrv", rotulo: "VFC", nota: Math.round(notaZ(zHrv)), detalhe: `${dia.hrvMs} ms (z ${arred(zHrv)})` });
    } else if (ehNum(dia.hrvMs) && ehNum(dia.hrvMediaSemanal) && dia.hrvMediaSemanal > 0) {
      const razao = dia.hrvMs / dia.hrvMediaSemanal;
      brutos.push({
        chave: "hrv",
        rotulo: "VFC",
        nota: Math.round(limitar(70 + (razao - 1) * 250)),
        detalhe: `${dia.hrvMs} ms vs média semanal ${dia.hrvMediaSemanal}`,
      });
    }

    const zFc = zscore(dia.fcRepouso, baseAnterior(dias, data, (d) => d.fcRepouso));
    if (zFc !== null) {
      brutos.push({ chave: "fcRepouso", rotulo: "FC de repouso", nota: Math.round(notaZ(zFc, -1)), detalhe: `${dia.fcRepouso} bpm (z ${arred(zFc)})` });
    }

    const sono = notaSono(dia);
    if (sono) brutos.push({ chave: "sono", rotulo: "Sono", nota: Math.round(sono.nota), detalhe: sono.detalhe });

    if (ehNum(dia.bodyBatteryAcordar)) {
      brutos.push({ chave: "bodyBattery", rotulo: "Body Battery", nota: dia.bodyBatteryAcordar, detalhe: `${dia.bodyBatteryAcordar}/100 ao acordar` });
    }
  }

  if (ehNum(opcoes.carga72)) {
    const r = opcoes.carga72;
    brutos.push({ chave: "carga", rotulo: "Carga 72 h", nota: Math.round(limitar(100 - (r - 1) * 100)), detalhe: `${arred(r, 2)}× o habitual` });
  }

  const diasDeBase = baseAnterior(dias, data, (d) => d.hrvMs).filter(ehNum).length;
  const confianca = diasDeBase >= 30 ? "alta" : diasDeBase >= 14 ? "media" : "baixa";

  const somaPesos = brutos.reduce((a, c) => a + PESOS_PADRAO[c.chave], 0);
  if (brutos.length === 0 || somaPesos <= 0) {
    return { data, score: null, componentes: [], recomendacao: null, texto: "Sem dados suficientes.", diasDeBase, confianca };
  }
  const componentes = brutos.map((c) => ({ ...c, peso: PESOS_PADRAO[c.chave] / somaPesos }));
  const score = Math.round(componentes.reduce((a, c) => a + c.nota * c.peso, 0));
  const recomendacao = recomendacaoDe(score);
  return { data, score, componentes, recomendacao, texto: TEXTOS[recomendacao], diasDeBase, confianca };
}

// Prontidão de cada dia da lista (para o gráfico e para comparar com a da Garmin).
export function serieProntidao(
  dias: DiaRecuperacao[],
  carga72PorDia?: (data: string) => number | null,
): Prontidao[] {
  return dias.map((d) => calcularProntidao(dias, d.data, { carga72: carga72PorDia?.(d.data) }));
}

export function divergenciaComGarmin(dias: DiaRecuperacao[], serie: Prontidao[]): { n: number; mediaDif: number | null } {
  const difs: number[] = [];
  serie.forEach((p, i) => {
    const g = dias[i]?.prontidaoGarmin;
    if (p.score !== null && ehNum(g)) difs.push(p.score - g);
  });
  const m = media(difs);
  return { n: difs.length, mediaDif: m === null ? null : arred(m) };
}
