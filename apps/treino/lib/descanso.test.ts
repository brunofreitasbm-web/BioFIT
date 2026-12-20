import { describe, expect, it } from "vitest";
import { alvoDeEsforco, RIR_COMPOSTO, RIR_DELOAD, RIR_ISOLADO, RIR_PROTECAO, statusDescansoPorSessao } from "./descanso";
import type { StatusPrograma } from "./program";
import type { ExercicioEfetivo, SerieRegistrada } from "./tipos";

const serie = (exercicioId: string, data: string, cargaKg: number | null = 40, reps: number | null = 8): SerieRegistrada => ({
  exercicioId, data, serieNumero: 1, cargaKg, reps, registradoEm: `${data}T10:00:00Z`,
});

describe("statusDescansoPorSessao", () => {
  const HOJE = "2026-10-24";
  // Sessão A treina Peito (supino-inclinado-maquina) entre outros grupos.
  const peito = (log: SerieRegistrada[]) => statusDescansoPorSessao("A", HOJE, log).find((g) => g.grupo === "Peito")!;

  it("sem histórico do grupo: sem última data e fora de recuperação", () => {
    expect(peito([])).toEqual({ grupo: "Peito", ultimaData: null, diasDesdeUltimo: null, emRecuperacao: false });
  });

  it("treinado ontem está em recuperação; antes de ontem já liberou", () => {
    expect(peito([serie("supino-inclinado-maquina", "2026-10-23")])).toMatchObject({ ultimaData: "2026-10-23", diasDesdeUltimo: 1, emRecuperacao: true });
    expect(peito([serie("supino-inclinado-maquina", "2026-10-22")])).toMatchObject({ diasDesdeUltimo: 2, emRecuperacao: false });
  });

  it("vale o treino mais recente do grupo, vindo de qualquer exercício dele", () => {
    const log = [serie("supino-inclinado-maquina", "2026-10-10"), serie("supino-maquina-convergente", "2026-10-23")];
    expect(peito(log).ultimaData).toBe("2026-10-23");
  });

  it("ignora o dia de hoje, séries vazias e exercícios de outro grupo", () => {
    const log = [
      serie("supino-inclinado-maquina", HOJE),
      serie("supino-inclinado-maquina", "2026-10-23", null, null),
      serie("puxada-frente-pronada", "2026-10-23"), // Costas
    ];
    expect(peito(log)).toMatchObject({ ultimaData: null, emRecuperacao: false });
  });
});

describe("alvoDeEsforco", () => {
  const status = (o: Partial<StatusPrograma>): StatusPrograma => ({ totalConcluidas: 0, meso: 2, rodada: 2, isDeload: false, concluidasNaRodada: 0, ...o });
  const ex = (o: Partial<ExercicioEfetivo>) => ({ composto: false, testeFalha: false, ...o }) as ExercicioEfetivo;

  it("deload: longe da falha, mesmo na rodada 1 com teste de falha", () => {
    expect(alvoDeEsforco(ex({ composto: true, testeFalha: true }), status({ isDeload: true, rodada: 5 }))).toMatchObject({ rirAlvo: RIR_DELOAD, testeFalha: false });
  });

  it("rodada 1 com teste de falha pede a calibração; nas outras rodadas não", () => {
    expect(alvoDeEsforco(ex({ testeFalha: true }), status({ rodada: 1 })).testeFalha).toBe(true);
    expect(alvoDeEsforco(ex({ testeFalha: true, composto: true }), status({ rodada: 2 }))).toMatchObject({ testeFalha: false, rirAlvo: RIR_COMPOSTO });
    expect(alvoDeEsforco(ex({ testeFalha: false }), status({ rodada: 1 })).testeFalha).toBe(false);
  });

  it("compostos param mais longe da falha que isolados", () => {
    expect(alvoDeEsforco(ex({ composto: true }), status({})).rirAlvo).toBe(RIR_COMPOSTO);
    expect(alvoDeEsforco(ex({ composto: false }), status({})).rirAlvo).toBe(RIR_ISOLADO);
    expect(RIR_COMPOSTO).not.toBe(RIR_ISOLADO);
  });

  it("meso 4 (recomposição): RIR por rodada, igual para compostos e isolados", () => {
    expect([1, 2, 3, 4].map((rodada) => alvoDeEsforco(ex({ composto: true }), status({ meso: 4, rodada })).rirAlvo)).toEqual(["3", "2", "1-2", "1"]);
    expect(alvoDeEsforco(ex({ composto: false }), status({ meso: 4, rodada: 4 })).rirAlvo).toBe("1");
    expect(alvoDeEsforco(ex({}), status({ meso: 4, rodada: 5, isDeload: true })).rirAlvo).toBe(RIR_DELOAD);
  });

  it("região protegida: RIR 3 em qualquer rodada fora do deload", () => {
    for (const rodada of [1, 3, 4]) {
      const a = alvoDeEsforco(ex({ protecao: "cotovelo", testeFalha: true }), status({ meso: 4, rodada }));
      expect(a).toMatchObject({ rirAlvo: RIR_PROTECAO, testeFalha: false });
      expect(a.label).toMatch(/Cotovelo protegido/);
    }
    expect(alvoDeEsforco(ex({ protecao: "cotovelo" }), status({ isDeload: true, rodada: 5 })).rirAlvo).toBe(RIR_DELOAD);
  });
});
