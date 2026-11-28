import { diasEntre } from "@/lib/datas";
import { arred, media } from "@/lib/numeros";
import { avaliarVfc } from "@/lib/prontidao";
import { lerGarminLido, type DiaGarminLido } from "../garmin";
import { numArg, type FerramentaLeitura } from "./comum";

// Recuperação medida pelo relógio Garmin (Health API → Supabase). Só leitura: devolve os números
// e a idade do último dado; quem interpreta é o Claude, com os avisos abaixo.

const mediaArred = (ls: DiaGarminLido[], campo: (l: DiaGarminLido) => number | null): number | null => {
  const m = media(ls.map(campo));
  return m === null ? null : arred(m);
};

const linha = (d: DiaGarminLido) => ({
  data: d.data,
  sonoHoras: d.sonoHoras,
  sonoScore: d.sonoScore,
  hrvMs: d.hrvMs,
  fcRepouso: d.fcRepouso,
  bodyBatteryAcordar: d.bodyBatteryAcordar,
  bodyBatteryMax: d.bodyBatteryMax,
  estresse: d.estresse,
  passos: d.passos,
});

const resumo = (ls: DiaGarminLido[]) => ({
  dias: ls.length,
  sonoHoras: mediaArred(ls, (l) => l.sonoHoras),
  hrvMs: mediaArred(ls, (l) => l.hrvMs),
  fcRepouso: mediaArred(ls, (l) => l.fcRepouso),
  bodyBatteryAcordar: mediaArred(ls, (l) => l.bodyBatteryAcordar),
  estresse: mediaArred(ls, (l) => l.estresse),
});

export const recuperacaoGarmin: FerramentaLeitura = {
  tipo: "leitura",
  name: "recuperacao_garmin",
  description:
    "Recuperação medida pelo relógio Garmin: sono (horas e score), VFC noturna (ms), Body Battery, FC de repouso, estresse médio, passos e atividades gravadas pelo relógio, por dia, com médias de 7 dias e comparação com os 21 dias anteriores. Sempre olhe 'diasDesdeUltimoDado' antes de falar de hoje: se for maior que 0, o relógio ainda não sincronizou e o que existe é de outro dia. Body Battery ao acordar é aproximado (maior valor da manhã). O objeto 'vfc' compara a média de 7 dias da VFC com a base pessoal das ~4 semanas anteriores (nivel sem_base = ainda sem histórico suficiente, não conclua nada); o status da Garmin só aparece depois de ~3 semanas. Use tendência, não valores absolutos. Um dia de sono ruim ou VFC baixa isolada não justifica mudar o treino; peça atenção a 3+ dias seguidos.",
  inputSchema: {
    type: "object",
    properties: { dias: { type: "integer", minimum: 1, maximum: 35, description: "Quantos dias mais recentes na série. Padrão 14." } },
    additionalProperties: false,
  },
  async executar(args, ctx) {
    const dias = numArg(args, "dias", 14, 1, 35);
    const garmin = await lerGarminLido();
    const diario = garmin?.dias ?? [];
    if (diario.length === 0) {
      return { disponivel: false, mensagem: "Nenhum dado do Garmin recebido ainda. Confira a Health API / webhook do BioFIT." };
    }

    const serie = diario.slice(0, dias).map(linha);
    const anteriores = diario.slice(7, 28);
    const ultimo = serie[0];
    const diasDesdeUltimoDado = diasEntre(ultimo.data, ctx.hoje);

    return {
      hoje: ctx.hoje,
      ultimoDado: ultimo.data,
      diasDesdeUltimoDado,
      ultimoDia: ultimo,
      mediaUltimos7Dias: resumo(diario.slice(0, 7)),
      mediaDos21DiasAnteriores: anteriores.length >= 7 ? resumo(anteriores) : null,
      vfc: avaliarVfc(diario, ctx.hoje),
      serie: serie.slice().reverse(),
      atividades: (garmin?.atividades ?? []).slice(0, 10),
      avisos: [
        ...(anteriores.length < 7 ? ["Menos de 28 dias de histórico: a comparação com a média anterior não é confiável."] : []),
        ...(diasDesdeUltimoDado > 0 ? ["Sem dado de hoje: o relógio ainda não sincronizou."] : []),
      ],
    };
  },
};
