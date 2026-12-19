import type { NivelMetrica } from "./prontidao";

// Texto curto e sem jargão para cada número da tela Hoje. "oque" explica a métrica; "leitura" diz o
// que o nível de hoje quer dizer; "acao" diz o que fazer com isso no treino. Não é orientação médica.
export type MetricaExplicada = "prontidao" | "sono" | "bodyBattery" | "vfc" | "rir";

interface Explicacao {
  titulo: string;
  oque: string;
  leitura: Record<NivelMetrica, string>;
}

const SEM_DADO = "Sem dado confiável de hoje. Escolha a carga pelo que o corpo diz.";

export const EXPLICACOES: Record<MetricaExplicada, Explicacao> = {
  prontidao: {
    titulo: "Prontidão",
    oque: "Junta sono, Body Battery e VFC para estimar o quanto o seu corpo recuperou. Serve só para ajustar o treino de hoje.",
    leitura: {
      bom: "Recuperação ok: o treino segue como planejado.",
      atencao: "Atenção: o treino fica um pouco mais leve (RIR +1) e a carga não sobe hoje.",
      alerta: "Baixa: o treino fica mais leve, com RIR maior e, se preciso, menos séries.",
      sem_dado: SEM_DADO,
    },
  },
  sono: {
    titulo: "Sono",
    oque: "Horas dormidas na última noite e a nota que o Garmin dá para a qualidade do sono. É a base da recuperação do músculo.",
    leitura: {
      bom: "Dormiu o suficiente. Ótimo para render no treino.",
      atencao: "Dormiu um pouco menos que o ideal. Aqueça bem e observe a primeira série.",
      alerta: "Sono curto ou ruim. Evite buscar recorde hoje.",
      sem_dado: SEM_DADO,
    },
  },
  bodyBattery: {
    titulo: "Body Battery",
    oque: "Nota de 0 a 100 do Garmin para a energia disponível. Sobe com sono e descanso e cai com estresse e esforço. O que importa é o valor ao acordar.",
    leitura: {
      bom: "Energia boa para treinar.",
      atencao: "Energia mediana. Treine, mas sem forçar além do plano.",
      alerta: "Energia baixa. Considere reduzir séries ou carga.",
      sem_dado: SEM_DADO,
    },
  },
  vfc: {
    titulo: "VFC (variabilidade da frequência cardíaca)",
    oque: "Variação do tempo entre batimentos, em milissegundos. Costuma ficar mais alta quando você está recuperado. Só vale comparada com a sua própria base, que leva cerca de 3 semanas para se formar.",
    leitura: {
      bom: "Dentro ou acima da sua faixa normal: sinal de boa recuperação.",
      atencao: "Um pouco abaixo da sua faixa normal. Pode ser cansaço acumulado.",
      alerta: "Bem abaixo da sua faixa normal. Treine mais leve hoje.",
      sem_dado: "A base ainda está sendo formada, então a VFC não entra na decisão. Isso é normal no começo.",
    },
  },
  rir: {
    titulo: "RIR (repetições na reserva)",
    oque: "Quantas repetições você ainda conseguiria fazer antes de falhar. RIR 3 é parar com 3 sobrando; RIR 1, com 1 sobrando. Quanto menor, mais pesado o esforço.",
    leitura: {
      bom: "Siga o RIR do plano.",
      atencao: "Pare uma repetição mais longe da falha (RIR +1).",
      alerta: "Pare mais longe da falha e não suba carga.",
      sem_dado: "Siga o RIR do plano.",
    },
  },
};

export function explicar(m: MetricaExplicada, nivel: NivelMetrica): { titulo: string; oque: string; leitura: string } {
  const e = EXPLICACOES[m];
  return { titulo: e.titulo, oque: e.oque, leitura: e.leitura[nivel] };
}
