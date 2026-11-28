"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ABAS = [
  { href: "/relatorio", label: "Visão Geral" },
  { href: "/relatorio/frequencia", label: "Frequência" },
  { href: "/relatorio/exercicios", label: "Exercícios" },
  { href: "/relatorio/corpo", label: "Corpo" },
  { href: "/relatorio/postura", label: "Postura" },
] as const;

// Alternador entre as sub-páginas do Relatório.
export function RelatorioTabs() {
  const ativa = usePathname();
  return (
    <div className="flex gap-1.5 vidro-barra rounded-full border p-1 text-sm font-medium">
      {ABAS.map((aba) =>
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
