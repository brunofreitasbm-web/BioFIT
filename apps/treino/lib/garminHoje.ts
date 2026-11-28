import type { GarminJanela } from "./ai/prompts";
import type { AvaliacaoVfc } from "./prontidao";

export interface GarminBiometria {
  data: string;
  bodyBattery: number | null;
  sonoMinutos: number | null;
  sonoHoras: number | null;
  sonoScore: number | null;
  hrvStatus: string | null;
  hrvMs: number | null;
  stress: number | null;
  fcRepouso: number | null;
  passos: number | null;
}

export interface GarminHoje {
  biometria: GarminBiometria;
  janela: GarminJanela | null;
  vfc: AvaliacaoVfc | null;
}

// Dados do Garmin de hoje. null = indisponível (sem rede, sem integração ou sem dado): as telas
// seguem sem a recuperação, exatamente como antes do primeiro carregamento.
export async function buscarGarminHoje(): Promise<GarminHoje | null> {
  try {
    const d = await (await fetch("/api/garmin/today")).json();
    if (!d?.disponivel || !d.biometria) return null;
    return { biometria: d.biometria, janela: d.janela ?? null, vfc: d.vfc ?? null };
  } catch {
    return null;
  }
}
