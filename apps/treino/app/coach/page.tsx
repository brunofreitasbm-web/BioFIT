"use client";

import { useEffect, useRef, useState } from "react";
import {
  Sparkles,
  Send,
  Trash2,
  Key,
  Mic,
  MicOff,
  Check,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { PensandoIA, TextoStream } from "@/components/ui/Motion";
import { toISODate } from "@/lib/datas";

const ESTADOS_ANALISE = [
  "Lendo treinos e bioimpedância…",
  "Cruzando recuperação Garmin…",
  "Montando orientação…",
];
import { useCoachChat } from "@/hooks/useCoachChat";
import type { ContextoTreinoIA, GarminJanela } from "@/lib/ai/prompts";
import { buscarGarminHoje } from "@/lib/garminHoje";
import { biometriaParaContexto } from "@/lib/ai/contextoBase";
import { contextoIntegradoLocal, montarContextoBase } from "@/lib/ai/contextoLocal";
import { BioimpedanciaCard } from "@/components/BioimpedanciaCard";

const PROMPTS_SUGERIDOS = [
  "Analise minha última bioimpedância e me diga o que ajustar no treino.",
  "Estou ganhando massa magra ou só peso? Considere meus treinos e recuperação.",
  "Meu sono e Body Battery de hoje permitem treinar pesado?",
  "Qual a melhor estratégia para o Deload na Rodada 5?",
];

export default function CoachPage() {
  const [contexto, setContexto] = useState<ContextoTreinoIA | null>(null);
  const garminJanelaRef = useRef<GarminJanela | null>(null);
  const {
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
  } = useCoachChat({ contexto });

  useEffect(() => {
    setContexto({ ...montarContextoBase(toISODate(new Date())), ...contextoIntegradoLocal(null) });

    void buscarGarminHoje().then((garmin) => {
      if (!garmin) return;
      garminJanelaRef.current = garmin.janela;
      setContexto((c) => ({
        ...(c ?? {}),
        ...contextoIntegradoLocal(garminJanelaRef.current),
        biometriaGarmin: biometriaParaContexto(garmin.biometria),
      }));
    });
  }, []);

  function atualizarBioimpedancia() {
    setContexto((c) => ({ ...(c ?? {}), ...contextoIntegradoLocal(garminJanelaRef.current) }));
  }

  return (
    <div className="flex flex-col min-h-[calc(100dvh-5rem)]">
      <header className="sticky top-0 z-sticky border-b border-line bg-base-900/90 backdrop-blur-md px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand text-on-solid">
              <Sparkles size={18} />
            </div>
            <div>
              <h1 className="font-display text-base font-bold uppercase tracking-wider text-ink">
                BioFIT AI Coach
              </h1>
              <p className="text-xs text-ink-muted">DeepSeek V3 · Hipertrofia & Ciência</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setMostrarConfigChave(!mostrarConfigChave)}
              className={cn(
                "rounded-lg p-2 text-ink-muted hover:bg-base-800 hover:text-ink transition-colors",
                mostrarConfigChave && "bg-base-800 text-brand",
              )}
              title="Configurar chave API"
            >
              <Key size={18} />
            </button>
            {mensagens.length > 0 && (
              <button
                type="button"
                onClick={limparHistorico}
                className="rounded-lg p-2 text-ink-muted hover:bg-base-800 hover:text-danger transition-colors"
                title="Limpar histórico"
              >
                <Trash2 size={18} />
              </button>
            )}
          </div>
        </div>

        {mostrarConfigChave && (
          <div className="mt-3 rounded-xl border vidro p-3">
            <div className="flex justify-between text-xs text-ink-muted mb-1.5">
              <span>Chave da API DeepSeek</span>
              {chaveSalva && <span className="text-accent flex items-center gap-1"><Check size={12}/> Salva!</span>}
            </div>
            <div className="flex gap-2">
              <input
                type="password"
                placeholder="sk-..."
                value={chaveInput}
                onChange={(e) => setChaveInput(e.target.value)}
                className="flex-1 rounded-lg border border-line bg-base-700 px-3 py-1.5 text-xs text-ink focus:border-brand"
              />
              <button
                type="button"
                onClick={salvarChave}
                className="rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-on-solid hover:bg-brand-hover"
              >
                Salvar
              </button>
            </div>
          </div>
        )}
      </header>

      <div className="flex-1 space-y-3 p-4 overflow-y-auto">
        {contexto?.statusPrograma && (
          <div className="flex items-center justify-between rounded-xl border vidro px-3 py-2 text-xs text-ink-muted">
            <span>
              Meso <strong className="text-ink">{contexto.statusPrograma.meso}</strong> · Rodada{" "}
              <strong className="text-ink">{contexto.statusPrograma.rodada}</strong>
            </span>
            {contexto.sessao && (
              <span className="rounded bg-brand/10 px-2 py-0.5 text-brand font-semibold">
                Sessão {contexto.sessao} ({contexto.sessaoNome})
              </span>
            )}
          </div>
        )}
        <BioimpedanciaCard onAtualizar={atualizarBioimpedancia} />

        {erro && (
          <div className="flex items-center gap-2 rounded-xl border border-danger/40 bg-danger-soft p-3 text-xs text-danger">
            <AlertCircle size={16} className="shrink-0" />
            <span>{erro}</span>
          </div>
        )}

        {mensagens.length === 0 ? (
          <div className="py-8 text-center space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-base-800 text-brand">
              <Sparkles size={28} />
            </div>
            <h2 className="font-display text-lg font-bold uppercase text-ink">
              Como posso te ajudar hoje?
            </h2>
            <div className="grid gap-2 text-left max-w-md mx-auto">
              {PROMPTS_SUGERIDOS.map((p, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => enviar(p)}
                  className="rounded-xl border vidro p-3 text-xs text-ink hover:border-brand/50 hover:bg-base-700 transition active:scale-[0.99]"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        ) : (
          mensagens.map((msg, idx) => {
            const ehUltimaAssistente = msg.role === "assistant" && idx === mensagens.length - 1;
            return (
            <div
              key={msg.id}
              className={cn("flex flex-col", msg.role === "user" ? "items-end" : "items-start")}
            >
              <div
                className={cn(
                  "max-w-[85%] rounded-2xl px-4 py-2.5 text-sm whitespace-pre-wrap leading-relaxed shadow-sm",
                  msg.role === "user"
                    ? "bg-brand text-on-solid font-medium"
                    : "border border-line bg-base-800 text-ink",
                )}
              >
                {msg.content ? (
                  <TextoStream texto={msg.content} ativo={ehUltimaAssistente && carregando} />
                ) : (
                  <PensandoIA estados={ESTADOS_ANALISE} className="text-xs" />
                )}
              </div>
            </div>
            );
          })
        )}
        <div ref={fimRef} />
      </div>

      <div className="sticky bottom-[calc(3rem+env(safe-area-inset-bottom))] border-t border-line bg-base-900/95 p-3 backdrop-blur-md">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            enviar();
          }}
          className="flex items-center gap-2"
        >
          <button
            type="button"
            onClick={alternarGravacao}
            className={cn(
              "flex h-11 w-11 items-center justify-center rounded-xl border border-line transition shrink-0",
              gravando
                ? "bg-danger text-on-solid border-danger animate-pulse"
                : "bg-base-800 text-ink-muted hover:text-ink",
            )}
            title="Ditar por voz"
          >
            {gravando ? <MicOff size={18} /> : <Mic size={18} />}
          </button>

          <input
            type="text"
            placeholder={gravando ? "Ouvindo sua voz..." : "Mensagem para o Coach..."}
            value={inputTexto}
            onChange={(e) => setInputTexto(e.target.value)}
            disabled={carregando}
            className="flex-1 rounded-xl border border-line bg-base-800 px-4 py-2.5 text-sm text-ink placeholder:text-ink-faint focus:border-brand"
          />

          <button
            type="submit"
            disabled={carregando || !inputTexto.trim()}
            className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand text-on-solid transition hover:bg-brand-hover active:scale-95 disabled:opacity-40 shrink-0"
          >
            {carregando ? <RefreshCw size={18} className="animate-spin" /> : <Send size={18} />}
          </button>
        </form>
      </div>
    </div>
  );
}
