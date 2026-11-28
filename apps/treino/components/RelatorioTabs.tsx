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
  { href: "/relatorio/postura", label: "Postura" },
];

// Alternador entre as sub-páginas do Relatório. `abas` e `classe` deixam o /isabela usar o
// mesmo componente com as rotas e o visual dela.
export function RelatorioTabs({
  abas = ABAS_PRINCIPAL,
  classe = "vidro-barra border",
}: {
  abas?: readonly AbaRelatorio[];
  classe?: string;
}) {
  const ativa = usePathname();
  return (
    <div className={cn("flex gap-1.5 rounded-full p-1 text-sm font-medium", classe)}>
      {abas.map((aba) =>
        aba.href === ativa ? (
          <span key={aba.href} className="flex min-h-11 flex-1 items-center justify-center rounded-full bg-brand text-center text-on-solid shadow-sm">
            {aba.label}
          </span>
        ) : (
          <Link key={aba.href} href={aba.href} className="toque flex min-h-11 flex-1 items-center justify-center rounded-full text-center text-ink-muted hover:text-ink">
            {aba.label}
          </Link>
        ),
      )}
    </div>
  );
}
