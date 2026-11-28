import { GraficoLinha } from "@/components/GraficoLinha";
import { diasEntre } from "@/lib/datas";
import { formatarDataCurta, numeroBR } from "@/lib/format";

// Linha de uma métrica no tempo. O eixo x é proporcional às datas (as medições são irregulares),
// não à posição, para um buraco de 3 meses aparecer como buraco.

export interface PontoTempo {
  data: string; // YYYY-MM-DD
  valor: number;
}

export function GraficoTempo({ pontos, unidade, rotulo }: { pontos: PontoTempo[]; unidade: string; rotulo: string }) {
  if (pontos.length === 0) return null;
  const inicio = pontos[0].data;
  const fim = pontos[pontos.length - 1].data;
  const span = Math.max(1, diasEntre(inicio, fim));
  return (
    <GraficoLinha
      series={[
        {
          classeLinha: "stroke-brand",
          marcadores: true,
          pontos: pontos.map((p) => ({ chave: p.data, x: diasEntre(inicio, p.data) / span, y: p.valor })),
        },
      ]}
      escala={{ spanMinimo: 0.5, margemPct: 0.15, ticksNosDados: true, formatarTick: (n) => numeroBR(n) }}
      padLeft={40}
      rotuloInicio={formatarDataCurta(inicio)}
      rotuloFim={formatarDataCurta(fim)}
      ariaLabel={`Gráfico de ${rotulo} (${unidade}) ao longo do tempo`}
    />
  );
}
