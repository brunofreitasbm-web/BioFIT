import { describe, expect, it } from "vitest";
import { montarDadosPainel } from "@/lib/painel/dados";
import { montarPainelGarmin, type DadosGarminBrutos } from "../garminPainel";

const dia = (i: number) => new Date(Date.UTC(2026, 9, 1 + i)).toISOString().slice(0, 10);

function diarioBruto() {
  return Array.from({ length: 30 }, (_, i) => ({
    data: dia(i),
    vfc_noturna_ms: 40 + (i % 5),
    fc_repouso_bpm: 50 + (i % 3),
    sono_minutos: 450,
    sono_score: i === 29 ? 0 : 80,
    sono_profundo_min: 80,
    sono_rem_min: 90,
    body_battery_acordar: 80,
    prontidao_score: 66,
  }));
}

const treino = (inicio_utc: string, extra: Record<string, unknown> = {}) => ({ inicio_utc, tipo: "strength_training", duracao_s: 3600, fc_media: 120, fc_max: 170, ...extra });

function brutos(): DadosGarminBrutos {
  const d = diarioBruto();
  return {
    // fora de ordem de propósito
    diario: [d[20], d[3], d[29], ...d.filter((_, i) => ![20, 3, 29].includes(i)).reverse()],
    treinos: [
      treino("2026-10-18T20:00:00+00:00", { biofit_sessao_data: "2026-10-18" }),
      treino("2026-10-20T20:00:00+00:00", { biofit_sessao_data: "2026-10-20", zonas_fc_s: [600, 1200, 1200, 600, 0] }),
      treino("2026-10-19T23:30:00+00:00"), // sem dia da sessão: usa a data do início
    ],
    intraday: [
      { data: "2026-10-30", tipo: "body_battery", pontos: [[1, 50], [2, 60], "lixo"] },
      { data: "2026-10-30", tipo: "desconhecido", pontos: [[1, 1]] },
      { data: "2026-10-30", tipo: "estresse", pontos: "nao-e-lista" },
    ],
  };
}

describe("montarPainelGarmin", () => {
  it("ordena os dias do mais antigo ao mais recente, qualquer que seja a ordem do banco", () => {
    const p = montarPainelGarmin(brutos());
    expect(p.dias.map((d) => d.data)).toEqual(Array.from({ length: 30 }, (_, i) => dia(i)));
  });

  it("converte colunas em campos tipados; ausente ou não numérico vira null; zero é preservado", () => {
    const sujo = diarioBruto();
    (sujo[0] as Record<string, unknown>).sono_minutos = "abc";
    delete (sujo[0] as Record<string, unknown>).fc_repouso_bpm;
    const p = montarPainelGarmin({ diario: sujo, treinos: [], intraday: [] });
    expect(p.dias[0]).toMatchObject({ sonoMin: null, fcRepouso: null, sonoProfundoMin: 80, prontidaoGarmin: 66, hrvMs: 40, hrvStatus: null });
    expect(p.dias[29].sonoScore).toBe(0);
  });

  it("descarta linhas do diário sem data", () => {
    const p = montarPainelGarmin({ diario: [{ vfc_noturna_ms: 50 }, { data: "2026-10-01", vfc_noturna_ms: 50 }], treinos: [], intraday: [] });
    expect(p.dias.map((d) => d.data)).toEqual(["2026-10-01"]);
  });

  it("treinos do mais recente ao mais antigo, com o dia da sessão ou o do início, e zonas só se válidas", () => {
    const p = montarPainelGarmin(brutos());
    expect(p.treinos.map((t) => t.data)).toEqual(["2026-10-20", "2026-10-19", "2026-10-18"]);
    expect(p.treinos[0]).toMatchObject({ zonasFcS: [600, 1200, 1200, 600, 0], duracaoMin: 60, fcMedia: 120 });
    expect(p.treinos[1].zonasFcS).toBeNull();
    const zonasRuins = montarPainelGarmin({ diario: [], treinos: [treino("2026-10-20T20:00:00Z", { zonas_fc_s: [1, 2, 3] }), treino("2026-10-21T20:00:00Z", { zonas_fc_s: [1, 2, "x", 4, 5] })], intraday: [] });
    expect(zonasRuins.treinos.map((t) => t.zonasFcS)).toEqual([null, null]);
  });

  it("descarta treino sem horário de início", () => {
    expect(montarPainelGarmin({ diario: [], treinos: [{ tipo: "x" }], intraday: [] }).treinos).toEqual([]);
  });

  it("mantém só curvas conhecidas, com lista de pontos, e só os pontos [número, número]", () => {
    const p = montarPainelGarmin(brutos());
    expect(p.intraday).toEqual([{ data: "2026-10-30", tipo: "body_battery", pontos: [[1, 50], [2, 60]] }]);
  });
});

describe("recuperação a partir do Garmin", () => {
  const d = montarDadosPainel(montarPainelGarmin(brutos()), [])!;

  it("o dia de hoje é o último com dados do Garmin", () => {
    expect(d.hoje).toBe(dia(29));
    expect(d.prontidaoSerie).toHaveLength(30);
  });

  it("calcula a prontidão de hoje com os componentes que o relógio fornece", () => {
    const p = d.prontidaoHoje;
    expect(Number.isInteger(p.score)).toBe(true);
    expect(p.score).toBeGreaterThanOrEqual(0);
    expect(p.score).toBeLessThanOrEqual(100);
    expect(p.componentes.map((c) => c.chave)).toEqual(expect.arrayContaining(["hrv", "fcRepouso", "sono", "bodyBattery"]));
    expect(p.recomendacao).not.toBeNull();
  });

  it("a carga cobre o período do primeiro dia do Garmin até hoje e vem só dos treinos registrados", () => {
    expect(d.carga[0].data).toBe(dia(0));
    expect(d.carga.at(-1)!.data).toBe(dia(29));
    const por = Object.fromEntries(d.carga.map((c) => [c.data, c.total]));
    expect(por["2026-10-20"]).toBe(150); // 10 min z1·1 + 20 min z2·2 + 20 min z3·3 + 10 min z4·4
    expect(por["2026-10-18"]).toBeGreaterThan(0); // sem zonas: estimado pela FC
    expect(por["2026-10-21"]).toBe(0);
    expect(por["2026-10-05"]).toBe(0);
  });
});
