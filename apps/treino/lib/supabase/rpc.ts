import { configSupabase } from "./config";

// Chama uma função RPC do Supabase pela REST API (sem dependência), enviando o segredo próprio
// (BIOFIT_DB_SECRET). O app usa a chave publicável, nunca a service role.
export async function rpc(nome: string, corpo: Record<string, unknown>): Promise<unknown> {
  const { url, chave, segredo } = configSupabase();
  const res = await fetch(`${url}/rest/v1/rpc/${nome}`, {
    method: "POST",
    headers: { apikey: chave, "Content-Type": "application/json" },
    body: JSON.stringify({ p_secret: segredo, ...corpo }),
    cache: "no-store",
  });
  if (!res.ok) throw Object.assign(new Error(`Supabase respondeu ${res.status} em ${nome}.`), { status: res.status });
  const texto = await res.text();
  return texto ? JSON.parse(texto) : null;
}
