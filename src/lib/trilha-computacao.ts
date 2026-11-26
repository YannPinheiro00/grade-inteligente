import type { Disciplina, TurnoCurso } from "./grade";
import { periodoDisciplina } from "./grade";

export type TipoLigacao = "ppc" | "complementar";

export interface LigacaoBase {
  de: string;
  para: string;
  tipo: TipoLigacao;
}

/**
 * Conhecimentos prévios aconselhados (não são pré-requisitos mandatórios de matrícula).
 * Usados para orientar a trilha visual de Engenharia da Computação UFMA do 2º período em diante.
 */
export const BASE_ACONSELHADA: Record<string, { codigo: string; tipo: TipoLigacao }[]> = {
  // 2º período
  BC009: [{ codigo: "BC007", tipo: "ppc" }],
  BC010: [{ codigo: "BC001", tipo: "ppc" }],
  BC011: [{ codigo: "BC001", tipo: "ppc" }, { codigo: "BC007", tipo: "complementar" }],
  BC014: [{ codigo: "BC004", tipo: "complementar" }],
  BC015: [{ codigo: "BC006", tipo: "ppc" }],
  // 3º período
  BC016: [{ codigo: "BC010", tipo: "complementar" }],
  BC017: [{ codigo: "BC010", tipo: "ppc" }, { codigo: "BC007", tipo: "complementar" }],
  BC018: [{ codigo: "BC011", tipo: "ppc" }, { codigo: "BC010", tipo: "complementar" }],
  BC019: [{ codigo: "BC011", tipo: "ppc" }],
  BF008: [{ codigo: "BC006", tipo: "complementar" }],
  BF009: [{ codigo: "BC011", tipo: "ppc" }],
  BF010: [{ codigo: "BC011", tipo: "ppc" }],
  BF011: [{ codigo: "BC010", tipo: "complementar" }],
  // 4º período
  BC020: [{ codigo: "BC012", tipo: "ppc" }, { codigo: "BC009", tipo: "complementar" }],
  BC021: [{ codigo: "BC010", tipo: "ppc" }, { codigo: "BC009", tipo: "complementar" }],
  BC022: [{ codigo: "BC017", tipo: "ppc" }, { codigo: "BC011", tipo: "complementar" }],
  BC023: [{ codigo: "BC019", tipo: "ppc" }, { codigo: "BC018", tipo: "complementar" }],
  // 5º período (Subnúcleo Tecnológico Computação)
  CT001: [{ codigo: "BF011", tipo: "ppc" }, { codigo: "BC022", tipo: "complementar" }],
  CT002: [{ codigo: "BC012", tipo: "ppc" }],
  CT003: [{ codigo: "BC012", tipo: "ppc" }],
  CT004: [{ codigo: "BC012", tipo: "ppc" }],
  CT005: [{ codigo: "BC012", tipo: "ppc" }],
  // 6º período
  CT006: [{ codigo: "CT001", tipo: "ppc" }],
  CT007: [{ codigo: "CT002", tipo: "ppc" }],
  CT008: [{ codigo: "CT005", tipo: "ppc" }, { codigo: "BC016", tipo: "complementar" }],
  CT009: [{ codigo: "CT002", tipo: "ppc" }],
  CT010: [{ codigo: "CT005", tipo: "ppc" }, { codigo: "CT002", tipo: "complementar" }],
  CT011: [{ codigo: "CT003", tipo: "ppc" }, { codigo: "CT004", tipo: "complementar" }],
  // 7º período (Núcleo Específico — 2º ciclo)
  CE001: [{ codigo: "CT001", tipo: "ppc" }, { codigo: "CT006", tipo: "complementar" }],
  CE002: [{ codigo: "BC021", tipo: "ppc" }, { codigo: "BC009", tipo: "complementar" }],
  CE003: [{ codigo: "BC009", tipo: "ppc" }, { codigo: "CT005", tipo: "complementar" }],
  CE004: [{ codigo: "BC012", tipo: "ppc" }],
  CE005: [{ codigo: "CT010", tipo: "ppc" }, { codigo: "CT009", tipo: "complementar" }],
  // 8º período
  CE006: [{ codigo: "CE002", tipo: "ppc" }],
  CE007: [{ codigo: "CE002", tipo: "ppc" }],
  CE008: [{ codigo: "CE004", tipo: "ppc" }],
  CE009: [{ codigo: "CE004", tipo: "ppc" }],
  CE010: [{ codigo: "CE005", tipo: "ppc" }, { codigo: "CT010", tipo: "complementar" }],
  // 9º período
  CE011: [{ codigo: "CE006", tipo: "ppc" }, { codigo: "CE001", tipo: "complementar" }],
  CE012: [{ codigo: "CT009", tipo: "ppc" }, { codigo: "CT007", tipo: "complementar" }],
  CE013: [{ codigo: "CE007", tipo: "ppc" }, { codigo: "CE003", tipo: "complementar" }],
  CE014: [{ codigo: "CT010", tipo: "ppc" }, { codigo: "CT009", tipo: "complementar" }],
  CE015: [{ codigo: "CE009", tipo: "ppc" }, { codigo: "CT005", tipo: "complementar" }],
  // 10º período
  CE017: [{ codigo: "CE016", tipo: "ppc" }],
  // Optativas de Computação
  CO001: [{ codigo: "BC016", tipo: "complementar" }, { codigo: "CT010", tipo: "ppc" }],
  CO002: [{ codigo: "CT001", tipo: "ppc" }],
  CO003: [{ codigo: "CE006", tipo: "ppc" }],
  CO004: [{ codigo: "CE005", tipo: "ppc" }],
  CO005: [{ codigo: "BC020", tipo: "ppc" }],
  CO006: [{ codigo: "CT003", tipo: "ppc" }, { codigo: "CT004", tipo: "complementar" }],
  CO008: [{ codigo: "CT003", tipo: "ppc" }],
  CO009: [{ codigo: "CT004", tipo: "ppc" }],
  CO010: [{ codigo: "BC016", tipo: "complementar" }, { codigo: "CT004", tipo: "ppc" }],
  CO011: [{ codigo: "CT002", tipo: "ppc" }, { codigo: "CT007", tipo: "complementar" }],
  CO012: [{ codigo: "BC009", tipo: "ppc" }],
};

/** Retorna todas as ligações válidas para um conjunto de códigos, considerando apenas alvos do 2º período em diante. */
export function listarLigacoesTrilha(disciplinas: Disciplina[], turnoCurso: TurnoCurso): LigacaoBase[] {
  const porCodigo = new Map(disciplinas.map((d) => [d.codigo, d]));
  const ligacoes: LigacaoBase[] = [];
  for (const d of disciplinas) {
    if (periodoDisciplina(d, turnoCurso) < 2) continue;
    const bases = BASE_ACONSELHADA[d.codigo];
    if (!bases) continue;
    for (const b of bases) {
      if (porCodigo.has(b.codigo)) ligacoes.push({ de: b.codigo, para: d.codigo, tipo: b.tipo });
    }
  }
  return ligacoes;
}

/** Quantas disciplinas adiante usam este código como base aconselhada. */
export function contarLiberadas(codigo: string, ligacoes: LigacaoBase[]): number {
  return ligacoes.filter((l) => l.de === codigo).length;
}

/** Verifica se alguma base aconselhada (tipo PPC) ainda não foi concluída nem está em curso. */
export function faltaBaseAconselhada(codigo: string, concluidasOuCursando: Set<string>): boolean {
  const bases = BASE_ACONSELHADA[codigo];
  if (!bases || bases.length === 0) return false;
  return bases.some((b) => b.tipo === "ppc" && !concluidasOuCursando.has(b.codigo));
}

export function faixaTrilha(periodo: number, turnoCurso: TurnoCurso): "comum" | "tecnologico" | "especifico" {
  const fimComum = turnoCurso === "noturno" ? 5 : 4;
  if (periodo <= fimComum) return "comum";
  if (periodo <= 6) return "tecnologico";
  return "especifico";
}