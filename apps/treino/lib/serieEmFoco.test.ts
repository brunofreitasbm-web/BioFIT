import { describe, expect, it } from "vitest";
import { ajustar, desfazerRegistro, entradaValida, proximaSerie, valoresIniciais } from "./serieEmFoco";
import type { SerieRegistrada } from "./tipos";

const serie = (serieNumero: number, cargaKg: number | null, reps: number | null): SerieRegistrada => ({
  exercicioId: "x",
  sessao: "A",
  data: "2026-10-28",
  serieNumero,
  cargaKg,
  reps,
  rir: null,
  registradoEm: "2026-10-28T10:00:00.000Z",
});

describe("proximaSerie", () => {
  it("devolve a primeira série sem registro", () => {
    expect(proximaSerie([], 3)).toBe(1);
    expect(proximaSerie([serie(1, 40, 10), serie(2, 40, 10)], 3)).toBe(3);
  });

  it("série existente mas vazia conta como pendente", () => {
    expect(proximaSerie([serie(1, 40, 10), serie(2, null, null)], 3)).toBe(2);
  });

  it("null quando todas estão feitas", () => {
    expect(proximaSerie([serie(1, 40, 10), serie(2, 40, 9)], 2)).toBeNull();
  });
});

describe("valoresIniciais", () => {
  it("repete a série anterior de hoje", () => {
    expect(valoresIniciais(2, [serie(1, 42.5, 9)], [], { cargaKg: 40, repsPreencher: 8 }, 30)).toEqual({ kg: "42.5", reps: "9" });
  });

  it("1ª série usa a sugestão; sem ela, carga inicial e reps da última vez", () => {
    expect(valoresIniciais(1, [], [], { cargaKg: 40, repsPreencher: 8 }, 30)).toEqual({ kg: "40", reps: "8" });
    expect(valoresIniciais(1, [], [serie(1, 38, 11)], null, 30)).toEqual({ kg: "30", reps: "11" });
  });

  it("sem nenhum dado abre vazio", () => {
    expect(valoresIniciais(1, [], [], null, null)).toEqual({ kg: "", reps: "" });
  });
});

describe("ajustar", () => {
  it("soma o passo e não passa do mínimo", () => {
    expect(ajustar("40", 2.5)).toBe("42.5");
    expect(ajustar("1", -2.5)).toBe("0");
    expect(ajustar("", 1)).toBe("1");
    expect(ajustar("40,5", 2)).toBe("42.5");
  });
});

describe("entradaValida", () => {
  it("exige reps positivas", () => {
    expect(entradaValida("60", "", false)).toBe(false);
    expect(entradaValida("60", "0", false)).toBe(false);
    expect(entradaValida("60", "abc", false)).toBe(false);
    expect(entradaValida("60", "10", false)).toBe(true);
  });

  it("exige carga positiva, exceto em peso corporal (vazio ou zero vale)", () => {
    expect(entradaValida("", "10", false)).toBe(false);
    expect(entradaValida("0", "10", false)).toBe(false);
    expect(entradaValida("", "10", true)).toBe(true);
    expect(entradaValida("0", "10", true)).toBe(true);
    expect(entradaValida("-5", "10", true)).toBe(false);
  });
});

describe("desfazerRegistro", () => {
  const nova = { exercicioId: "supino", data: "2026-10-20", serieNumero: 2, cargaKg: 50, reps: 8, rir: 1, registradoEm: "2026-10-20T10:00:00.000Z" } as SerieRegistrada;

  it("sem registro anterior, a série volta a ficar vazia e deixa de contar como feita", () => {
    const r = desfazerRegistro(nova, undefined);
    expect(r).toMatchObject({ serieNumero: 2, cargaKg: null, reps: null, rir: null });
    expect(proximaSerie([r], 2)).toBe(1);
  });

  it("com registro anterior (série editada), devolve o que havia antes", () => {
    const antes = { ...nova, cargaKg: 47.5, reps: 9, rir: null, registradoEm: "2026-10-20T09:00:00.000Z" } as SerieRegistrada;
    expect(desfazerRegistro(nova, antes)).toEqual(antes);
  });
});
