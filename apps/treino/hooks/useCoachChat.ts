"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  clearSavedChatHistory,
  getLocalDeepSeekKey,
  getSavedChatHistory,
  saveChatHistory,
  setLocalDeepSeekKey,
  type SavedMessage,
} from "@/lib/ai/aiStorage";
import type { ContextoTreinoIA } from "@/lib/ai/prompts";

const MS_AVISO_CHAVE_SALVA = 1200;

interface Opcoes {
  contexto: ContextoTreinoIA | null | undefined;
  /** Recarrega histórico e chave quando passa a true (modal aberto). */
  ativo?: boolean;
}

function criarReconhecimento(aoTranscrever: (texto: string) => void, aoParar: () => void) {
  const Ctor = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
  if (!Ctor) return null;
  const r = new Ctor();
  r.continuous = false;
  r.interimResults = false;
  r.lang = "pt-BR";
  r.onresult = (e: any) => {
    aoTranscrever(e.results[0][0].transcript);
    aoParar();
  };
  r.onerror = aoParar;
  r.onend = aoParar;
  return r;
}

async function lerErroHttp(res: Response): Promise<string> {
  const corpo = await res.text().catch(() => "");
  try {
    const j = JSON.parse(corpo);
    return j.error || j.message || `Erro HTTP ${res.status}`;
  } catch {
    return corpo || `Erro HTTP ${res.status}`;
  }
}

export function useCoachChat({ contexto, ativo = true }: Opcoes) {
  const [mensagens, setMensagens] = useState<SavedMessage[]>([]);
  const [inputTexto, setInputTexto] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const [mostrarConfigChave, setMostrarConfigChave] = useState(false);
  const [chaveInput, setChaveInput] = useState("");
  const [chaveSalva, setChaveSalva] = useState(false);

  const [gravando, setGravando] = useState(false);
  const recognitionRef = useRef<any>(null);
  const fimRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!ativo) return;
    setMensagens(getSavedChatHistory());
    setChaveInput(getLocalDeepSeekKey());
    setErro(null);
  }, [ativo]);

  useEffect(() => {
    if (ativo) fimRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [mensagens, ativo, carregando]);

  useEffect(() => {
    recognitionRef.current = criarReconhecimento(
      (texto) => setInputTexto((prev) => (prev ? `${prev} ${texto}` : texto)),
      () => setGravando(false),
    );
  }, []);

  useEffect(() => {
    if (!chaveSalva) return;
    const t = setTimeout(() => {
      setChaveSalva(false);
      setMostrarConfigChave(false);
    }, MS_AVISO_CHAVE_SALVA);
    return () => clearTimeout(t);
  }, [chaveSalva]);

  const alternarGravacao = useCallback(() => {
    const r = recognitionRef.current;
    if (!r) {
      alert("Reconhecimento de voz não suportado pelo seu navegador atual.");
      return;
    }
    if (gravando) {
      r.stop();
      setGravando(false);
      return;
    }
    try {
      r.start();
      setGravando(true);
    } catch {
      setGravando(false);
    }
  }, [gravando]);

  const salvarChave = useCallback(() => {
    setLocalDeepSeekKey(chaveInput);
    setChaveSalva(true);
  }, [chaveInput]);

  const limparHistorico = useCallback(() => {
    if (window.confirm("Deseja apagar todo o histórico de conversa com o Coach?")) {
      clearSavedChatHistory();
      setMensagens([]);
    }
  }, []);

  const enviar = useCallback(
    async (textoOverride?: string) => {
      const texto = (textoOverride ?? inputTexto).trim();
      if (!texto || carregando) return;

      setErro(null);
      setInputTexto("");

      const agora = Date.now();
      const doUsuario: SavedMessage = {
        id: `user-${agora}`,
        role: "user",
        content: texto,
        timestamp: new Date().toISOString(),
      };
      const placeholder: SavedMessage = {
        id: `assistant-${agora}`,
        role: "assistant",
        content: "",
        timestamp: new Date().toISOString(),
      };
      const enviadas = [...mensagens, doUsuario];
      setMensagens([...enviadas, placeholder]);
      setCarregando(true);

      try {
        const res = await fetch("/api/ai/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: enviadas.map((m) => ({ role: m.role, content: m.content })),
            context: contexto,
            apiKey: getLocalDeepSeekKey() || undefined,
          }),
        });
        if (!res.ok) throw new Error(await lerErroHttp(res));
        if (!res.body) throw new Error("Resposta sem fluxo de dados.");

        const reader = res.body.getReader();
        const decoder = new TextDecoder("utf-8");
        let acumulado = "";
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          acumulado += decoder.decode(value, { stream: true });
          setMensagens((prev) => prev.map((m) => (m.id === placeholder.id ? { ...m, content: acumulado } : m)));
        }
        saveChatHistory([...enviadas, { ...placeholder, content: acumulado }]);
      } catch (err: any) {
        console.error("Falha ao comunicar com DeepSeek:", err);
        setErro(err?.message || "Não foi possível conectar à IA.");
        setMensagens((prev) => prev.filter((m) => m.id !== placeholder.id));
      } finally {
        setCarregando(false);
      }
    },
    [inputTexto, carregando, mensagens, contexto],
  );

  return {
    mensagens,
    inputTexto,
    setInputTexto,
    carregando,
    erro,
    mostrarConfigChave,
    setMostrarConfigChave,
    chaveInput,
    setChaveInput,
    chaveSalva,
    salvarChave,
    gravando,
    alternarGravacao,
    limparHistorico,
    enviar,
    fimRef,
  };
}
