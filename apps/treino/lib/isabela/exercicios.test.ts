import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { getExercicio, getSessaoCompleta, SESSOES, SLOTS } from "./exercicios";
import { parseFaixaReps } from "@/lib/progressao";
import { getStatusPrograma, proximaDaFila, sessaoSugerida, seriesDoDia } from "./program";

describe("plano", () => {
  it("tem 4 sessões e cada posição oferece pelo menos 2 exercícios (troca)", () => {
    expect(SESSOES).toEqual(["A", "B", "C", "D"]);
    for (const s of SLOTS) expect(s.opcoes.length, `${s.sessao}${s.ordem}`).toBeGreaterThanOrEqual(2);
  });

  it("não repete exercício dentro de uma posição nem na mesma sessão", () => {
    for (const s of SLOTS) expect(new Set(s.opcoes.map((o) => o.id)).size).toBe(s.opcoes.length);
    for (const t of SESSOES) {
      const padroes = SLOTS.filter((s) => s.sessao === t).map((s) => s.opcoes[0].id);
      expect(new Set(padroes).size).toBe(padroes.length);
    }
  });

  it("um mesmo id nunca muda de grupo muscular entre posições (histórico e relatório dependem disso)", () => {
    const grupoPorId = new Map<string, string>();
    for (const s of SLOTS) {
      for (const o of s.opcoes) {
        const antes = grupoPorId.get(o.id);
        if (antes) expect(antes, o.id).toBe(s.grupoMuscular);
        grupoPorId.set(o.id, s.grupoMuscular);
      }
    }
  });

  it("toda foto citada existe em public/exercicios", () => {
    for (const s of SLOTS) {
      for (const o of s.opcoes) {
        if (!o.imagem) continue;
        for (const i of [0, 1]) expect(existsSync(path.join(__dirname, "..", "..", "public", "exercicios", o.imagem, `${i}.jpg`)), `${o.id}/${i}`).toBe(true);
      }
    }
  });

  it("toda faixa de repetições é lida pela progressão de carga (ou é em segundos)", () => {
    for (const s of SLOTS) {
      for (const o of s.opcoes) {
        const reps = o.reps ?? s.reps;
        if (/\bs\b/.test(reps)) continue;
        expect(parseFaixaReps(reps), `${o.id}: ${reps}`).not.toBeNull();
      }
    }
  });

  it("nada de exercício que sobrecarrega a lombar", () => {
    const proibidos = /stiff|terra|good morning|romeno|rdl|curvada|barra nas costas|agachamento livre|extensora lombar/i;
    for (const s of SLOTS) for (const o of s.opcoes) expect(o.nome, o.nome).not.toMatch(proibidos);
  });
});

describe("troca de exercício", () => {
  const chave = (s: (typeof SLOTS)[number]) => `${s.sessao}${s.ordem}`;
  const posicao = (s: (typeof SLOTS)[number]) =>
    getSessaoCompleta(s.sessao, {}).findIndex((e) => e.slotKey === chave(s));
  // Primeira posição que oferece mais de uma opção.
  const slot = SLOTS.find((s) => s.opcoes.length >= 2)!;

  it("sem troca vale a primeira opção de cada posição, em ordem", () => {
    for (const t of SESSOES) {
      const ex = getSessaoCompleta(t);
      const esperados = SLOTS.filter((s) => s.sessao === t).sort((a, b) => a.ordem - b.ordem);
      expect(ex.map((e) => e.slotKey)).toEqual(esperados.map(chave));
      expect(ex.map((e) => e.id)).toEqual(esperados.map((s) => s.opcoes[0].id));
      expect(ex.every((e) => e.trocado === false)).toBe(true);
    }
  });

  it("a troca vale só para a posição e mantém a prescrição de séries", () => {
    const padrao = getSessaoCompleta(slot.sessao);
    const trocada = getSessaoCompleta(slot.sessao, { [chave(slot)]: slot.opcoes[1].id });
    const i = posicao(slot);
    expect(trocada[i]).toMatchObject({ id: slot.opcoes[1].id, trocado: true, series: padrao[i].series });
    expect(trocada.filter((_, j) => j !== i).map((e) => e.id)).toEqual(padrao.filter((_, j) => j !== i).map((e) => e.id));
    expect(trocada.filter((e) => e.trocado)).toHaveLength(1);
  });

  it("troca para um exercício que não é opção da posição é ignorada", () => {
    const alheio = SLOTS.flatMap((s) => s.opcoes).find((o) => !slot.opcoes.some((x) => x.id === o.id))!;
    const ex = getSessaoCompleta(slot.sessao, { [chave(slot)]: alheio.id })[posicao(slot)];
    expect(ex.id).toBe(slot.opcoes[0].id);
    expect(ex.trocado).toBe(false);
  });

  it("cada opção pode trazer a própria unidade de repetições (prancha em segundos)", () => {
    let comOverride = 0;
    for (const s of SLOTS) for (const o of s.opcoes) {
      const ex = getSessaoCompleta(s.sessao, { [chave(s)]: o.id })[posicao(s)];
      expect(ex.reps, o.id).toBe(o.reps ?? s.reps);
      if (o.reps && o.reps !== s.reps) comOverride++;
    }
    expect(comOverride).toBeGreaterThan(0); // o plano tem ao menos uma opção com unidade própria
  });

  it("o histórico resolve nome e grupo de qualquer opção, inclusive as que não são padrão", () => {
    for (const s of SLOTS) for (const o of s.opcoes) {
      expect(getExercicio(o.id), o.id).toMatchObject({ nome: o.nome, grupoMuscular: s.grupoMuscular });
    }
    expect(getExercicio("id-que-nao-existe")).toBeUndefined();
  });
});

describe("programa", () => {
  const sessao = (data: string, tipo: "A" | "B" | "C" | "D", fim = true) => ({ data, sessaoTipo: tipo, inicioISO: `${data}T09:00:00Z`, fimISO: fim ? `${data}T10:00:00Z` : null });

  it("fila A → B → C → D → A", () => {
    expect(proximaDaFila("A")).toBe("B");
    expect(proximaDaFila("D")).toBe("A");
  });

  it("começa no A e segue a fila a partir do último treino concluído", () => {
    expect(sessaoSugerida("2026-10-26", { log: [], sessoes: {} })).toBe("A");
    expect(sessaoSugerida("2026-10-27", { log: [], sessoes: { "2026-10-26": [sessao("2026-10-26", "A")] } })).toBe("B");
  });

  it("no mesmo dia continua na sessão que já começou", () => {
    expect(sessaoSugerida("2026-10-26", { log: [], sessoes: { "2026-10-26": [sessao("2026-10-26", "B", false)] } })).toBe("B");
  });

  it("séries registradas hoje sem apertar Iniciar mantêm a sessão (não pula para a próxima)", () => {
    const serie = { exercicioId: "leg-press-45", data: "2026-10-26", serieNumero: 1, cargaKg: 60, reps: 10, sessao: "A" as const, registradoEm: "2026-10-26T10:00:00Z" };
    expect(sessaoSugerida("2026-10-26", { log: [serie], sessoes: {} })).toBe("A");
    // no dia seguinte, aí sim, a próxima da fila
    expect(sessaoSugerida("2026-10-27", { log: [serie], sessoes: {} })).toBe("B");
  });

  it("retomada: os 4 primeiros treinos têm 2 séries por exercício", () => {
    expect(getStatusPrograma("2026-10-26", "A", { log: [], sessoes: {} }).retomada).toBe(true);
    expect(seriesDoDia(3, true)).toBe(2);
    expect(seriesDoDia(2, true)).toBe(2);
    expect(seriesDoDia(3, false)).toBe(3);
    const quatro = Object.fromEntries(["2026-10-19", "2026-10-20", "2026-10-22", "2026-10-23"].map((d, i) => [d, [sessao(d, (["A", "B", "C", "D"] as const)[i])]]));
    expect(getStatusPrograma("2026-10-26", "A", { log: [], sessoes: quatro }).retomada).toBe(false);
  });

  it("a sessão de hoje não entra na conta da retomada (o volume não muda no meio do treino)", () => {
    const quatro = Object.fromEntries(["2026-10-19", "2026-10-20", "2026-10-22", "2026-10-26"].map((d, i) => [d, [sessao(d, (["A", "B", "C", "D"] as const)[i])]]));
    expect(getStatusPrograma("2026-10-26", "D", { log: [], sessoes: quatro }).retomada).toBe(true);
  });
});
