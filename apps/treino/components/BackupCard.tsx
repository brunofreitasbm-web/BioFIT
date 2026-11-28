"use client";

import { useEffect, useState } from "react";
import { Download, RefreshCw, Watch } from "lucide-react";
import { ICON } from "@/lib/icones";
import { fitDaSessao, sessoesExportaveis, type SessaoExportavel } from "@/lib/exportarFit";
import { exportarTudo, getHistorico, importarTudo } from "@/lib/storage";
import { getTokenSync, getUltimoSync, restaurarDoServidor, setTokenSync, sincronizarAgora } from "@/lib/sync";
import { CardBackup, type MensagemBackup } from "@/components/CardBackup";

export function BackupCard() {
  const [mensagem, setMensagem] = useState<MensagemBackup>(null);
  const [token, setToken] = useState("");
  const [ultimoSync, setUltimoSync] = useState<string | null>(null);
  const [sincronizando, setSincronizando] = useState(false);
  const [exportaveis, setExportaveis] = useState<SessaoExportavel[]>([]);
  const [fitEscolhido, setFitEscolhido] = useState("");

  useEffect(() => {
    const lista = sessoesExportaveis(getHistorico().sessoes, getHistorico().log);
    setExportaveis(lista);
    setFitEscolhido(lista[0]?.chave ?? "");
    setToken(getTokenSync());
    setUltimoSync(getUltimoSync());
  }, []);

  async function enviarAgora() {
    setTokenSync(token.trim());
    setSincronizando(true);
    const r = await sincronizarAgora();
    setSincronizando(false);
    if (r.ok) {
      setUltimoSync(r.quando);
      setMensagem({ tipo: "ok", texto: "Histórico enviado ao servidor." });
    } else {
      setMensagem({ tipo: "erro", texto: r.motivo });
    }
  }

  async function trazerDoServidor() {
    setTokenSync(token.trim());
    setSincronizando(true);
    const r = await restaurarDoServidor();
    setSincronizando(false);
    if (r.ok) {
      setUltimoSync(r.quando);
      setMensagem({ tipo: "ok", texto: "Histórico restaurado do servidor." });
    } else {
      setMensagem({ tipo: "erro", texto: r.motivo });
    }
  }

  // Arquivo .FIT de uma sessão para importar no Garmin Connect (Cirqa).
  function baixarFit() {
    const alvo = exportaveis.find((e) => e.chave === fitEscolhido);
    if (!alvo) return;
    const bytes = fitDaSessao(alvo.sessao, getHistorico().log);
    const url = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: "application/octet-stream" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `biofit-${alvo.sessao.data}-${alvo.sessao.sessaoTipo}.fit`;
    a.click();
    URL.revokeObjectURL(url);
    setMensagem({ tipo: "ok", texto: "Arquivo FIT baixado. Importe no Garmin Connect (web: Importar dados)." });
  }

  return (
    <CardBackup exportar={exportarTudo} importar={importarTudo} prefixoArquivo="treino-backup" mensagem={mensagem} aoMensagem={setMensagem}>
      <div className="space-y-2 border-t border-line pt-3">
        <p className="text-xs text-ink-muted">
          Envio automático para o servidor (usado pelo MCP com Claude/Gemini). Cole o token de sync uma vez neste aparelho.
        </p>
        <div className="flex gap-2">
          <input
            type="text"
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="Token de sync"
            aria-label="Token de sync"
            className="min-h-11 min-w-0 flex-1 rounded-full border border-line bg-base-700 px-4 text-xs text-ink"
          />
          <button
            type="button"
            onClick={() => void enviarAgora()}
            disabled={sincronizando || !token.trim()}
            className="flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-line bg-base-700 px-4 text-xs font-semibold text-ink-muted hover:text-ink disabled:opacity-50"
          >
            <RefreshCw aria-hidden="true" size={ICON.sm} /> {sincronizando ? "Enviando…" : "Enviar agora"}
          </button>
        </div>
        <button
          type="button"
          onClick={() => void trazerDoServidor()}
          disabled={sincronizando || !token.trim()}
          className="flex min-h-11 w-full items-center justify-center gap-1.5 rounded-full border border-brand bg-brand text-xs font-semibold text-on-solid shadow-sm hover:opacity-90 disabled:opacity-50"
        >
          <Download aria-hidden="true" size={ICON.sm} /> Restaurar do servidor (aparelho novo)
        </button>
        {ultimoSync && (
          <p className="text-xs text-ink-muted">Último envio: {new Date(ultimoSync).toLocaleString("pt-BR")}</p>
        )}
      </div>
      <div className="space-y-2 border-t border-line pt-3">
        <p className="flex items-center gap-1.5 text-xs text-ink-muted">
          <Watch aria-hidden="true" size={ICON.sm} /> Exportar treino para o Garmin (arquivo .FIT). Só sessões terminadas.
        </p>
        {exportaveis.length === 0 ? (
          <p className="text-xs text-ink-muted">Nenhuma sessão terminada com séries registradas.</p>
        ) : (
          <div className="flex gap-2">
            <select
              value={fitEscolhido}
              onChange={(e) => setFitEscolhido(e.target.value)}
              aria-label="Sessão para exportar"
              className="min-h-11 min-w-0 flex-1 rounded-full border border-line bg-base-700 px-4 text-xs text-ink"
            >
              {exportaveis.map((e) => (
                <option key={e.chave} value={e.chave}>
                  {e.sessao.data.split("-").reverse().join("/")} · Sessão {e.sessao.sessaoTipo} · {e.series} séries
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={baixarFit}
              className="flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-line bg-base-700 px-4 text-xs font-semibold text-ink-muted hover:text-ink"
            >
              <Download aria-hidden="true" size={ICON.sm} /> Baixar .FIT
            </button>
          </div>
        )}
      </div>
    </CardBackup>
  );
}
