import type { ReactNode } from "react";
import { Archivo } from "next/font/google";
import "./globals.css";
import { COR_PISTA } from "@/lib/tema";
import { NavTabs } from "@/components/NavTabs";
import { TimerDescanso } from "@/components/TimerDescanso";
import { RegistrarSW } from "@/components/RegistrarSW";
import { IniciarSync } from "@/components/IniciarSync";

// Archivo self-hospedada via next/font (sem chamada de rede em runtime, importante para a PWA
// offline na academia): uma família só, com os pesos 700 e 800 nos títulos e números de destaque.
const archivo = Archivo({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-sans",
  display: "swap",
});

// Tema "pista" (preto com amarelo-limão); os tokens ficam em globals.css.
// A área /isabela usa o tema "laranja", aplicado antes da primeira pintura para não piscar.
const TEMA_POR_ROTA = `if(location.pathname.indexOf("/isabela")===0)document.documentElement.setAttribute("data-tema","laranja")`;

export const metadata = {
  title: "BioFIT Treino",
  description: "Programa de hipertrofia A→E em mesociclos — hoje, registro e relatório de volume",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon.svg", apple: "/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "BioFIT", statusBarStyle: "black-translucent" },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: COR_PISTA,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="pt-BR"
      data-tema="pista"
      className={`${archivo.variable}`}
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
