import { analisar, KEY_BIKE, KEY_CORPO, KEY_LOG, KEY_POSTURA, KEY_REMOVIDOS, KEY_SESSOES } from "./dados";
import { MS_DIA } from "./datas";
import type { RegistroBikeIndoor, RegistroCorpo, RegistroPostura, RegistroSessao, SerieRegistrada } from "./tipos";

// Sync com merge entre o app e o servidor (onde o MCP também grava). Cada registro tem uma
// chave natural e um carimbo de tempo; a gravação mais recente vence. Remoções viram lápides
// (`treino:removidos`) que só derrubam registros mais antigos que elas.
//
// `entrada` é quem está chegando (o app no /api/sync, o MCP numa escrita, o servidor quando
// o app aplica a resposta) e vence empates. Chaves sem carimbo (data de início, escolhas do
// dia, calibração, versão, arquivo) só o app edita: valem as da entrada quando presentes.

export interface Removido {
  chave: string;
  removidoEm: string; // ISO
}

const DIAS_LAPIDE = 90;

export const chaveSerie = (s: Pick<SerieRegistrada, "exercicioId" | "data" | "serieNumero">) =>
  `serie:${s.exercicioId}|${s.data}|${s.serieNumero}`;
export const chaveSessao = (r: Pick<RegistroSessao, "data" | "sessaoTipo">) => `sessao:${r.data}|${r.sessaoTipo}`;
export const chaveBike = (data: string) => `bike:${data}`;
export const chaveCorpo = (chave: string) => `corpo:${chave}`;
export const chavePostura = (chave: string) => `postura:${chave}`;

const carimboSessao = (r: RegistroSessao) => r.atualizadoEm ?? r.fimISO ?? r.inicioISO;

export function registrarRemocao(lista: Removido[], chave: string, quando: string): Removido[] {
  return [...lista.filter((r) => r.chave !== chave), { chave, removidoEm: quando }];
}

// União por chave: a entrada vem primeiro (preserva a ordem dela), a base completa o resto.
function unir<T>(entrada: T[], base: T[], chave: (x: T) => string, carimbo: (x: T) => string): Map<string, T> {
  const mapa = new Map<string, T>();
  for (const x of entrada) mapa.set(chave(x), x);
  for (const x of base) {
    const k = chave(x);
    const atual = mapa.get(k);
    if (!atual || carimbo(x) > carimbo(atual)) mapa.set(k, x);
  }
  return mapa;
}

function semRemovidos<T>(mapa: Map<string, T>, carimbo: (x: T) => string, lapides: Map<string, string>): T[] {
  return Array.from(mapa.entries())
    .filter(([k, x]) => {
      const removidoEm = lapides.get(k);
      return !removidoEm || carimbo(x) > removidoEm;
    })
    .map(([, x]) => x);
}

// Uma coleção sincronizada: como ler os itens do texto bruto, a chave natural e o carimbo de
// cada um, e como remontar o valor da chave a partir dos itens que sobraram.
interface Colecao<T> {
  chave: string;
  itens: (bruto: string | undefined) => T[];
  id: (x: T) => string;
  carimbo: (x: T) => string;
  montar: (itens: T[]) => unknown;
}

function colecao<T>(c: Colecao<T>) {
  return {
    chave: c.chave,
    mesclar(entrada: string | undefined, base: string | undefined, lapides: Map<string, string>): string {
      const unidos = unir(c.itens(entrada), c.itens(base), c.id, c.carimbo);
      return JSON.stringify(c.montar(semRemovidos(unidos, c.carimbo, lapides)));
    },
  };
}

// Itens de um registro { chave → item } (bike, corpo, postura).
const doRegistro = <T>(bruto: string | undefined): T[] => Object.values(analisar<Record<string, T>>(bruto, {}));

const porCampo = <T>(itens: T[], campo: (x: T) => string): Record<string, T> => Object.fromEntries(itens.map((x) => [campo(x), x]));

const COLECOES = [
  colecao<SerieRegistrada>({
    chave: KEY_LOG,
    itens: (bruto) => analisar<SerieRegistrada[]>(bruto, []),
    id: chaveSerie,
    carimbo: (s) => s.registradoEm,
    montar: (itens) => itens,
  }),
  colecao<RegistroSessao>({
    chave: KEY_SESSOES,
    itens: (bruto) => Object.values(analisar<Record<string, RegistroSessao[]>>(bruto, {})).flat(),
    id: chaveSessao,
    carimbo: carimboSessao,
    montar: (itens) => {
      const porDia: Record<string, RegistroSessao[]> = {};
      for (const r of itens) (porDia[r.data] ??= []).push(r);
      return porDia;
    },
  }),
  colecao<RegistroBikeIndoor>({
    chave: KEY_BIKE,
    itens: doRegistro<RegistroBikeIndoor>,
    id: (b) => chaveBike(b.data),
    carimbo: (b) => b.registradoEm,
    montar: (itens) => porCampo(itens, (b) => b.data),
  }),
  colecao<RegistroCorpo>({
    chave: KEY_CORPO,
    itens: doRegistro<RegistroCorpo>,
    id: (c) => chaveCorpo(c.chave),
    carimbo: (c) => c.registradoEm,
    montar: (itens) => porCampo(itens, (c) => c.chave),
  }),
  colecao<RegistroPostura>({
    chave: KEY_POSTURA,
    itens: doRegistro<RegistroPostura>,
    id: (p) => chavePostura(p.chave),
    carimbo: (p) => p.registradoEm,
    montar: (itens) => porCampo(itens, (p) => p.chave),
  }),
];

export function mesclar(base: Record<string, string>, entrada: Record<string, string>, agora = new Date()): Record<string, string> {
  const resultado: Record<string, string> = { ...base, ...entrada };

  const limite = new Date(agora.getTime() - DIAS_LAPIDE * MS_DIA).toISOString();
  const removidos = Array.from(
    unir(
      analisar<Removido[]>(entrada[KEY_REMOVIDOS], []),
      analisar<Removido[]>(base[KEY_REMOVIDOS], []),
      (r) => r.chave,
      (r) => r.removidoEm,
    ).values(),
  ).filter((r) => r.removidoEm >= limite);
  const lapides = new Map(removidos.map((r) => [r.chave, r.removidoEm]));

  // Só escreve a chave se algum dos lados a tinha: não cria "[]" onde não havia nada.
  const algum = (k: string) => k in base || k in entrada;
  for (const c of COLECOES) {
    if (algum(c.chave)) resultado[c.chave] = c.mesclar(entrada[c.chave], base[c.chave], lapides);
  }
  if (algum(KEY_REMOVIDOS)) resultado[KEY_REMOVIDOS] = JSON.stringify(removidos);
  return resultado;
}

// Chaves cujo conteúdo mudou de `antes` para `depois` (para o app saber se precisa recarregar).
export function chavesAlteradas(antes: Record<string, string>, depois: Record<string, string>): string[] {
  return Object.keys(depois).filter((k) => antes[k] !== depois[k]);
}
