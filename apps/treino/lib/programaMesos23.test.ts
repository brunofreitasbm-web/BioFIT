import { describe, expect, it } from "vitest";
import { getExercicio, getSessaoCompleta, SESSOES } from "./exercicios";

const mesos = [2, 3] as const;

describe("mesos 2 e 3", () => {
  it("ids de exercícios que saíram do programa continuam resolvendo para o histórico", () => {
    expect(getExercicio("triceps-frances-halter")?.grupoMuscular).toBe("Tríceps");
    for (const id of ["supino-reto-halteres", "supino-inclinado-halteres"]) {
      expect(getExercicio(id)?.grupoMuscular).toBe("Peito");
      expect(getExercicio(id)?.secundarios).toBeDefined();
    }
  });

  it("cada exercício tem nome próprio e o catálogo concorda com o grupo muscular do programa", () => {
    // Um id reaproveitado do meso 1 com outro grupo bagunçaria o volume por grupo do histórico.
    for (const meso of mesos) for (const s of SESSOES) for (const e of getSessaoCompleta(s, meso)) {
      expect(e.nome.trim(), e.id).not.toBe("");
      expect(e.nome, e.id).not.toBe(e.id);
      expect(getExercicio(e.id)?.grupoMuscular, e.id).toBe(e.grupoMuscular);
      expect(getExercicio(e.id)?.nome, e.id).toBe(e.nome);
    }
  });

  it("mesmo id nunca aparece com grupos musculares diferentes entre sessões e mesos", () => {
    const grupos = new Map<string, Set<string>>();
    for (const meso of [1, 2, 3, 4]) for (const s of SESSOES) for (const e of getSessaoCompleta(s, meso)) {
      grupos.set(e.id, (grupos.get(e.id) ?? new Set()).add(e.grupoMuscular));
    }
    for (const [id, g] of grupos) expect(Array.from(g), id).toHaveLength(1);
  });

  it("cada sessão tem exercícios, sem id repetido, séries e reps preenchidas", () => {
    for (const meso of mesos) for (const s of SESSOES) {
      const ex = getSessaoCompleta(s, meso);
      expect(ex.length).toBeGreaterThan(0);
      expect(new Set(ex.map((e) => e.id)).size).toBe(ex.length);
      for (const e of ex) {
        expect(e.series, e.id).toBeGreaterThan(0);
        expect(e.reps, e.id).not.toBe("");
      }
    }
  });

  it("posições numeradas de 1 em sequência; bisets recíprocos, dentro da sessão e nunca consigo mesmo", () => {
    for (const meso of mesos) for (const s of SESSOES) {
      const ex = getSessaoCompleta(s, meso);
      expect(ex.map((e) => e.ordem)).toEqual(ex.map((_, i) => i + 1));
      for (const e of ex) {
        if (!e.bisetCom) continue;
        const par = ex[e.bisetCom - 1];
        expect(par, `${e.id} aponta para posição fora da sessão`).toBeDefined();
        expect(par.bisetCom, e.id).toBe(e.ordem);
        expect(e.bisetCom).not.toBe(e.ordem);
      }
    }
  });

  it("nenhum exercício dos mesos 2 e 3 pede teste de falha", () => {
    for (const meso of mesos) for (const s of SESSOES) for (const e of getSessaoCompleta(s, meso)) expect(e.testeFalha, e.id).toBe(false);
  });
});

describe("alternância dos demais mesos", () => {
  const ids = (meso: number) => SESSOES.map((s) => getSessaoCompleta(s, meso).map((e) => e.id));

  it("mesos ímpares repetem a variação do meso 1 e os pares repetem a do meso 4", () => {
    expect(ids(5)).toEqual(ids(1));
    expect(ids(7)).toEqual(ids(1));
    expect(ids(6)).toEqual(ids(4));
  });

  it("meso 4 não é igual ao meso 1: a alternância de fato troca exercícios", () => {
    expect(ids(4)).not.toEqual(ids(1));
  });
});
