import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { getExercicio } from "./exercicios";
import { gerarCodigo, montarPlano, SESSOES, type Entrada } from "./montarTreino";

const base: Entrada = { obj: "recomp", tempo: 55, dor: {}, eq: {}, abaixo: [] };

describe("montarPlano", () => {
  it("só usa exercícios que existem no catálogo, com o mesmo grupo muscular", () => {
    for (const obj of ["recomp", "hiper", "forca"] as const) {
      const p = montarPlano({ ...base, obj, dor: { ombro: 2, joelho: 2, lombar: 2 }, eq: { Hoist: false } });
      for (const s of SESSOES) for (const l of p.sessoes[s].linhas) expect(getExercicio(l.id)?.grupoMuscular, l.id).toBe(l.grupo);
    }
  });

  it("respeita o tempo e mantém bisets recíprocos", () => {
    for (const tempo of [40, 55, 70]) {
      const p = montarPlano({ ...base, tempo, abaixo: ["Tríceps", "Quadríceps"] });
      for (const s of SESSOES) {
        const { linhas, min } = p.sessoes[s];
        expect(min).toBeLessThanOrEqual(tempo);
        expect(linhas.map((l) => l.ordem)).toEqual(linhas.map((_, i) => i + 1));
        for (const l of linhas) if (l.bisetCom) expect(linhas[l.bisetCom - 1].bisetCom).toBe(l.ordem);
      }
    }
  });

  it("dor moderada troca ou remove; dor forte avisa; dor leve só anota", () => {
    const leve = montarPlano({ ...base, dor: { cotovelo: 1 } });
    expect(leve.trocas).toEqual([]);
    expect(leve.sessoes.A.linhas.some((l) => l.notas.includes("Dor leve: começar leve (RIR 3)"))).toBe(true);
    const forte = montarPlano({ ...base, dor: { joelho: 3 } });
    expect(forte.avisos[0]).toMatch(/Joelho: dor forte/);
    expect(forte.sessoes.B.linhas.some((l) => l.id === "leg-press-45")).toBe(false);
    const semHoist = montarPlano({ ...base, obj: "forca", eq: { Hoist: false } });
    expect(semHoist.trocas.length).toBeGreaterThan(0);
  });

  it("reproduz o meso 4 já em produção (cotovelo e lombar leves, grupos abaixo da meta)", () => {
    const e: Entrada = { ...base, dor: { cotovelo: 1, lombar: 1 }, abaixo: ["Quadríceps", "Tríceps", "Posterior", "Glúteo", "Panturrilha"] };
    const corpo = (t: string) => t.slice(t.indexOf("export const MESO4")).trimEnd();
    const gerado = corpo(gerarCodigo(montarPlano(e), e));
    const atual = corpo(readFileSync(new URL("./programaMeso4.ts", import.meta.url), "utf8"));
    expect(gerado).toBe(atual);
  });
});
