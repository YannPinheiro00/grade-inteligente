import type { Disciplina, TurnoCurso } from "./grade";
import { periodoDisciplina } from "./grade";

import { BASE_ACONSELHADA, type TipoLigacao } from "./bases-aconselhadas";

export { BASE_ACONSELHADA, type TipoLigacao };

export interface LigacaoBase {
  de: string;
  para: string;
  tipo: TipoLigacao;
}

/** Retorna todas as ligações válidas para um conjunto de códigos, considerando apenas alvos do 2º período em diante. */
export function listarLigacoesTrilha(
  disciplinas: Disciplina[],
  turnoCurso: TurnoCurso,
): LigacaoBase[] {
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

/** Verifica se alguma base aconselhada (PPC ou trilha formativa) ainda não foi concluída nem está em curso. */
export function faltaBaseAconselhada(codigo: string, concluidasOuCursando: Set<string>): boolean {
  const bases = BASE_ACONSELHADA[codigo];
  if (!bases || bases.length === 0) return false;
  return bases.some((b) => b.tipo !== "complementar" && !concluidasOuCursando.has(b.codigo));
}

export type FaixaTrilha = "comum" | "tecnologico" | "especifico" | "misto";

/** Faixa de uma coluna da trilha a partir dos núcleos das disciplinas (não do número do período). */
export function faixaColuna(disciplinas: Disciplina[]): FaixaTrilha {
  const temComum = disciplinas.some((d) => d.engenharias === "bict");
  const temTec = disciplinas.some((d) => d.grupo === "tecnologico");
  const temEsp = disciplinas.some((d) => d.grupo === "especifico");
  if (temEsp) return "especifico";
  if (temTec && temComum) return "misto";
  if (temTec) return "tecnologico";
  return "comum";
}
