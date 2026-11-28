import { describe, expect, it } from "vitest";
import { CENTRO, caminhoFechado, contorno, pontosFrontal } from "./contornoCorpo";

describe("caminhoFechado", () => {
  const quadrado = [[10, 10], [50, 10], [50, 50], [10, 50]] as const;

  it("começa no primeiro ponto com a tangente de Catmull-Rom e fecha o caminho", () => {
    // Tangentes de Catmull-Rom calculadas à mão para o primeiro segmento do quadrado:
    // c1 = P1 + (P2 - P0)/6, c2 = P2 - (P3 - P1)/6.
    const d = caminhoFechado(quadrado);
    expect(d.startsWith("M10,10C16.67,3.33 43.33,3.33 50,10")).toBe(true);
    expect(d.endsWith("Z")).toBe(true);
  });

  it("passa por todos os pontos, na ordem, voltando ao primeiro", () => {
    const destinos = Array.from(caminhoFechado(quadrado).matchAll(/ (-?[\d.]+),(-?[\d.]+)(?=C|Z)/g), (m) => [Number(m[1]), Number(m[2])]);
    expect(destinos).toEqual([[50, 10], [50, 50], [10, 50], [10, 10]]);
  });
});

describe("contorno", () => {
  it("frontal: cada ponto tem o espelho em torno do eixo central, na mesma altura", () => {
    const lista = pontosFrontal();
    for (const [x, y] of lista) {
      expect(lista.some(([x2, y2]) => Math.abs(x2 - (2 * CENTRO - x)) < 1e-9 && y2 === y)).toBe(true);
    }
  });

  it("as duas vistas geram um caminho fechado", () => {
    for (const vista of ["frontal", "perfil"] as const) {
      const d = contorno(vista);
      expect(d).toMatch(/^M[\d.]+,[\d.]+C.*Z$/);
    }
  });

  it("frontal e perfil são desenhos diferentes", () => {
    expect(contorno("frontal")).not.toBe(contorno("perfil"));
  });
});
