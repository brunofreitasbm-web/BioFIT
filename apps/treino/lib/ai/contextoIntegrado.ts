import { analisarCorpo, resumoSegmentos, variacaoForcaNaJanela } from "../corpo";
import { contextoBioimpedancia, type MedicaoBioimpedancia } from "../bioimpedancia";
import { diasEntre, somaDias, toISODate } from "../datas";
import { arred, delta, media } from "../numeros";
import { calcularVolumePorGrupo, evolucaoRecente } from "../relatorio";
import type { RegistroCorpo, SerieRegistrada } from "../tipos";
import type {
  BioimpedanciaContexto,
  CruzamentoIntervalo,
  ContextoTreinoIA,
  GarminDia,
  GarminJanela,
  TreinoRecenteContexto,
} from "./prompts";

// Junta bioimpedância, treino e Garmin num contexto só para o Coach. A ideia é entregar ao
// modelo o que ele não consegue ver sozinho: (1) a leitura de tendência já calculada pelo app,
// com confiança e avisos de ruído, e (2) o que aconteceu entre cada par de medições (treino,
// sono, FC de repouso, passos), para ele ligar causa e efeito em vez de olhar números soltos.

const JANELA_TREINO_DIAS = 28;
const JANELA_FORCA_DIAS = 90;
const MAX_INTERVALOS = 4;

const mediaArred = (xs: (number | null | undefined)[]): number | null => arred(media(xs));

const preenchida = (s: SerieRegistrada) => s.cargaKg !== null || s.reps !== null;


// Só entram na análise de tendência medições com hora conhecida: a análise penaliza horários
// misturados e inventar uma hora para o histórico antigo falsearia isso.
function registrosParaAnalise(medicoes: MedicaoBioimpedancia[]): RegistroCorpo[] {
  return medicoes
    .filter((m) => m.hora && m.pesoKg != null)
    .map((m) => {
      const s = m.massaMagraSegmentar;
      const seg = (kg: number | undefined) => ({ massaMagraKg: kg ?? null, massaGordaKg: null });
      return {
        chave: `bio:${m.data}`,
        fonte: "avanutri" as const,
        data: m.data,
        quando: `${m.data}T${m.hora}`,
        pesoKg: m.pesoKg!,
        gorduraPct: m.gorduraPct,
        massaGordaKg: m.massaGorduraKg ?? null,
        massaLivreKg: m.massaMagraKg,
        musculoEsqueleticoKg: m.massaMuscularEsqueleticaKg,
        aguaTotalL: m.aguaCorporalL ?? null,
        aguaIntraL: null,
        aguaExtraL: null,
        gorduraVisceral: m.gorduraVisceral,
        imc: m.imc ?? null,
        proteinaKg: null,
        mineraisKg: null,
        tmbKcal: m.tmbKcal,
        idadeMetabolica: m.idadeMetabolica,
        segmentos: s
          ? {
              bracoDireito: seg(s.bracoDireitoKg),
              bracoEsquerdo: seg(s.bracoEsquerdoKg),
              tronco: seg(s.troncoKg),
              pernaDireita: seg(s.pernaDireitaKg),
              pernaEsquerda: seg(s.pernaEsquerdaKg),
            }
          : null,
        registradoEm: m.data,
      };
    });
}

function bioimpedanciaIntegrada(hoje: string, log: SerieRegistrada[], medicoes: MedicaoBioimpedancia[]): BioimpedanciaContexto | null {
  const base = contextoBioimpedancia(medicoes);
  if (!base) return null;

  const regs = registrosParaAnalise(medicoes);
  const a = regs.length ? analisarCorpo(regs, { hoje, log }) : null;
  const naJanela = a?.periodo ? regs.filter((r) => r.data >= a.periodo!.inicio && r.data <= a.periodo!.fim) : [];
  const segmentos = resumoSegmentos(naJanela);

  return {
    ...base,
    historico: medicoes.map((m) => ({
      data: m.data,
      hora: m.hora,
      pesoKg: m.pesoKg,
      gorduraPct: m.gorduraPct,
      massaGorduraKg: m.massaGorduraKg ?? null,
      massaMagraKg: m.massaMagraKg,
      gorduraVisceral: m.gorduraVisceral,
    })),
    analise: a
      ? {
          veredito: a.veredito,
          leituraProvisoria: a.leituraProvisoria,
          confianca: a.confianca,
          leituras: a.leituras,
          periodo: a.periodo,
          explicacao: a.explicacao,
          avisos: a.avisos,
          porMes: a.porMes as Record<string, number>,
          forcaVariacaoPct: a.forca ? arred(a.forca.variacaoMediaPct) : null,
        }
      : null,
    segmentos: segmentos?.map((s) => ({
      nome: s.nome,
      massaMagraKg: s.massaMagraKg,
      variacaoMassaMagraKg: s.variacaoMassaMagraKg,
    })),
  };
}


function treinoRecente(hoje: string, log: SerieRegistrada[]): TreinoRecenteContexto | null {
  const hojeData = new Date(`${hoje}T12:00:00`);
  const inicio = somaDias(hoje, -JANELA_TREINO_DIAS + 1);
  const naJanela = log.filter((s) => s.data >= inicio && s.data <= hoje && preenchida(s));
  if (naJanela.length === 0) return null;

  const semanas = JANELA_TREINO_DIAS / 7;
  const dias = new Set(naJanela.map((s) => s.data));
  const forca = variacaoForcaNaJanela(log, somaDias(hoje, -JANELA_FORCA_DIAS), hoje);

  return {
    janelaDias: JANELA_TREINO_DIAS,
    treinosPorSemana: arred(dias.size / semanas),
    seriesPorSemana: calcularVolumePorGrupo(JANELA_TREINO_DIAS, hojeData, log)
      .filter((v) => v.seriesFeitas > 0)
      .slice(0, 8)
      .map((v) => ({ grupo: v.grupo, series: arred(v.seriesFeitas / semanas) })),
    forcaVariacaoPct: forca ? arred(forca.variacaoMediaPct) : null,
    evolucao: evolucaoRecente(6, log).map((e) => ({
      nome: e.nome,
      anterior1RM: arred(e.anterior1RM),
      atual1RM: arred(e.atual1RM),
      variacaoPct: arred(e.variacaoPct),
    })),
  };
}


// Mesma ideia de lib/painel/intervalos.ts (janelas entre medições consecutivas), mas não é a mesma
// conta: aqui o Garmin vem com sono em horas e inclui `passos`, o treino vem do log bruto e o limite
// é MAX_INTERVALOS. Não unificar sem mudar o texto do prompt do Coach.
export function cruzarIntervalos(
  medicoes: MedicaoBioimpedancia[],
  log: SerieRegistrada[],
  garmin: GarminJanela | null,
  max = MAX_INTERVALOS,
): CruzamentoIntervalo[] {
  const out: CruzamentoIntervalo[] = [];
  for (let i = Math.max(1, medicoes.length - max); i < medicoes.length; i++) {
    const a = medicoes[i - 1];
    const b = medicoes[i];
    const dias = diasEntre(a.data, b.data);
    if (dias <= 0) continue;
    const semanas = dias / 7;
    const series = log.filter((s) => s.data > a.data && s.data <= b.data && preenchida(s));
    const noGarmin: GarminDia[] = (garmin?.diario ?? []).filter((d) => d.data > a.data && d.data <= b.data);

    out.push({
      de: a.data,
      ate: b.data,
      dias,
      delta: {
        pesoKg: delta(b.pesoKg, a.pesoKg),
        gorduraPp: delta(b.gorduraPct, a.gorduraPct),
        massaMagraKg: delta(b.massaMagraKg, a.massaMagraKg),
      },
      treino: {
        treinosPorSemana: arred(new Set(series.map((s) => s.data)).size / semanas),
        seriesPorSemana: arred(series.length / semanas),
      },
      garmin: noGarmin.length
        ? {
            diasComDados: noGarmin.length,
            sonoHoras: mediaArred(noGarmin.map((d) => d.sonoHoras)),
            fcRepouso: mediaArred(noGarmin.map((d) => d.fcRepouso)),
            hrvMs: mediaArred(noGarmin.map((d) => d.hrvMs)),
            passos: mediaArred(noGarmin.map((d) => d.passos)),
          }
        : null,
    });
  }
  return out;
}


// Tudo o que o Coach recebe além do contexto da sessão. Os dados vêm de quem chama.
export function contextoIntegrado(
  garmin: GarminJanela | null,
  log: SerieRegistrada[],
  medicoes: MedicaoBioimpedancia[],
  hoje: string = toISODate(new Date()),
): Pick<ContextoTreinoIA, "bioimpedancia" | "treinoRecente" | "garminJanela" | "cruzamentos"> {
  return {
    bioimpedancia: bioimpedanciaIntegrada(hoje, log, medicoes),
    treinoRecente: treinoRecente(hoje, log),
    garminJanela: garmin,
    cruzamentos: cruzarIntervalos(medicoes, log, garmin),
  };
}
