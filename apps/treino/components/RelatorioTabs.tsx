"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

export interface AbaRelatorio {
  href: string;
  label: string;
}

const ABAS_PRINCIPAL: readonly AbaRelatorio[] = [
  { href: "/relatorio", label: "Visão Geral" },
  { href: "/relatorio/frequencia", label: "Frequência" },
  { href: "/relatorio/exercicios", label: "Exercícios" },
  { href: "/relatorio/corpo", label: "Corpo" },
];

// Alternador entre as sub-páginas do Relatório. `abas` e `classe` deixam o /isabela usar o
// mesmo componente com as rotas e o visual dela.
export function RelatorioTabs({
  abas = ABAS_PRINCIPAL,
  classe = "border-b border-line",
}: {
  abas?: readonly AbaRelatorio[];
  classe?: string;
}) {
  const ativa = usePathname();
  return (
    <div className={cn("flex text-xs font-bold uppercase tracking-[0.06em]", classe)}>
      {abas.map((aba) =>
        aba.href === ativa ? (
          <span key={aba.href} className="-mb-px flex min-h-11 flex-1 items-center justify-center border-b-2 border-brand text-center text-brand">
            {aba.label}
          </span>
        ) : (
          <Link key={aba.href} href={aba.href} className="toque -mb-px flex min-h-11 flex-1 items-center justify-center border-b-2 border-transparent text-center text-ink-muted hover:text-ink">
            {aba.label}
          </Link>
        ),
      )}
    </div>
  );
}
