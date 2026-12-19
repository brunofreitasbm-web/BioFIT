"use client";

import { useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/cn";
import { EQUIPAMENTOS, gerarCodigo, montarPlano, OBJETIVOS, REGIOES, SESSOES, type Entrada, type ObjetivoId, type Regiao, type Sessao } from "@/lib/montarTreino";
import { SESSAO_NOME } from "@/lib/exercicios";
import { Cartao } from "./Cartao";

const CHAVE = "biofit.painel.montar";
const NIVEIS = ["sem dor", "leve", "moderada", "forte"];
const COR_NIVEL = ["border-line", "border-warn/60 bg-warn/10", "border-warn bg-warn/20", "border-danger bg-danger/15"];
const TEMPOS = [40, 55, 70];

type Estado = Pick<Entrada, "obj" | "tempo" | "dor" | "eq">;
const INICIAL: Estado = { obj: "recomp", tempo: 55, dor: {}, eq: {} };

function Chip({ ativo, onClick, children }: { ativo: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={ativo} onClick={onClick} className={cn("min-h-[44px] rounded-full border px-4 text-sm font-medium", ativo ? "border-brand bg-brand-soft text-ink" : "border-line bg-base-800 text-ink-muted hover:text-ink")}>
      {children}
    </button>
  );
}

// Aba "Montar treino": monta o próximo meso com as regras do BioFIT (A–E, 4 rodadas + deload).
// `abaixo` = grupos abaixo da meta de séries por semana no meso atual.
export function AbaMontar({ abaixo }: { abaixo: string[] }) {
  const [e, setE] = useState<Estado>(INICIAL);
  const [sessao, setSessao] = useState<Sessao>("A");
  const [aviso, setAviso] = useState("");

  useEffect(() => {
    try {
      const salvo = JSON.parse(localStorage.getItem(CHAVE) ?? "null");
      if (salvo) setE({ ...INICIAL, ...salvo });
    } catch {}
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem(CHAVE, JSON.stringify(e));
    } catch {}
  }, [e]);

  const entrada: Entrada = useMemo(() => ({ ...e, abaixo }), [e, abaixo]);
  const plano = useMemo(() => montarPlano(entrada), [entrada]);
  const obj = OBJETIVOS[e.obj];
  const sess = plano.sessoes[sessao];
  const total = SESSOES.reduce((a, s) => a + plano.sessoes[s].linhas.reduce((c, x) => c + x.series, 0), 0);

  const ciclarDor = (r: Regiao) => setE((x) => ({ ...x, dor: { ...x.dor, [r]: ((x.dor[r] ?? 0) + 1) % 4 } }));
  const copiar = async () => {
    const txt = gerarCodigo(plano, entrada);
    try {
      await navigator.clipboard.writeText(txt);
      setAviso("Copiado.");
    } catch {
      setAviso("Não consegui copiar automaticamente. Abra o código abaixo e copie de lá.");
    }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-12">
      <Cartao className="lg:col-span-5" titulo="Objetivo e tempo" sub="Escolha o foco e quanto tempo você tem na academia.">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Objetivo">
          {(Object.keys(OBJETIVOS) as ObjetivoId[]).map((k) => (
            <Chip key={k} ativo={e.obj === k} onClick={() => setE((x) => ({ ...x, obj: k }))}>{OBJETIVOS[k].nome}</Chip>
          ))}
        </div>
        <p className="my-3 text-xs text-ink-muted">{obj.txt}</p>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Tempo por sessão">
          {TEMPOS.map((t) => (
            <Chip key={t} ativo={e.tempo === t} onClick={() => setE((x) => ({ ...x, tempo: t }))}>{t} min</Chip>
          ))}
        </div>
        <p className="mt-2 text-xs text-ink-muted">O tempo inclui 5 min de aquecimento. Se a sessão passar, tiro séries dos últimos exercícios.</p>
      </Cartao>

      <Cartao className="lg:col-span-7" titulo="Mapa de dor" sub="Toque na região para subir o nível: leve mantém o exercício com RIR 3, moderada troca, forte remove e pede avaliação.">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {REGIOES.map(([r, rotulo]) => {
            const n = e.dor[r] ?? 0;
            return (
              <button key={r} type="button" onClick={() => ciclarDor(r)} aria-label={`${rotulo}: dor ${NIVEIS[n]}. Toque para mudar.`} className={cn("min-h-[64px] rounded-lg border px-3 py-2 text-left text-sm font-medium text-ink", COR_NIVEL[n])}>
                {rotulo}
                <span className="mt-1 flex gap-1" aria-hidden="true">
                  {[1, 2, 3].map((i) => <i key={i} className={cn("h-1 w-4 rounded-full", i <= n ? "bg-ink" : "bg-line")} />)}
                </span>
                <span className="text-xs font-normal text-ink-muted">{NIVEIS[n]}</span>
              </button>
            );
          })}
        </div>
      </Cartao>

      <Cartao className="lg:col-span-12" titulo="Equipamentos disponíveis" sub="Desligue o que a sua academia não tem. Troco por uma alternativa do mesmo grupo muscular.">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Equipamentos">
          {EQUIPAMENTOS.map((q) => (
            <Chip key={q} ativo={e.eq[q] !== false} onClick={() => setE((x) => ({ ...x, eq: { ...x.eq, [q]: x.eq[q] === false } }))}>{q}</Chip>
          ))}
        </div>
        {abaixo.length > 0 && <p className="mt-3 text-xs text-ink-muted">Grupos abaixo da meta no meso atual, que recebem série extra: <b className="text-ink">{abaixo.join(", ")}</b>.</p>}
      </Cartao>

      {plano.avisos.length > 0 && (
        <Cartao className="border-danger lg:col-span-12" titulo="Atenção">
          <ul role="alert" className="list-disc space-y-1 pl-5 text-sm text-ink-muted">{plano.avisos.map((t) => <li key={t}>{t}</li>)}</ul>
        </Cartao>
      )}

      <Cartao className="lg:col-span-12" titulo="Plano de mesos" sub="Cada meso tem 25 sessões (5 rodadas de A a E), contadas por sessão concluída. A carga só sobe quando todas as séries batem o topo da faixa.">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="text-left text-[11px] uppercase tracking-wider text-ink-muted"><th className="py-1 pr-3">Meso</th><th className="pr-3">Foco</th><th className="pr-3">R1</th><th className="pr-3">R2</th><th className="pr-3">R3</th><th className="pr-3">R4</th><th>R5</th></tr></thead>
            <tbody className="[&_td]:border-t [&_td]:border-line/60 [&_td]:py-2 [&_td]:pr-3">
              <tr><td>3 (atual)</td><td>Intensificação</td><td>RIR 2</td><td>1–2</td><td>1</td><td>1</td><td>Deload</td></tr>
              <tr className="bg-brand-soft"><td>4 (este plano)</td><td>{obj.nome}</td>{obj.rir.map((r, i) => <td key={i}>RIR {r}</td>)}<td>Deload: −10% de carga, metade das séries, RIR 3–4</td></tr>
              <tr><td>5</td><td>{obj.base === "acum" ? "Intensificação" : "Acúmulo"}</td><td colSpan={5}>Alterna a variação de exercícios e repete a regra de rodadas e deload.</td></tr>
            </tbody>
          </table>
        </div>
      </Cartao>

      <Cartao className="lg:col-span-12" titulo="Sessões A a E" sub={`${total} séries por rodada. Estimativa: ${SESSOES.map((s) => `${s} ${plano.sessoes[s].min} min`).join(" · ")}.`}>
        <div className="mb-3 flex flex-wrap gap-2" role="tablist" aria-label="Sessão">
          {SESSOES.map((s) => (
            <button key={s} type="button" role="tab" aria-selected={sessao === s} onClick={() => setSessao(s)} className={cn("min-h-[44px] rounded-full border px-4 text-sm font-bold", sessao === s ? "border-brand bg-brand-soft text-ink" : "border-line bg-base-800 text-ink-muted")}>
              {s} <span className="font-normal">{SESSAO_NOME[s]}</span>
            </button>
          ))}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm" role="tabpanel">
            <thead><tr className="text-left text-[11px] uppercase tracking-wider text-ink-muted"><th className="py-1 pr-2">#</th><th>Exercício</th><th className="text-right">Séries</th><th className="text-right">Descanso</th></tr></thead>
            <tbody className="[&_td]:border-t [&_td]:border-line/60 [&_td]:py-2">
              {sess.linhas.map((x) => (
                <tr key={x.id}>
                  <td className="pr-2 tabular-nums">{x.ordem}</td>
                  <td>
                    <b className="text-ink">{x.nome}</b>
                    {x.bisetCom > 0 && <Tag>biset com {x.bisetCom}</Tag>}
                    {x.trocado && <Tag>trocado</Tag>}
                    {x.extra && <Tag>+1 série (grupo abaixo da meta)</Tag>}
                    {x.cortado && <Tag>−série para caber no tempo</Tag>}
                    <div className="text-xs text-ink-muted">{x.grupo}{x.notas.length > 0 && ` · ${x.notas.join(". ")}`}</div>
                  </td>
                  <td className="whitespace-nowrap text-right tabular-nums">{x.series} × {x.reps}</td>
                  <td className="whitespace-nowrap pl-3 text-right">{x.descanso}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Cartao>

      <Cartao className="lg:col-span-12" titulo="Trocas de exercício" sub="O que mudou em relação à variação-base do programa.">
        {plano.trocas.length === 0 ? (
          <p className="text-sm text-ink-muted">Nenhuma troca: com a dor e os equipamentos informados, o programa-base cabe inteiro.</p>
        ) : (
          <ul className="divide-y divide-line/60 text-sm">
            {plano.trocas.map((t, i) => <li key={i} className="py-2"><b className="text-ink">{t.sessao}</b> · {t.de} → {t.para ?? "removido"} <span className="text-ink-muted">({t.motivo})</span></li>)}
          </ul>
        )}
      </Cartao>

      <Cartao className="lg:col-span-12" titulo="Exportar para o código do app" sub="O programa do BioFIT mora em lib/ (programaMesos23.ts), não nos dados. Copie o arquivo gerado e entre com um pull request.">
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={copiar} className="min-h-[44px] rounded-full bg-brand px-5 text-sm font-semibold text-on-solid">Copiar programaMeso4.ts</button>
          <span role="status" aria-live="polite" className="text-xs text-ink-muted">{aviso}</span>
        </div>
        <details className="mt-3">
          <summary className="min-h-[44px] cursor-pointer py-2 text-sm font-medium text-ink">Ver código</summary>
          <pre className="max-h-96 overflow-auto rounded-lg border border-line bg-base-900 p-3 text-xs">{gerarCodigo(plano, entrada)}</pre>
        </details>
        <p className="mt-3 text-xs text-ink-muted">O BioFIT não registra alimentação. Para recomposição, o déficit leve e a proteína ficam fora do app. O mapa de dor orienta trocas e não substitui um profissional.</p>
      </Cartao>
    </div>
  );
}

function Tag({ children }: { children: React.ReactNode }) {
  return <span className="ml-1.5 inline-block rounded-full bg-brand-soft px-2 py-px text-[11px] font-medium text-ink">{children}</span>;
}
