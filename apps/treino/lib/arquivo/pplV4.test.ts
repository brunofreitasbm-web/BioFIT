import { afterEach, describe, expect, it, vi } from "vitest";
import * as dados from "@/lib/dados";
import { migrarParaMeso1 } from "@/lib/storage";
import { CHAVES_STORAGE_PPL_V4 } from "./pplV4";

const KEYS_DO_APP = Object.entries(dados)
  .filter(([nome, valor]) => nome.startsWith("KEY_") && typeof valor === "string")
  .map(([, valor]) => valor as string);

function storageFalso(inicial: Record<string, string>) {
  const mapa = new Map(Object.entries(inicial));
  return {
    mapa,
    get length() {
      return mapa.size;
    },
    key: (i: number) => [...mapa.keys()][i] ?? null,
    getItem: (k: string) => mapa.get(k) ?? null,
    setItem: (k: string, v: string) => void mapa.set(k, v),
    removeItem: (k: string) => void mapa.delete(k),
  };
}

describe("chaves do PPL v4", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("ficam no namespace treino: e nenhuma é uma chave que o app usa hoje", () => {
    expect(KEYS_DO_APP.length).toBeGreaterThan(5);
    for (const k of CHAVES_STORAGE_PPL_V4) {
      expect(k.startsWith(dados.PREFIXO_TREINO), k).toBe(true);
      expect(KEYS_DO_APP, k).not.toContain(k);
    }
  });

  it("a migração apaga só as chaves do PPL e preserva as escolhas do dia", () => {
    const escolhas = JSON.stringify({ "2026-01-01": { sessao: "A" } });
    const ls = storageFalso({
      [CHAVES_STORAGE_PPL_V4[0]]: "x",
      [CHAVES_STORAGE_PPL_V4[1]]: "y",
      [dados.KEY_ESCOLHAS]: escolhas,
    });
    vi.stubGlobal("window", { localStorage: ls });

    migrarParaMeso1("2026-02-02");

    expect(ls.getItem(dados.KEY_ESCOLHAS)).toBe(escolhas);
    for (const k of CHAVES_STORAGE_PPL_V4) expect(ls.getItem(k)).toBeNull();
    const arquivo = JSON.parse(ls.getItem(dados.KEY_ARQUIVO_PPL)!);
    expect(Object.keys(arquivo.chaves)).toContain(CHAVES_STORAGE_PPL_V4[0]);
    expect(ls.getItem(dados.KEY_INICIO)).toBe("2026-02-02");
  });
});
