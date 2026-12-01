/**
 * Regras visuais do fluxograma (trilha formativa): ligações de base entre disciplinas, faixas de
 * núcleo das colunas e categorias da legenda, com rótulos e cores.
 */
import type { Disciplina, TurnoCurso } from "./grade";
import { periodoDisciplina } from "./grade";

import { BASE_ACONSELHADA, basesObrigatorias, type TipoLigacao } from "./bases-aconselhadas";
import { FORMATIVAS_COMUNS_AS_ENGENHARIAS } from "./catalogo-ppc";

// Reexporta as bases para quem já importa este módulo.
export { BASE_ACONSELHADA, type TipoLigacao };

/** Uma seta do fluxograma: da disciplina-base (de) para a que depende dela (para). */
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
  return basesObrigatorias(codigo).some((b) => !concluidasOuCursando.has(b));
}

/** Faixa (núcleo) que encabeça uma coluna: comum do BICT, tecnológico, específico ou BICT + tecnológico. */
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

/** Categorias da legenda da trilha formativa oficial (docs/trilha/trilha-formativa-bict-computacao.jpg). */
export type CategoriaTrilha =
  | "obrigatoria-bict"
  | "obrigatoria-engenharias"
  | "engenharia-no-bict"
  | "segundo-ciclo"
  | "atividade"
  | "optativa";

/** Texto da legenda para cada categoria. */
export const CATEGORIA_TRILHA_ROTULO: Record<CategoriaTrilha, string> = {
  "obrigatoria-bict": "Obrigatória para o BICT",
  "obrigatoria-engenharias": "Formativa exigida pelas engenharias",
  "engenharia-no-bict": "Obrigatória da engenharia, cursada no BICT",
  "segundo-ciclo": "Disciplina do 2º ciclo da engenharia",
  atividade: "TCC, estágio ou atividades complementares",
  optativa: "Optativa",
};

/** Cores próximas às da imagem da trilha. */
export const CATEGORIA_TRILHA_COR: Record<CategoriaTrilha, string> = {
  "obrigatoria-bict": "#e9c46a",
  "obrigatoria-engenharias": "#a78bcf",
  "engenharia-no-bict": "#6fa8dc",
  "segundo-ciclo": "#6aa84f",
  atividade: "#e07a7a",
  optativa: "#b8b8b8",
};

/** Roxo na trilha: formativas da Tabela 5 do PPC do BICT (Materiais, Mecânica dos Fluidos, Mecânica dos Sólidos e Eletricidade Aplicada). */
const OBRIGATORIAS_ENGENHARIAS = new Set<string>(FORMATIVAS_COMUNS_AS_ENGENHARIAS);

/** Categoria (cor da legenda) de uma disciplina no currículo do percurso escolhido. */
export function categoriaTrilha(d: Disciplina): CategoriaTrilha {
  // TCC, estágio e atividades complementares: sem créditos de aula.
  if (d.creditos === 0 && !d.optativa) return "atividade";
  // Eletiva neste currículo (ex.: formativa de outra engenharia, que vira eletiva em Transportes).
  if (d.optativa && !d.vagaOptativa) return "optativa";
  if (d.grupo === "comum" && d.engenharias === "bict") return "obrigatoria-bict";
  if (OBRIGATORIAS_ENGENHARIAS.has(d.codigo)) return "obrigatoria-engenharias";
  if (
    d.grupo === "tecnologico" ||
    // Formativa própria de uma engenharia (ex.: Geologia e Ecologia em Transportes).
    (d.grupo === "formativo" && d.engenharias !== "bict") ||
    // Formativa do BICT exigida pela engenharia escolhida (ex.: Fenômenos Térmicos na Aeroespacial).
    (d.grupo === "formativo" && !d.optativa) ||
    d.trilhaEm?.includes("computacao")
  ) {
    return "engenharia-no-bict";
  }
  if (d.grupo === "especifico") return "segundo-ciclo";
  return "optativa";
}
