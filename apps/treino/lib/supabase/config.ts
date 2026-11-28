// Configuração do acesso ao Supabase (RPC com segredo próprio).
// As variáveis são lidas na hora do uso, não na importação: os testes as trocam por teste.

interface ConfigSupabase {
  url: string;
  chave: string;
  segredo: string;
}

function lerConfig(): ConfigSupabase | null {
  const url = process.env.SUPABASE_URL;
  const chave = process.env.SUPABASE_ANON_KEY;
  const segredo = process.env.BIOFIT_DB_SECRET;
  return url && chave && segredo ? { url: url.replace(/\/$/, ""), chave, segredo } : null;
}

export function supabaseConfigurado(): boolean {
  return lerConfig() !== null;
}

export function configSupabase(): ConfigSupabase {
  const c = lerConfig();
  if (!c) throw new Error("Servidor sem SUPABASE_URL / SUPABASE_ANON_KEY / BIOFIT_DB_SECRET.");
  return c;
}
