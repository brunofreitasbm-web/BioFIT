"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

const TABS = [
  { href: "/", label: "Hoje" },
  { href: "/relatorio", label: "Relatório" },
  { href: "/coach", label: "Coach IA" },
];

// Barra de abas na base, de ponta a ponta: rótulo em caixa alta, a aba atual em amarelo-limão
// com um filete no topo. Cada toque tem 56 px de altura.
export function NavTabs() {
  const pathname = usePathname();
  // A área /isabela tem navegação própria e /painel usa sua própria barra de seções.
  if (pathname.startsWith("/isabela") || pathname.startsWith("/painel")) return null;

  const ativa = TABS.findIndex(({ href }) => (href === "/" ? pathname === "/" : pathname.startsWith(href)));

  return (
    <nav
      role="navigation"
      aria-label="Navegação Principal"
      data-nav-principal
      className="fixed inset-x-0 bottom-0 z-nav mx-auto flex max-w-xl border-t border-line bg-base-900"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      {TABS.map(({ href, label }, i) => {
        const active = i === ativa;
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex h-14 flex-1 items-center justify-center border-t-2 text-[13px] font-bold uppercase tracking-[0.08em] transition-colors",
              active ? "border-brand text-brand" : "border-transparent text-ink-muted",
            )}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
