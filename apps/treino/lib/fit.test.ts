import { describe, expect, it } from "vitest";
import { categoriaFit, crc16, gerarFit } from "./fit";

const sessao = {
  inicio: new Date("2026-10-19T20:00:00Z"),
  fim: new Date("2026-10-19T21:00:00Z"),
  series: [
    { nomeExercicio: "Supino reto", cargaKg: 42.5, reps: 8, fim: new Date("2026-10-19T20:05:00Z") },
    { nomeExercicio: "Supino reto", cargaKg: 42.5, reps: 7, fim: new Date("2026-10-19T20:09:00Z") },
    { nomeExercicio: "Barra livre", cargaKg: null, reps: null, fim: new Date("2026-10-19T20:15:00Z") },
  ],
};

// Leitor mínimo do formato FIT (registros de definição + dados, little endian), independente do
// gerador: valida o arquivo pelo que um leitor real enxergaria, não por posições fixas.
function lerFit(fit: Uint8Array) {
  const dv = new DataView(fit.buffer, fit.byteOffset, fit.byteLength);
  const defs = new Map<number, { global: number; campos: { num: number; tam: number }[] }>();
  const msgs: { global: number; campos: Record<number, number> }[] = [];
  let p = dv.getUint8(0);
  const fimDados = 14 + dv.getUint32(4, true);
  while (p < fimDados) {
    const h = dv.getUint8(p++);
    if (h & 0x40) {
      p += 2; // reservado + arquitetura
      const global = dv.getUint16(p, true);
      p += 2;
      const n = dv.getUint8(p++);
      const campos = Array.from({ length: n }, () => {
        const c = { num: dv.getUint8(p), tam: dv.getUint8(p + 1) };
        p += 3;
        return c;
      });
      defs.set(h & 0x0f, { global, campos });
    } else {
      const def = defs.get(h & 0x0f)!;
      const campos: Record<number, number> = {};
      for (const c of def.campos) {
        campos[c.num] = c.tam === 1 ? dv.getUint8(p) : c.tam === 2 ? dv.getUint16(p, true) : dv.getUint32(p, true);
        p += c.tam;
      }
      msgs.push({ global: def.global, campos });
    }
  }
  return { msgs, fimDados };
}

const MSG_SET = 225;
const INVALIDO_U16 = 0xffff;

describe("crc16", () => {
  it("bate com o vetor padrão CRC-16/ARC (o CRC do FIT) para '123456789'", () => {
    expect(crc16(new TextEncoder().encode("123456789"))).toBe(0xbb3d);
  });

  it("é incremental: continuar do CRC anterior equivale a calcular tudo de uma vez", () => {
    const b = new TextEncoder().encode("123456789");
    expect(crc16(b.slice(4), crc16(b.slice(0, 4)))).toBe(0xbb3d);
  });
});

describe("gerarFit", () => {
  const fit = gerarFit(sessao);
  const dv = new DataView(fit.buffer);

  it("tem cabeçalho .FIT com tamanho dos dados e CRC corretos", () => {
    expect(String.fromCharCode(...fit.slice(8, 12))).toBe(".FIT");
    expect(dv.getUint32(4, true)).toBe(fit.length - fit[0] - 2);
    expect(dv.getUint16(12, true)).toBe(crc16(fit.slice(0, 12)));
  });

  it("o CRC final cobre o arquivo todo", () => {
    expect(dv.getUint16(fit.length - 2, true)).toBe(crc16(fit.slice(0, fit.length - 2)));
  });

  it("o CRC final muda quando o conteúdo muda", () => {
    const outro = gerarFit({ ...sessao, series: [{ ...sessao.series[0], reps: 9 }] });
    expect(new DataView(outro.buffer).getUint16(outro.length - 2, true)).not.toBe(dv.getUint16(fit.length - 2, true));
  });

  it("grava uma mensagem set por série, com reps, carga (×16) e ausentes inválidos", () => {
    const sets = lerFit(fit).msgs.filter((m) => m.global === MSG_SET);
    expect(sets).toHaveLength(3);
    expect(sets.map((s) => s.campos[3])).toEqual([8, 7, INVALIDO_U16]);
    expect(sets.map((s) => s.campos[4])).toEqual([680, 680, INVALIDO_U16]); // 42,5 kg × 16
    expect(sets.map((s) => s.campos[7])).toEqual([categoriaFit("Supino reto"), categoriaFit("Supino reto"), 65534]);
  });

  it("ordena as séries pelo horário de registro, mesmo recebidas fora de ordem", () => {
    const [a, b, c] = sessao.series;
    const sets = lerFit(gerarFit({ ...sessao, series: [c, a, b] })).msgs.filter((m) => m.global === MSG_SET);
    expect(sets.map((s) => s.campos[3])).toEqual([8, 7, INVALIDO_U16]);
    expect(sets.map((s) => s.campos[10])).toEqual([0, 1, 2]); // message_index
  });

  it("o fim nunca fica antes da última série", () => {
    const tarde = { ...sessao, fim: new Date("2026-10-19T20:01:00Z") };
    const { msgs } = lerFit(gerarFit(tarde));
    const ultimoSet = Math.max(...msgs.filter((m) => m.global === MSG_SET).map((m) => m.campos[253]));
    const fechamento = msgs.filter((m) => m.global === 18).map((m) => m.campos[253]); // session
    expect(fechamento).toHaveLength(1);
    const maxTs = fechamento[0];
    expect(maxTs).toBeGreaterThanOrEqual(ultimoSet);
  });
});

describe("categoriaFit", () => {
  it("mapeia nomes conhecidos e cai em desconhecido", () => {
    expect(categoriaFit("Supino inclinado")).toBe(0);
    expect(categoriaFit("Agachamento hack")).toBe(27);
    expect(categoriaFit("Exercício inventado")).toBe(65534);
  });
});
