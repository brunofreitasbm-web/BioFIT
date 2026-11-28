import { RelatorioTabs as RelatorioTabsBase, type AbaRelatorio } from "@/components/RelatorioTabs";

const ABAS: readonly AbaRelatorio[] = [
  { href: "/isabela/relatorio", label: "Visão Geral" },
  { href: "/isabela/relatorio/frequencia", label: "Frequência" },
  { href: "/isabela/relatorio/exercicios", label: "Exercícios" },
];

export function RelatorioTabs() {
  return <RelatorioTabsBase abas={ABAS} classe="border border-line bg-base-800" />;
}
