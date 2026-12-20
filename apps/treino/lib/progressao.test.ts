import { describe, expect, it } from "vitest";
import { parseFaixaReps, sugerirProximaCarga } from "./progressao";
import type { SerieRegistrada } from "./tipos";

const exec = (...pares: [number, number][]): SerieRegistrada[] =>
  pares.map(([cargaKg, reps], i) => ({ exercicioId: "x", data: "2026-10-20", serieNumero: i + 1, cargaKg, reps, registradoEm: "2026-10-20T10:00:00Z" }));
const superior = { inferior: false, assistencia: false };
const inferior = { inferior: true, assistencia: false };
const graviton = { inferior: false, assistencia: true };

describe("parseFaixaReps", () => {
  it("lê faixa, número único e rejeita faixas em segundos ou texto", () => {
    expect(parseFaixaReps("6-9")).toEqual({ min: 6, max: 9 });
    expect(parseFaixaReps(" 8 - 12 ")).toEqual({ min: 8, max: 12 });
    expect(parseFaixaReps("12")).toEqual({ min: 12, max: 12 });
    expect(parseFaixaReps("30-45 s/lado")).toBeNull();
    expect(parseFaixaReps("até a falha")).toBeNull();
  });
});

describe("sugerirProximaCarga", () => {
  it("sem histórico utilizável ou sem faixa numérica não sugere", () => {
    expect(sugerirProximaCarga("6-9", [], [], superior)).toBeNull();
    expect(sugerirProximaCarga("6-9", exec([0, 8]), [], superior)).toBeNull();
    expect(sugerirProximaCarga("30-45 s/lado", exec([20, 40]), [], superior)).toBeNull();
  });

  it("dentro da faixa: mesma carga, +1 rep sobre a série mais fraca", () => {
    const s = sugerirProximaCarga("6-9", exec([40, 8], [40, 7], [40, 7]), [], superior)!;
    expect(s).toMatchObject({ cargaKg: 40, repsAlvo: "8+", repsPreencher: 8 });
  });

  it("todas as séries no topo: sobe a carga no superior e volta ao piso da faixa", () => {
    const s = sugerirProximaCarga("6-9", exec([40, 9], [40, 9], [40, 10]), [], superior)!;
    expect(s.cargaKg).toBeGreaterThan(40);
    expect(s.cargaKg).toBe(42.5);
    expect(s).toMatchObject({ repsAlvo: "6+", repsPreencher: 6 });
  });

  it("região protegida: bateu o topo, mantém a carga; abaixo do piso ainda alivia", () => {
    const protegido = { ...superior, semSubirCarga: true };
    expect(sugerirProximaCarga("6-9", exec([40, 9], [40, 9], [40, 10]), [], protegido)).toMatchObject({ cargaKg: 40, repsPreencher: 9 });
    expect(sugerirProximaCarga("6-9", exec([40, 5]), exec([40, 5]), protegido)!.cargaKg).toBeLessThan(40);
  });

  it("uma série abaixo do topo impede subir a carga", () => {
    expect(sugerirProximaCarga("6-9", exec([40, 9], [40, 9], [40, 8]), [], superior)!.cargaKg).toBe(40);
  });

  it("no inferior o aumento é proporcional à carga, e nunca menor que o mínimo", () => {
    expect(sugerirProximaCarga("8-12", exec([100, 12], [100, 12]), [], inferior)!.cargaKg).toBe(105);
    expect(sugerirProximaCarga("8-12", exec([4, 12], [4, 12]), [], inferior)!.cargaKg).toBe(4.5);
  });

  it("usa a carga mais pesada do dia como referência", () => {
    // Aquecimento leve não deve ditar a progressão.
    const s = sugerirProximaCarga("6-9", exec([20, 12], [40, 9], [40, 9]), [], superior)!;
    expect(s.cargaKg).toBe(42.5);
  });

  it("abaixo do piso: repete a carga; 2 exposições seguidas abaixo na mesma carga: alivia", () => {
    const hoje = exec([40, 5], [40, 6]);
    expect(sugerirProximaCarga("6-9", hoje, [], superior)).toMatchObject({ cargaKg: 40, repsPreencher: 6 });
    expect(sugerirProximaCarga("6-9", hoje, exec([40, 4]), superior)!.cargaKg).toBeLessThan(40);
    expect(sugerirProximaCarga("6-9", hoje, exec([40, 4]), superior)!.cargaKg).toBe(38);
    // Se a exposição anterior foi em outra carga, não conta como "seguida" na mesma carga.
    expect(sugerirProximaCarga("6-9", hoje, exec([35, 4]), superior)!.cargaKg).toBe(40);
  });

  it("deload reduz a carga e aponta para o piso da faixa", () => {
    const s = sugerirProximaCarga("6-9", exec([60, 9]), [], superior, true)!;
    expect(s.cargaKg).toBe(54);
    expect(s.repsPreencher).toBe(6);
  });

  it("assistência (Graviton): progredir é diminuir o número", () => {
    const topo = exec([40, 8], [40, 8]);
    expect(sugerirProximaCarga("5-8", topo, [], graviton)!.cargaKg).toBe(37.5);
    // A referência é a menor assistência do dia.
    expect(sugerirProximaCarga("5-8", exec([50, 8], [40, 8], [40, 8]), [], graviton)!.cargaKg).toBe(37.5);
    expect(sugerirProximaCarga("5-8", exec([2, 8]), [], graviton)!.cargaKg).toBe(0); // não fica negativo
    expect(sugerirProximaCarga("5-8", exec([40, 5], [40, 6]), [], graviton)!.cargaKg).toBe(40);
    // Deload no Graviton aumenta a assistência.
    expect(sugerirProximaCarga("5-8", exec([40, 8]), [], graviton, true)!.cargaKg).toBeGreaterThan(40);
  });
});
