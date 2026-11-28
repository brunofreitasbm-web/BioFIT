import { useMemo } from "react";
import { LinhaSerie } from "@/components/painel/graficos/LinhaSerie";
import { BarrasEmpilhadas } from "@/components/painel/graficos/BarrasEmpilhadas";
import { somaDias } from "@/lib/datas";
import { ehNum } from "@/lib/numeros";
import { ACWR_ALTA_MAX, ACWR_IDEAL_MAX, ACWR_IDEAL_MIN, resumoCarga } from "@/lib/painel/carga";
import { diaDaSemana } from "@/lib/painel/estatistica";
import type { DadosPainel } from "@/lib/painel/dados";
import { Cartao, Metrica } from "./Cartao";
import { serie } from "./serie";

const ZONA_TEXTO = { baixa: "abaixo do ideal (destreino)", ideal: "na faixa ideal", alta: "alta", "muito-alta": "muito alta (risco de sobrecarga)" } as const;
const CLASSES_ZONA = ["fill-base-500", "fill-accent/50", "fill-accent", "fill-brand", "fill-danger"];
const fmtLimite = (n: number) => String(n).replace(".", ",");

// Segunda-feira da semana de `iso`.
function segunda(iso: string): string {
  const dow = diaDaSemana(iso);
  return somaDias(iso, -((dow + 6) % 7));
}

export function AbaCarga({ d }: { d: DadosPainel }) {
  const r = d.resumo;
  const acwr = useMemo(
    () =>
      d.carga.flatMap((c) => {
        const x = resumoCarga(d.carga, c.data);
        return x && ehNum(x.acwr) && x.confiavel ? [{ data: c.data, valor: x.acwr }] : [];
      }),
    [d.carga],
  );
  const ultimos28 = d.carga.slice(-28);

  const semanas = useMemo(() => {
    const porSemana = new Map<string, number[]>();
    for (const t of d.painel.treinos) {
      if (!t.zonasFcS) continue;
      const k = segunda(t.data);
      const z = porSemana.get(k) ?? [0, 0, 0, 0, 0];
      t.zonasFcS.forEach((s, i) => (z[i] += s / 60));
      porSemana.set(k, z);
    }
    return porSemana;
  }, [d.painel.treinos]);

  const garminAguda = serie(d.painel.dias, (x) => x.cargaAguda);
  const garminCronica = serie(d.painel.dias, (x) => x.cargaCronica);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        <Metrica rotulo="Carga aguda (7 d)" valor={r ? String(r.aguda) : "—"} sub="média diária" />
        <Metrica rotulo="Carga crônica (28 d)" valor={r ? String(r.cronica) : "—"} sub="média diária" />
        <Metrica rotulo="ACWR" valor={r?.acwr != null ? String(r.acwr) : "—"} sub={r?.zona ? ZONA_TEXTO[r.zona] : "sem histórico suficiente"} />
        <Metrica rotulo="Monotonia / strain" valor={r?.monotonia != null ? String(r.monotonia) : "—"} sub={r?.strain != null ? `strain ${r.strain}` : undefined} />
      </div>
      {r && !r.confiavel && (
        <p className="rounded-lg border border-brand/40 bg-brand-soft p-3 text-xs text-ink-muted">
          Menos de 21 dias de histórico: o ACWR ainda não é confiável. O gráfico só mostra dias a partir desse limite.
        </p>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        <Cartao titulo="ACWR (aguda ÷ crônica)" sub={`Faixa verde ${fmtLimite(ACWR_IDEAL_MIN)}–${fmtLimite(ACWR_IDEAL_MAX)} = progressão segura`}>
          <LinhaSerie pontos={acwr} rotulo="ACWR" unidade="" faixaIdeal={{ de: ACWR_IDEAL_MIN, ate: ACWR_IDEAL_MAX }} linhaRef={[{ valor: ACWR_ALTA_MAX, rotulo: "risco" }]} />
        </Cartao>
        <Cartao titulo="Carga diária" sub="TRIMP do relógio + séries de força × 3 (últimos 28 dias)">
          <BarrasEmpilhadas
            rotulo="Carga"
            unidade="UA"
            barras={ultimos28.map((c) => ({
              chave: c.data,
              segmentos: [
                { rotulo: "Cardio (TRIMP)", valor: c.trimp, classe: "fill-accent" },
                { rotulo: "Força (séries)", valor: c.forca, classe: "fill-brand" },
              ],
            }))}
          />
        </Cartao>
        <Cartao titulo="Tempo em zonas de FC por semana" sub={semanas.size ? "Minutos por semana, Z1 a Z5" : "Zonas só chegam nos treinos sincronizados após a coleta ampliada"}>
          <BarrasEmpilhadas
            rotulo="Zonas de FC"
            unidade="min"
            ehData
            barras={[...semanas.entries()]
              .sort(([a], [b]) => a.localeCompare(b))
              .map(([chave, z]) => ({ chave, segmentos: z.map((v, i) => ({ rotulo: `Z${i + 1}`, valor: Math.round(v), classe: CLASSES_ZONA[i] })) }))}
          />
        </Cartao>
        <Cartao titulo="Carga calculada pela Garmin" sub="Aguda (7 d) e crônica (28 d) do relógio, para comparar com a sua">
          <LinhaSerie pontos={garminAguda} rotulo="Carga aguda Garmin" unidade="" cor="brand" />
          <LinhaSerie pontos={garminCronica} rotulo="Carga crônica Garmin" unidade="" cor="accent" altura={150} />
        </Cartao>
      </div>
    </div>
  );
}
