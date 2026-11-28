import type { ReactNode } from "react";
import { Barlow, Barlow_Condensed } from "next/font/google";
import "./globals.css";
import { COR_PAPEL } from "@/lib/tema";
import { NavTabs } from "@/components/NavTabs";
import { TimerDescanso } from "@/components/TimerDescanso";
import { RegistrarSW } from "@/components/RegistrarSW";
import { IniciarSync } from "@/components/IniciarSync";

// Self-hospedadas via next/font (sem chamada de rede em runtime — importante pra PWA usada
// offline na academia). Barlow é a fonte do texto; a versão Condensed fica nos títulos
// e nos números de destaque (cargas, séries, stats), onde o formato estreito dá peso.
const barlow = Barlow({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});
const barlowCondensada = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-display",
  display: "swap",
});

// Tema "papel" (livro de bordo: papel claro e azul-marinho); os tokens ficam em globals.css.
// A área /isabela usa o tema "laranja", aplicado antes da primeira pintura para não piscar.
const TEMA_POR_ROTA = `if(location.pathname.indexOf("/isabela")===0)document.documentElement.setAttribute("data-tema","laranja")`;

export const metadata = {
  title: "BioFIT Treino",
  description: "Programa de hipertrofia A→E em mesociclos — hoje, registro e relatório de volume",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon.svg", apple: "/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "BioFIT", statusBarStyle: "default" },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: COR_PAPEL,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="pt-BR"
      data-tema="papel"
      className={`${barlow.variable} ${barlowCondensada.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: TEMA_POR_ROTA }} />
      </head>
      <body>
        <div className="mx-auto flex min-h-screen max-w-xl flex-col">
          <main className="flex-1">{children}</main>
          <TimerDescanso />
          <NavTabs />
        </div>
        <RegistrarSW />
        <IniciarSync />
      </body>
    </html>
  );
}
