export const MS_DIA = 86_400_000;

export function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

// Aritmética de calendário em UTC ao meio-dia: imune a horário de verão e ao fuso do processo.
export const diaAbsoluto = (iso: string) => Math.floor(Date.parse(`${iso.slice(0, 10)}T12:00:00Z`) / MS_DIA);

export const diasEntre = (de: string, ate: string) => diaAbsoluto(ate) - diaAbsoluto(de);

export function somaDias(iso: string, dias: number): string {
  const d = new Date(`${iso.slice(0, 10)}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

export function hojeBelem(): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Belem" }).format(new Date());
}
