import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { DIAS_PAINEL } from "@/lib/servidor/config";
import { COLUNAS_DIARIO, COLUNAS_DIARIO_EXTRA, COLUNAS_TREINO, COLUNAS_TREINO_EXTRA } from "../garminTipos";

// Guardas entre TypeScript, migrations SQL e a edge function (deployada à parte).
const RAIZ = path.resolve(__dirname, "../../..");
const MIGRATIONS = path.join(RAIZ, "supabase/migrations");
const EDGE = path.resolve(RAIZ, "../../supabase/functions/biofit-garmin-ingest/index.ts");

const sql = fs.readdirSync(MIGRATIONS).filter((f) => f.endsWith(".sql")).sort().map((f) => [f, fs.readFileSync(path.join(MIGRATIONS, f), "utf8")] as const);
const edge = fs.readFileSync(EDGE, "utf8");

// Colunas por tabela: CREATE TABLE (corpo até `);`) e ALTER TABLE ... ADD COLUMN.
function colunasDasMigrations(tabela: string): Set<string> {
  const cols = new Set<string>();
  for (const [, texto] of sql) {
    const criar = new RegExp(`CREATE TABLE IF NOT EXISTS public\\.${tabela}\\s*\\(([\\s\\S]*?)\\n\\);`, "i").exec(texto);
    if (criar) {
      for (const l of criar[1].split("\n")) {
        const m = /^\s+([a-z_0-9]+)\s+(text|date|numeric|integer|bigint|smallint|boolean|real|double precision|jsonb|timestamptz)\b/i.exec(l);
        if (m) cols.add(m[1]);
      }
    }
    const alter = new RegExp(`ALTER TABLE public\\.${tabela}\\s+([\\s\\S]*?);`, "gi");
    for (const a of texto.matchAll(alter)) {
      for (const m of a[1].matchAll(/ADD COLUMN IF NOT EXISTS\s+([a-z_0-9]+)/gi)) cols.add(m[1]);
    }
  }
  return cols;
}

// Chaves do objeto literal montado para cada tabela na edge function.
function colunasDaEdge(inicio: string, fim: string): string[] {
  const a = edge.indexOf(inicio);
  const b = edge.indexOf(fim, a);
  expect(a).toBeGreaterThan(-1);
  expect(b).toBeGreaterThan(a);
  return [...edge.slice(a, b).matchAll(/^\s{6}([a-z_0-9]+):/gm)].map((m) => m[1]);
}

describe("colunas Garmin: edge function x migrations x tipos TS", () => {
  const diario = colunasDasMigrations("biofit_garmin_diario");
  const treino = colunasDasMigrations("biofit_garmin_treino");
  const intraday = colunasDasMigrations("biofit_garmin_intraday");

  it("o parser das migrations enxerga as tabelas", () => {
    expect(diario.has("vfc_noturna_ms") && diario.has("andares")).toBe(true);
    expect(treino.has("garmin_activity_id") && treino.has("potencia_media")).toBe(true);
    expect(intraday.has("pontos")).toBe(true);
  });

  it("toda coluna que a edge function escreve existe nas migrations", () => {
    const d = colunasDaEdge("const linhasDiario", "const linhasTreino");
    const t = colunasDaEdge("const linhasTreino", "const TIPOS_INTRADAY");
    const i = colunasDaEdge("const linhasIntraday", "const sb = ");
    expect(d.length).toBeGreaterThan(20);
    expect(t.length).toBeGreaterThan(10);
    expect(i.length).toBeGreaterThan(3);
    expect(d.filter((c) => !diario.has(c))).toEqual([]);
    expect(t.filter((c) => !treino.has(c))).toEqual([]);
    expect(i.filter((c) => !intraday.has(c))).toEqual([]);
  });

  it("toda chave de LinhaDiario/LinhaTreino (e extras) é coluna das migrations e é escrita pela edge function", () => {
    const d = colunasDaEdge("const linhasDiario", "const linhasTreino");
    const t = colunasDaEdge("const linhasTreino", "const TIPOS_INTRADAY");
    for (const c of [...COLUNAS_DIARIO, ...COLUNAS_DIARIO_EXTRA]) {
      expect(diario.has(c), `diario.${c} fora das migrations`).toBe(true);
      expect(d, `diario.${c} não é gravada pela edge function`).toContain(c);
    }
    for (const c of [...COLUNAS_TREINO, ...COLUNAS_TREINO_EXTRA]) {
      expect(treino.has(c), `treino.${c} fora das migrations`).toBe(true);
      expect(t, `treino.${c} não é gravada pela edge function`).toContain(c);
    }
  });
});

describe("limite de linhas (400)", () => {
  it("DIAS_PAINEL, MAX_LINHAS da edge function e literais das migrations 0004/0007 coincidem", () => {
    const edgeMax = Number(/const MAX_LINHAS = (\d+);/.exec(edge)?.[1]);
    const sqlDe = (prefixo: string) => sql.find(([f]) => f.startsWith(prefixo))![1];
    const m0004 = [...sqlDe("0004").matchAll(/jsonb_array_length\(p_\w+\) > (\d+)/g)].map((m) => Number(m[1]));
    const m0007 = Number(/p_fim - p_inicio > (\d+)/.exec(sqlDe("0007"))?.[1]);
    expect(m0004.length).toBe(2);
    expect(edgeMax).toBe(DIAS_PAINEL);
    expect(m0007).toBe(DIAS_PAINEL);
    expect(m0004).toEqual([DIAS_PAINEL, DIAS_PAINEL]);
  });
});
