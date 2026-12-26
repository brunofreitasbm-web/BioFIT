"use client";

import { useEffect, useState } from "react";
import {
  Sparkles,
  X,
  Send,
  Trash2,
  Key,
  Mic,
  MicOff,
  Check,
  AlertCircle,
  RefreshCw,
  Dumbbell,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { Acordeao, PensandoIA, TextoStream } from "@/components/ui/Motion";
import { useCoachChat } from "@/hooks/useCoachChat";
import type { ContextoTreinoIA } from "@/lib/ai/prompts";

const ESTADOS_PENSANDO = [
  "Analisando histórico de treino…",
  "Checando recuperação e RIR…",
  "Calculando recomendação…",
];
interface AiCoachModalProps {
  aberto: boolean;
  onFechar: () => void;
  contextoInicial?: ContextoTreinoIA | null;
}

const SUGESTOES_RAPIDAS = [
  { label: "🎯 Qual carga usar agora?", prompt: "Com base no meu histórico recente e RIR alvo, qual carga devo usar na próxima série e por quê?" },
  { label: "🔄 Máquina ocupada (substituir)", prompt: "A máquina do exercício atual está ocupada. Quais são as 2 melhores alternativas equivalentes com mesma biomecânica?" },
  { label: "💡 Foco biomecânico", prompt: "Quais são os 3 pontos de foco técnico e biomecânico mais importantes para a execução segura e eficiente deste exercício?" },
  { label: "⚠️ Dor / Desconforto articular", prompt: "Estou sentindo um incômodo articular durante este movimento. O que pode estar errado na forma ou como posso adaptar com segurança?" },
  { label: "📊 Avaliar meu progresso", prompt: "Faça uma breve análise do meu progresso recente no mesociclo e me diga se devo aumentar carga ou volume." },
];

export function AiCoachModal({ aberto, onFechar, contextoInicial }: AiCoachModalProps) {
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
  } = useCoachChat({ contexto: contextoInicial, ativo: aberto });

  const [montado, setMontado] = useState(aberto);
  const [fase, setFase] = useState<"closed" | "open" | "closing">(aberto ? "open" : "closed");

  useEffect(() => {
    if (aberto) {
      setMontado(true);
      const raf = requestAnimationFrame(() => setFase("open"));
      return () => cancelAnimationFrame(raf);
    }
    if (!montado) return;
    setFase("closing");
    const timer = setTimeout(() => {
      setFase("closed");
      setMontado(false);
    }, 150);
    return () => clearTimeout(timer);
  }, [aberto, montado]);

  if (!montado) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className={cn(
        "t-modal-backdrop fixed inset-0 z-coach flex items-end sm:items-center justify-center bg-base-950/80 p-0 sm:p-4 backdrop-blur-sm",
        fase === "open" && "is-open",
        fase === "closing" && "is-closing",
      )}
    >
      <div
        className={cn(
          "t-modal flex h-[92dvh] sm:h-[85vh] w-full max-w-lg flex-col rounded-t-2xl sm:rounded-2xl border border-line vidro-forte shadow-2xl overflow-hidden",
          fase === "open" && "is-open",
          fase === "closing" && "is-closing",
        )}
      >
        <header className="flex items-center justify-between border-b border-line bg-base-800 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-brand to-brand-hover text-on-solid shadow-sm">
              <Sparkles size={20} className="animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h2 className="font-display text-lg font-bold uppercase tracking-wide text-ink">
                  BioFIT Coach
                </h2>
                <span className="inline-flex items-center rounded-full bg-accent-soft px-1.5 py-0.5 text-[11px] font-semibold text-accent">
                  DeepSeek
                </span>
              </div>
              <p className="text-xs text-ink-muted">Treinador com auto-regulação e biomecânica</p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setMostrarConfigChave(!mostrarConfigChave)}
              title="Configurar chave de API"
              className={cn(
                "rounded-lg p-2 text-ink-muted transition-colors hover:bg-base-700 hover:text-ink",
                mostrarConfigChave && "bg-base-700 text-brand",
              )}
            >
              <Key size={18} />
            </button>

            {mensagens.length > 0 && (
              <button
                type="button"
                onClick={limparHistorico}
                title="Limpar histórico"
                className="rounded-lg p-2 text-ink-muted transition-colors hover:bg-base-700 hover:text-danger"
              >
                <Trash2 size={18} />
              </button>
            )}

            <button
              type="button"
              onClick={onFechar}
              className="rounded-lg p-2 text-ink-muted transition-colors hover:bg-base-700 hover:text-ink"
            >
              <X size={20} />
            </button>
          </div>
        </header>

        {contextoInicial?.exercicioAtual && (
          <div className="flex items-center gap-2 border-b border-line bg-base-900/80 px-4 py-2 text-xs">
            <Dumbbell size={14} className="text-brand shrink-0" />
            <div className="truncate text-ink-muted">
              Foco: <span className="font-semibold text-ink">{contextoInicial.exercicioAtual.nome}</span>{" "}
              ({contextoInicial.exercicioAtual.grupoMuscular})
            </div>
          </div>
        )}

        <Acordeao aberto={mostrarConfigChave}>
          <div className="border-b border-line bg-base-800/90 p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-ink">
                Chave da API DeepSeek
              </span>
              <span className="text-xs text-ink-faint">Armazenada com segurança no seu navegador</span>
            </div>
            <div className="flex gap-2">
              <input
                type="password"
                placeholder="sk-..."
                value={chaveInput}
                onChange={(e) => setChaveInput(e.target.value)}
                className="flex-1 rounded-lg border border-line bg-base-700 px-3 py-2 text-xs text-ink placeholder:text-ink-faint focus:border-brand"
              />
              <button
                type="button"
                onClick={salvarChave}
                className="t-press flex items-center gap-1 rounded-lg bg-brand px-3 py-2 text-xs font-semibold text-on-solid hover:bg-brand-hover"
              >
                {chaveSalva ? <Check size={14} /> : "Salvar"}
              </button>
            </div>
            <p className="mt-2 text-xs text-ink-muted">
              Também pode ser configurada no arquivo <code className="rounded bg-base-700 px-1 text-ink">.env.local</code> como <code className="rounded bg-base-700 px-1 text-brand">DEEPSEEK_API_KEY</code>.
            </p>
          </div>
        </Acordeao>

        {erro && (
          <div className="flex items-start gap-2 border-b border-danger/40 bg-danger-soft px-4 py-2.5 text-xs text-danger">
            <AlertCircle size={16} className="shrink-0 mt-0.5" />
            <div className="flex-1">
              <strong>Falha ao consultar Coach:</strong> {erro}
              {erro.includes("não configurada") && (
                <button
                  type="button"
                  onClick={() => setMostrarConfigChave(true)}
                  className="mt-1 block underline text-ink hover:text-brand"
                >
                  Toque aqui para inserir sua chave da API DeepSeek
                </button>
              )}
            </div>
          </div>
        )}

        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {mensagens.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-6 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-base-800 text-brand shadow-inner">
                <Sparkles size={24} />
              </div>
              <h3 className="mt-3 font-display text-base font-semibold text-ink">
                Olá! Sou seu Coach BioFIT
              </h3>
              <p className="mt-1 max-w-xs text-xs text-ink-muted">
                Pergunte sobre cargas, execução, substituição de exercícios ou análise de mesociclo.
              </p>

              <div className="mt-6 w-full space-y-1.5 text-left">
                <span className="text-xs font-semibold uppercase tracking-wider text-ink-faint">
                  Ações Rápidas de Treino:
                </span>
                <div className="flex flex-col gap-1.5">
                  {SUGESTOES_RAPIDAS.map((s, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => enviar(s.prompt)}
                      className="rounded-xl border vidro p-2.5 text-xs text-ink text-left transition-colors hover:border-brand/60 hover:bg-base-700 active:scale-[0.99]"
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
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
                    "max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap break-words shadow-sm",
                    msg.role === "user"
                      ? "rounded-br-sm bg-brand text-on-solid font-medium"
                      : "rounded-bl-sm border border-line bg-base-800 text-ink",
                  )}
                >
                  {msg.content ? (
                    <TextoStream texto={msg.content} ativo={ehUltimaAssistente && carregando} />
                  ) : (
                    <PensandoIA estados={ESTADOS_PENSANDO} className="text-xs" />
                  )}
                </div>
                <span className="mt-1 px-1 text-xs text-ink-faint">
                  {new Date(msg.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </span>
              </div>
              );
            })
          )}
          <div ref={fimRef} />
        </div>

        {mensagens.length > 0 && (
          <div className="flex gap-1.5 overflow-x-auto border-t border-line bg-base-900/70 px-3 py-2 no-scrollbar">
            {SUGESTOES_RAPIDAS.slice(0, 3).map((s, idx) => (
              <button
                key={idx}
                type="button"
                disabled={carregando}
                onClick={() => enviar(s.prompt)}
                className="shrink-0 rounded-full border border-line bg-base-800 px-2.5 py-1 text-xs text-ink-muted transition-colors hover:border-brand/40 hover:text-ink active:scale-95 disabled:opacity-50"
              >
                {s.label}
              </button>
            ))}
          </div>
        )}

        <footer className="border-t border-line bg-base-800 p-3">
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
              title={gravando ? "Parar gravação" : "Falar mensagem por voz"}
              className={cn(
                "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line transition",
                gravando
                  ? "bg-danger text-on-solid border-danger animate-pulse"
                  : "bg-base-700 text-ink-muted hover:text-ink hover:border-brand/50",
              )}
            >
              {gravando ? <MicOff size={18} /> : <Mic size={18} />}
            </button>

            <input
              type="text"
              value={inputTexto}
              onChange={(e) => setInputTexto(e.target.value)}
              placeholder={gravando ? "Escutando..." : "Pergunte ao Coach BioFIT..."}
              disabled={carregando}
              className="flex-1 rounded-xl border border-line bg-base-700 px-3.5 py-2.5 text-xs sm:text-sm text-ink placeholder:text-ink-faint focus:border-brand"
            />

            <button
              type="submit"
              disabled={carregando || !inputTexto.trim()}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand text-on-solid transition hover:bg-brand-hover active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {carregando ? <RefreshCw size={18} className="animate-spin" /> : <Send size={18} />}
            </button>
          </form>
        </footer>
      </div>
    </div>
  );
}
