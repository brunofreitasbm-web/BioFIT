import type { GrupoMuscular } from "./tipos";
import { META_SERIES_SEMANA } from "./relatorio";

// Gerador do próximo meso (aba "Montar treino" do /painel). Parte das variações já usadas nos
// mesos 2 e 3 (mesmos ids, então o histórico de carga se mantém) e aplica: mapa de dor,
// equipamentos disponíveis, tempo por sessão e grupos abaixo da meta de volume.
// Heurística de apoio, não orientação médica.

export type Sessao = "A" | "B" | "C" | "D" | "E";
export type Regiao = "ombro" | "cotovelo" | "punho" | "pescoco" | "lombar" | "quadril" | "joelho";
export type Equipamento = "Máquina" | "Polia" | "Halteres" | "Hoist" | "Smith" | "Peso corporal";
export type ObjetivoId = "recomp" | "hiper" | "forca";
// `pegada`: exige segurar firme (barra, alça, halter, corda) — sobrecarrega os tendões do cotovelo
// e do punho (epicondilite lateral e medial) mesmo quando o exercício não é de braço.
interface Ex { nome: string; grupo: GrupoMuscular; eq: Equipamento; regioes: Regiao[]; alt: string[]; novo?: boolean; pegada?: true; faixa?: [reps: string, descanso: string] }
// `faixa`: reps e descanso próprios quando o exercício entra por troca (ex.: elevação lateral no
// lugar de um desenvolvimento não herda a faixa 8-12 do composto).
type Base = [id: string, series: number, reps: string, descanso: string, extra?: { partida?: string; pc?: number; bi?: string }];

const CAT: Record<string, Ex> = {
 "supino-inclinado-hoist": { nome: "Supino inclinado Hoist", grupo: "Peito", eq: "Hoist", regioes: ["ombro"], alt: ["supino-inclinado-maquina","peck-deck"], novo: true, pegada: true },
 "supino-inclinado-maquina": { nome: "Supino inclinado na máquina", grupo: "Peito", eq: "Máquina", regioes: ["ombro"], alt: ["peck-deck","crossover-polia-alta"], pegada: true },
 "supino-maquina-convergente": { nome: "Supino máquina convergente", grupo: "Peito", eq: "Máquina", regioes: ["ombro"], alt: ["peck-deck","crossover-polia-alta"], pegada: true },
 "multi-press-hoist": { nome: "Supino multi-press Hoist", grupo: "Peito", eq: "Hoist", regioes: ["ombro","punho"], alt: ["supino-maquina-convergente","peck-deck"], novo: true, pegada: true },
 "peck-deck": { nome: "Peck deck", grupo: "Peito", eq: "Máquina", regioes: [], alt: [], pegada: true },
 "crossover-polia-alta": { nome: "Crossover na polia alta", grupo: "Peito", eq: "Polia", regioes: [], alt: [], pegada: true },
 "crucifixo-polia-baixa": { nome: "Crucifixo na polia baixa (ascendente)", grupo: "Peito", eq: "Polia", regioes: [], alt: ["peck-deck"], novo: true, pegada: true },
 "puxada-frente-supinada": { nome: "Puxada frente supinada", grupo: "Costas", eq: "Polia", regioes: ["cotovelo"], alt: ["remada-baixa-triangulo","remada-cavalinho-apoio-peito"], pegada: true },
 "puxada-neutra-fechada": { nome: "Puxada neutra fechada", grupo: "Costas", eq: "Polia", regioes: ["cotovelo","punho"], alt: ["remada-cavalinho-apoio-peito","remada-sentada-hoist"], pegada: true },
 "remada-baixa-triangulo": { nome: "Remada baixa na polia (triângulo)", grupo: "Costas", eq: "Polia", regioes: ["lombar"], alt: ["remada-cavalinho-apoio-peito","remada-sentada-hoist"], novo: true, pegada: true },
 "remada-inclinada-articulada": { nome: "Remada inclinada articulada", grupo: "Costas", eq: "Máquina", regioes: [], alt: ["remada-cavalinho-apoio-peito"], novo: true, pegada: true },
 "remada-cavalinho-apoio-peito": { nome: "Remada cavalinho com apoio no peito", grupo: "Costas", eq: "Máquina", regioes: [], alt: ["remada-sentada-hoist"], pegada: true },
 "pullover-polia": { nome: "Pullover na polia", grupo: "Costas", eq: "Polia", regioes: ["ombro"], alt: ["remada-cavalinho-apoio-peito"], novo: true, pegada: true },
 "graviton-neutra": { nome: "Graviton pegada neutra (assistido)", grupo: "Costas", eq: "Máquina", regioes: ["cotovelo","ombro"], alt: ["remada-sentada-hoist","remada-cavalinho-apoio-peito"], pegada: true },
 "remada-sentada-hoist": { nome: "Remada sentada Hoist", grupo: "Costas", eq: "Hoist", regioes: [], alt: ["remada-cavalinho-apoio-peito"], novo: true, pegada: true },
 "elevacao-lateral-halteres": { nome: "Elevação lateral com halteres", grupo: "Deltoides", eq: "Halteres", regioes: ["ombro"], alt: ["elevacao-lateral-em-pe-maquina"], novo: true, pegada: true },
 "elevacao-lateral-em-pe-maquina": { nome: "Elevação lateral em pé (máquina)", grupo: "Deltoides", eq: "Máquina", regioes: ["ombro"], alt: [], novo: true, faixa: ["12-20", "60-90 s"] },
 "elevacao-lateral-banco-inclinado": { nome: "Elevação lateral no banco inclinado (de lado)", grupo: "Deltoides", eq: "Halteres", regioes: ["ombro"], alt: ["elevacao-lateral-em-pe-maquina"], novo: true, pegada: true },
 "elevacao-lateral-polia-unilateral": { nome: "Elevação lateral na polia (unilateral)", grupo: "Deltoides", eq: "Polia", regioes: ["ombro","cotovelo"], alt: ["elevacao-lateral-em-pe-maquina"], novo: true, pegada: true },
 "desenvolvimento-arnold": { nome: "Desenvolvimento Arnold", grupo: "Deltoides", eq: "Halteres", regioes: ["ombro","cotovelo"], alt: ["elevacao-lateral-em-pe-maquina"], pegada: true },
 "desenvolvimento-maquina": { nome: "Desenvolvimento na máquina", grupo: "Deltoides", eq: "Máquina", regioes: ["ombro","cotovelo"], alt: ["elevacao-lateral-em-pe-maquina"], pegada: true },
 "face-pull-polia": { nome: "Face pull na polia", grupo: "Postura", eq: "Polia", regioes: [], alt: [], pegada: true },
 "crucifixo-inverso-polia-cruzada": { nome: "Crucifixo inverso na polia cruzada", grupo: "Postura", eq: "Polia", regioes: [], alt: ["crucifixo-inverso-maquina"], pegada: true },
 "crucifixo-inverso-maquina": { nome: "Crucifixo inverso na máquina", grupo: "Postura", eq: "Máquina", regioes: [], alt: ["face-pull-polia"], pegada: true },
 "y-raise-prono": { nome: "Y-raise em prono", grupo: "Postura", eq: "Halteres", regioes: ["ombro"], alt: ["face-pull-polia"], pegada: true },
 "extensao-toracica-prono": { nome: "Extensão torácica em prono", grupo: "Postura", eq: "Peso corporal", regioes: ["lombar"], alt: ["face-pull-polia"] },
 "remada-alta-polia-corda": { nome: "Remada alta na polia (corda)", grupo: "Postura", eq: "Polia", regioes: ["ombro"], alt: ["face-pull-polia"], novo: true, pegada: true },
 "rosca-bayesian-polia": { nome: "Rosca Bayesian na polia", grupo: "Bíceps", eq: "Polia", regioes: ["cotovelo"], alt: ["rosca-polia-baixa-corda"], pegada: true },
 "rosca-martelo-halteres": { nome: "Rosca martelo com halteres", grupo: "Bíceps", eq: "Halteres", regioes: ["cotovelo","punho"], alt: ["rosca-polia-baixa-corda"], novo: true, pegada: true },
 "rosca-polia-baixa-corda": { nome: "Rosca na polia baixa (corda, pegada neutra)", grupo: "Bíceps", eq: "Polia", regioes: ["cotovelo"], alt: [], novo: true, pegada: true },
 "triceps-barra-reta": { nome: "Tríceps barra reta (polia alta)", grupo: "Tríceps", eq: "Polia", regioes: ["cotovelo","punho"], alt: ["triceps-corda"], pegada: true },
 "triceps-corda": { nome: "Tríceps corda", grupo: "Tríceps", eq: "Polia", regioes: ["cotovelo"], alt: [], pegada: true },
 "triceps-overhead-polia-corda": { nome: "Tríceps overhead na polia (corda)", grupo: "Tríceps", eq: "Polia", regioes: ["cotovelo","ombro"], alt: ["triceps-corda"], pegada: true },
 "leg-press-45": { nome: "Leg press 45°", grupo: "Quadríceps", eq: "Máquina", regioes: ["joelho","lombar"], alt: ["hack-squat","cadeira-extensora"] },
 "hack-squat": { nome: "Hack squat", grupo: "Quadríceps", eq: "Máquina", regioes: ["joelho"], alt: ["leg-press-45","cadeira-extensora"] },
 "cadeira-extensora": { nome: "Cadeira extensora", grupo: "Quadríceps", eq: "Máquina", regioes: ["joelho"], alt: [] },
 "leg-press-unilateral": { nome: "Leg press unilateral", grupo: "Quadríceps", eq: "Máquina", regioes: ["joelho","lombar"], alt: ["cadeira-extensora"] },
 "agachamento-smith": { nome: "Agachamento no Smith", grupo: "Quadríceps", eq: "Smith", regioes: ["joelho","lombar","quadril"], alt: ["hack-squat","leg-press-45"] },
 "flexora-sentada": { nome: "Mesa flexora sentada", grupo: "Posterior", eq: "Máquina", regioes: ["joelho"], alt: ["flexora-deitada"] },
 "flexora-deitada": { nome: "Mesa flexora deitada", grupo: "Posterior", eq: "Máquina", regioes: ["joelho"], alt: ["flexora-sentada"] },
 "elevacao-pelvica-maquina": { nome: "Elevação pélvica na máquina", grupo: "Glúteo", eq: "Máquina", regioes: ["lombar","quadril"], alt: [] },
 "panturrilha-em-pe": { nome: "Panturrilha em pé", grupo: "Panturrilha", eq: "Máquina", regioes: [], alt: ["panturrilha-sentado"] },
 "panturrilha-sentado": { nome: "Panturrilha sentado", grupo: "Panturrilha", eq: "Máquina", regioes: [], alt: ["panturrilha-em-pe"] },
 "abdominal-polia-alta": { nome: "Abdominal na polia alta", grupo: "Core", eq: "Polia", regioes: ["lombar","pescoco"], alt: ["prancha-lateral"] },
 "abdominal-maquina": { nome: "Abdominal na máquina", grupo: "Core", eq: "Máquina", regioes: ["lombar","pescoco"], alt: ["prancha-lateral"], novo: true },
 "prancha-lateral": { nome: "Prancha lateral", grupo: "Core", eq: "Peso corporal", regioes: ["ombro","lombar"], alt: [] },
};
const BASE: Record<"acum" | "intens", Record<Sessao, Base[]>> = {
 acum:{
  A:[["supino-inclinado-maquina", 3, "6-10", "2-3 min"],["puxada-frente-supinada", 3, "8-12", "2 min"],["remada-baixa-triangulo", 3, "8-12", "2 min"],["elevacao-lateral-halteres", 4, "12-20", "60-90 s"],["face-pull-polia", 3, "12-20", "60-90 s", {partida:"12"}],["rosca-bayesian-polia", 3, "10-15", "60 s", {bi:"triceps-barra-reta"}],["triceps-barra-reta", 3, "8-12", "60 s", {bi:"rosca-bayesian-polia"}]],
  B:[["leg-press-45", 4, "8-12", "2-3 min"],["flexora-sentada", 4, "8-12", "2 min"],["cadeira-extensora", 3, "10-15", "90 s"],["elevacao-pelvica-maquina", 4, "8-12", "90 s"],["panturrilha-em-pe", 5, "10-15", "60 s"],["abdominal-polia-alta", 3, "10-15", "60 s"]],
  C:[["supino-maquina-convergente", 4, "6-10", "2-3 min"],["desenvolvimento-arnold", 4, "8-12", "2 min"],["peck-deck", 4, "10-15", "90 s"],["crucifixo-polia-baixa", 3, "10-15", "90 s"],["elevacao-lateral-banco-inclinado", 4, "12-20", "60 s"],["triceps-overhead-polia-corda", 4, "10-15", "60-90 s"]],
  D:[["puxada-neutra-fechada", 3, "8-12", "2 min"],["remada-cavalinho-apoio-peito", 3, "8-12", "2 min"],["pullover-polia", 3, "10-15", "90 s"],["crucifixo-inverso-polia-cruzada", 4, "12-20", "60-90 s"],["y-raise-prono", 3, "12-15", "60 s", {partida:"5"}],["extensao-toracica-prono", 3, "8-12", "60 s", {pc:1}],["rosca-martelo-halteres", 4, "10-12", "60-90 s"]],
  E:[["hack-squat", 4, "6-10", "2-3 min"],["flexora-deitada", 4, "10-15", "2 min"],["leg-press-unilateral", 3, "8-12", "2 min"],["elevacao-pelvica-maquina", 4, "8-12", "90 s"],["panturrilha-sentado", 5, "12-20", "60 s"],["prancha-lateral", 3, "30-45 s/lado", "45 s", {pc:1}]]
 },
 intens:{
  A:[["supino-inclinado-hoist", 3, "5-8", "2-3 min"],["puxada-neutra-fechada", 3, "6-10", "2-3 min"],["remada-inclinada-articulada", 3, "8-12", "2 min"],["elevacao-lateral-em-pe-maquina", 4, "12-20", "60-90 s"],["face-pull-polia", 3, "12-20", "60-90 s", {partida:"12"}],["rosca-bayesian-polia", 4, "10-15", "60 s", {bi:"triceps-corda"}],["triceps-corda", 3, "10-15", "60 s", {bi:"rosca-bayesian-polia"}]],
  B:[["hack-squat", 4, "5-8", "2-3 min"],["flexora-sentada", 4, "8-12", "2 min"],["leg-press-45", 3, "8-12", "2 min"],["elevacao-pelvica-maquina", 4, "6-10", "90 s"],["panturrilha-em-pe", 5, "8-12", "60 s"],["abdominal-maquina", 3, "8-12", "60 s"]],
  C:[["multi-press-hoist", 4, "5-8", "2-3 min"],["desenvolvimento-maquina", 4, "6-10", "2-3 min"],["crossover-polia-alta", 3, "10-15", "90 s"],["elevacao-lateral-polia-unilateral", 4, "12-20", "60 s"],["triceps-corda", 4, "10-15", "60-90 s"],["peck-deck", 4, "10-15", "90 s"]],
  D:[["graviton-neutra", 3, "5-8", "2-3 min"],["remada-sentada-hoist", 3, "8-12", "2 min"],["remada-alta-polia-corda", 3, "12-15", "90 s"],["crucifixo-inverso-maquina", 4, "12-20", "60-90 s"],["y-raise-prono", 3, "12-15", "60 s", {partida:"5"}],["extensao-toracica-prono", 3, "8-12", "60 s", {pc:1}],["rosca-polia-baixa-corda", 4, "10-12", "60-90 s"]],
  E:[["agachamento-smith", 3, "6-10", "2-3 min"],["flexora-deitada", 5, "10-15", "2 min"],["cadeira-extensora", 3, "12-15", "90 s"],["elevacao-pelvica-maquina", 4, "8-12", "90 s"],["panturrilha-sentado", 5, "10-15", "60 s"],["prancha-lateral", 3, "30-45 s/lado", "45 s", {pc:1}]]
 }
};

export const REGIOES: [Regiao, string][] = [["ombro", "Ombro"], ["cotovelo", "Cotovelo"], ["punho", "Punho"], ["pescoco", "Pescoço"], ["lombar", "Lombar"], ["quadril", "Quadril"], ["joelho", "Joelho"]];
export const EQUIPAMENTOS: Equipamento[] = ["Máquina", "Polia", "Halteres", "Hoist", "Smith", "Peso corporal"];
export const OBJETIVOS: Record<ObjetivoId, { nome: string; base: "acum" | "intens"; extra: number; rir: string[]; txt: string }> = {
  recomp: { nome: "Recomposição corporal", base: "acum", extra: 2, rir: ["3", "2", "1-2", "1"], txt: "Mantém o volume de hipertrofia do BioFIT e usa o déficit leve e as caminhadas ou bike fora da academia para reduzir gordura. Mais 1 série nos grupos abaixo da meta." },
  hiper: { nome: "Hipertrofia", base: "acum", extra: 3, rir: ["3", "2", "1-2", "1"], txt: "Programa de acúmulo do BioFIT, com 1 série extra nos grupos abaixo da meta." },
  forca: { nome: "Força + hipertrofia", base: "intens", extra: 1, rir: ["2", "1-2", "1", "1"], txt: "Usa a variação de intensificação (faixas de reps mais baixas nos compostos), com poucas séries extras." },
};
export interface Entrada { obj: ObjetivoId; tempo: number; dor: Partial<Record<Regiao, number>>; eq: Partial<Record<Equipamento, boolean>>; abaixo: string[] }
export interface Linha { ordem: number; id: string; nome: string; grupo: GrupoMuscular; series: number; reps: string; descanso: string; partida?: string; pc?: boolean; bi: string | null; bisetCom: number; novo: boolean; notas: string[]; trocado: boolean; extra: boolean; cortado: boolean; protecao?: Regiao }
export interface Troca { sessao: Sessao; de: string; para: string | null; motivo: string }
export interface Plano { sessoes: Record<Sessao, { linhas: Linha[]; min: number }>; trocas: Troca[]; avisos: string[] }
export const SESSOES: Sessao[] = ["A", "B", "C", "D", "E"];

export function descansoSegundos(s: string): number {
  const m = s.match(/(\d+)(?:-(\d+))?\s*(min|s)/);
  if (!m) return 90;
  const a = +m[1], b = m[2] ? +m[2] : a, v = (a + b) / 2;
  return m[3] === "min" ? v * 60 : v;
}
// Minutos: 5 de aquecimento + séries (40 s de execução + descanso; o biset divide o descanso).
export function minutosSessao(l: { series: number; descanso: string; bi: string | null }[]): number {
  let t = 300;
  for (const x of l) t += x.series * (40 + descansoSegundos(x.descanso) * (x.bi ? 0.5 : 1));
  return Math.round(t / 60);
}

export function montarPlano(e: Entrada): Plano {
  const obj = OBJETIVOS[e.obj], base = BASE[obj.base];
  const nivel = (id: string) => Math.max(0, ...CAT[id].regioes.map((r) => e.dor[r] ?? 0));
  const eqOk = (id: string) => e.eq[CAT[id].eq] !== false;
  const aceita = (id: string, usados: Set<string>) => !!CAT[id] && eqOk(id) && nivel(id) < 2 && !usados.has(id);
  const nomeRegiao = (r: Regiao) => REGIOES.find((x) => x[0] === r)![1].toLowerCase();
  const trocas: Troca[] = [], avisos: string[] = [];
  // Cotovelo ou punho com dor moderada/forte: o que sobra com pegada firme fica protegido (RIR 3,
  // sem subir carga) — a região com mais dor manda.
  const regiaoPegada = (["cotovelo", "punho"] as const).filter((r) => (e.dor[r] ?? 0) >= 2).sort((a, b) => (e.dor[b] ?? 0) - (e.dor[a] ?? 0))[0];
  const sessoes = {} as Plano["sessoes"];
  for (const [r, l] of REGIOES) if ((e.dor[r] ?? 0) >= 3) avisos.push(`${l}: dor forte. Tirei do plano o que sobrecarrega essa região. Vale avaliar com fisioterapeuta ou médico antes de voltar a treinar a área.`);
  for (const s of SESSOES) {
    const usados = new Set(base[s].map((x) => x[0]));
    const linhas: Linha[] = [];
    for (const [orig, series, reps, descanso, ex] of base[s]) {
      const dorN = nivel(orig), semEq = !eqOk(orig);
      let fin = orig;
      if (dorN >= 2 || semEq) {
        const alt = CAT[orig].alt.find((a) => aceita(a, usados));
        if (!alt) { trocas.push({ sessao: s, de: CAT[orig].nome, para: null, motivo: semEq ? "sem equipamento e sem alternativa" : "dor sem alternativa segura" }); continue; }
        fin = alt; usados.add(alt);
        const reg = CAT[orig].regioes.find((r) => (e.dor[r] ?? 0) >= 2);
        trocas.push({ sessao: s, de: CAT[orig].nome, para: CAT[alt].nome, motivo: semEq ? `sem ${CAT[orig].eq.toLowerCase()} disponível` : `dor ${reg ? nomeRegiao(reg) : ""} nível ${dorN}` });
      }
      // Dor forte no cotovelo/punho: se houver alternativa sem pegada, ela entra no lugar.
      if (regiaoPegada && (e.dor[regiaoPegada] ?? 0) >= 3 && CAT[fin].pegada) {
        const semPegada = CAT[fin].alt.find((a) => aceita(a, usados) && !CAT[a].pegada);
        if (semPegada) {
          trocas.push({ sessao: s, de: CAT[fin].nome, para: CAT[semPegada].nome, motivo: `dor ${nomeRegiao(regiaoPegada)} nível ${e.dor[regiaoPegada]}: sem pegada` });
          usados.add(semPegada);
          fin = semPegada;
        }
      }
      const protecao = regiaoPegada && CAT[fin].pegada ? regiaoPegada : undefined;
      const notas: string[] = [];
      if (fin === orig && dorN === 1) notas.push("Dor leve: começar leve (RIR 3)");
      if (fin !== orig) notas.push(protecao ? "Aparelho trocado: calibrar a carga" : "Aparelho trocado: calibrar a carga (RIR 2)");
      if (protecao) notas.push(`${nomeRegiao(protecao).replace(/^./, (c) => c.toUpperCase())} protegido: straps ou pegada frouxa, punho neutro; dor até 3/10 na série e sem piora no dia seguinte, senão pare o exercício`);
      const [repsFin, descansoFin] = fin !== orig && CAT[fin].faixa ? CAT[fin].faixa! : [reps, descanso];
      linhas.push({ ordem: 0, id: fin, nome: CAT[fin].nome, grupo: CAT[fin].grupo, series, reps: repsFin, descanso: descansoFin, partida: ex?.partida, pc: !!ex?.pc, bi: ex?.bi ?? null, bisetCom: 0, novo: !!CAT[fin].novo, notas, trocado: fin !== orig, extra: false, cortado: false, ...(protecao ? { protecao } : {}) });
    }
    const dado: Record<string, number> = {};
    for (const x of linhas) if (e.abaixo.includes(x.grupo) && !(dado[x.grupo] ?? 0) && x.series < 5 && x.grupo !== "Core") { x.series++; x.extra = true; dado[x.grupo] = 1; }
    let guarda = 60;
    while (minutosSessao(linhas) > e.tempo && guarda--) {
      let i = -1;
      for (let k = linhas.length - 1; k >= 0; k--) if (linhas[k].series > 2) { i = k; break; }
      if (i >= 0) { linhas[i].series--; linhas[i].cortado = true; } else linhas.pop();
    }
    linhas.forEach((x, i) => { x.ordem = i + 1; });
    linhas.forEach((x) => { x.bisetCom = x.bi ? (linhas.find((y) => y.id === x.bi)?.ordem ?? 0) : 0; });
    linhas.forEach((x) => { if (x.bisetCom && linhas[x.bisetCom - 1].bisetCom !== x.ordem) x.bisetCom = 0; });
    sessoes[s] = { linhas, min: minutosSessao(linhas) };
  }
  return { sessoes, trocas, avisos };
}

// Arquivo no formato de lib/programaMesos23.ts, pronto para virar lib/programaMeso4.ts (ou o próximo meso).
export function gerarCodigo(plano: Plano, e: Entrada): string {
  const q = (s: string) => JSON.stringify(s), L: string[] = [];
  const obj = OBJETIVOS[e.obj];
  L.push(`import type { GrupoMuscular, SessaoTreino } from "./tipos";`, `import type { DefExercicioMeso } from "./programaMesos23";`, ``, `// ${obj.nome}, sessões de ~${e.tempo} min. Rodadas 1–4 = treino (RIR ${obj.rir.join(" · ")}); rodada 5 = deload.`, ``, `const BISET = "Biset: alternar sem descanso entre os dois";`, `const e = (id: string, grupoMuscular: GrupoMuscular, series: number, reps: string, descanso: string, extra: Partial<DefExercicioMeso> = {}): DefExercicioMeso => ({ id, grupoMuscular, series, reps, descanso, ...extra });`, ``, `export const MESO4: Record<SessaoTreino, DefExercicioMeso[]> = {`);
  for (const s of SESSOES) {
    L.push(`  ${s}: [`);
    for (const x of plano.sessoes[s].linhas) {
      const ex: string[] = [];
      if (x.novo) ex.push(`nome: ${q(x.nome)}`);
      if (x.partida) ex.push(`partida: ${q(x.partida)}`);
      if (x.pc) ex.push("pesoCorporal: true");
      if (x.bisetCom) ex.push(`bisetCom: ${x.bisetCom}`);
      if (x.protecao) ex.push(`protecao: ${q(x.protecao)}`);
      const notas = [x.bisetCom ? "BISET" : null, ...x.notas.map(q)].filter(Boolean) as string[];
      if (notas.length) ex.push(`notas: ${notas.join(' + ". " + ')}`);
      L.push(`    e(${q(x.id)}, ${q(x.grupo)}, ${x.series}, ${q(x.reps)}, ${q(x.descanso)}${ex.length ? `, { ${ex.join(", ")} }` : ""}),`);
    }
    L.push("  ],");
  }
  L.push("};");
  return L.join("\n");
}

// Grupos abaixo da meta de séries diretas por semana no meso atual (Postura e Core não têm meta).
export function gruposAbaixo(grupos: { grupo: string; feito: number | null }[]): string[] {
  return grupos.filter((g) => g.feito != null && g.feito < META_SERIES_SEMANA.min && g.grupo !== "Postura" && g.grupo !== "Core").map((g) => g.grupo);
}
