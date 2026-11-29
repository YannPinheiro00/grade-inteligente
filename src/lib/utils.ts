/** Utilitários gerais da interface. */
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Junta classes CSS condicionais e resolve conflitos do Tailwind (a última classe vence).
 * Ex.: cn("p-2", ativo && "p-4") → "p-4" quando ativo.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
