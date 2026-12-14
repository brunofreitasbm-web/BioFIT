import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { COR_LARANJA, COR_PISTA } from "./tema";

const raiz = path.resolve(__dirname, "..");
const ler = (arquivo: string) => readFileSync(path.join(raiz, arquivo), "utf8");

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(" ");

function tokenDoTema(css: string, tema: string, token: string): string | undefined {
  const bloco = css.match(new RegExp(`:root\\[data-tema="${tema}"\\]\\s*\\{([^}]*)\\}`));
  return bloco?.[1].match(new RegExp(`${token}:\\s*([^;]+);`))?.[1].trim();
}

describe("cores do tema", () => {
  it("o manifest do app principal usa a cor do tema pista", () => {
    const m = JSON.parse(ler("public/manifest.webmanifest"));
    expect(m.theme_color).toBe(COR_PISTA);
    expect(m.background_color).toBe(COR_PISTA);
  });

  it("o manifest da Isabela usa a cor do tema laranja", () => {
    const m = JSON.parse(ler("public/isabela/manifest.webmanifest"));
    expect(m.theme_color).toBe(COR_LARANJA);
    expect(m.background_color).toBe(COR_LARANJA);
  });

  it("globals.css tem o fundo base de cada tema igual às constantes", () => {
    const css = ler("app/globals.css");
    expect(tokenDoTema(css, "pista", "--c-base-900")).toBe(rgb(COR_PISTA));
    expect(tokenDoTema(css, "laranja", "--c-base-900")).toBe(rgb(COR_LARANJA));
  });

  it("o layout raiz importa a cor do tema pista em vez de repetir o literal", () => {
    const layout = ler("app/layout.tsx");
    expect(layout).toContain("themeColor: COR_PISTA");
    expect(layout).not.toContain(COR_PISTA);
  });
});
