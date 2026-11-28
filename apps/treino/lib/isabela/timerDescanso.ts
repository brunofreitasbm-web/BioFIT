import { criarTimerDescanso } from "@/lib/timerDescanso";

export const timerIsabela = criarTimerDescanso("isabela");
export const { iniciarDescanso, pararDescanso } = timerIsabela;
