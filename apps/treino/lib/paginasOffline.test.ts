import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// public/sw.js guarda o HTML de PAGINAS para abrir sem rede. Toda página estática de app/ precisa
// estar lá ou na lista de exclusões intencionais abaixo.
const RAIZ = path.resolve(__dirname, "..");
const APP = path.join(RAIZ, "app");

const EXCLUIDAS: Record<string, string> = {
  "/coach": "depende da IA (rede)",
  "/painel": "depende do Supabase (rede)",
};

function rotasEstaticas(dir = APP, prefixo = ""): string[] {
  const rotas: string[] = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!e.isDirectory() || e.name === "api") continue;
    const sub = `${prefixo}/${e.name}`;
    if (/[[(]/.test(e.name)) continue; // dinâmica ([id]) ou grupo
    if (fs.existsSync(path.join(dir, e.name, "page.tsx"))) rotas.push(sub);
    rotas.push(...rotasEstaticas(path.join(dir, e.name), sub));
  }
  return prefixo === "" && fs.existsSync(path.join(APP, "page.tsx")) ? ["/", ...rotas] : rotas;
}

function paginasDoSw(): string[] {
  const sw = fs.readFileSync(path.join(RAIZ, "public/sw.js"), "utf8");
  const lista = /const PAGINAS = \[([^\]]*)\]/.exec(sw)?.[1] ?? "";
  return [...lista.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
}

describe("service worker x páginas do app", () => {
  const paginas = paginasDoSw();
  const rotas = rotasEstaticas();

  it("toda página estática está em PAGINAS ou na lista de exclusões", () => {
    expect(rotas.length).toBeGreaterThan(5);
    expect(rotas.filter((r) => !paginas.includes(r) && !(r in EXCLUIDAS))).toEqual([]);
  });

  it("PAGINAS só lista rotas que existem, e as exclusões não estão em PAGINAS", () => {
    expect(paginas.filter((p) => !rotas.includes(p))).toEqual([]);
    expect(Object.keys(EXCLUIDAS).filter((r) => paginas.includes(r) || !rotas.includes(r))).toEqual([]);
  });
});
