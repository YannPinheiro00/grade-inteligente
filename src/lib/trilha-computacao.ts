import type { Disciplina, TurnoCurso } from "./grade";
import { FORMATIVAS_OBRIGATORIAS_ENGENHARIAS, periodoDisciplina } from "./grade";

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

/** Categorias da legenda da trilha formativa oficial (docs/trilha/trilha-formativa-bict-computacao.jpg). */
export type CategoriaTrilha =
  | "obrigatoria-bict"
  | "obrigatoria-engenharias"
  | "computacao-no-bict"
  | "engenharia-computacao"
  | "atividade"
  | "optativa";

export const CATEGORIA_TRILHA_ROTULO: Record<CategoriaTrilha, string> = {
  "obrigatoria-bict": "Obrigatória para o BICT",
  "obrigatoria-engenharias": "Obrigatória das engenharias (necessária para formar no BICT)",
  "computacao-no-bict": "Obrigatória da engenharia, cursada no BICT",
  "engenharia-computacao": "Disciplina do 2º ciclo da engenharia",
  atividade: "TCC, estágio ou atividades complementares",
  optativa: "Optativa",
};

/** Cores próximas às da imagem da trilha. */
export const CATEGORIA_TRILHA_COR: Record<CategoriaTrilha, string> = {
  "obrigatoria-bict": "#e9c46a",
  "obrigatoria-engenharias": "#a78bcf",
  "computacao-no-bict": "#6fa8dc",
  "engenharia-computacao": "#6aa84f",
  atividade: "#e07a7a",
  optativa: "#b8b8b8",
};

/** Roxo na trilha: necessárias para formar no BICT e obrigatórias para as engenharias de 2º ciclo. */
const OBRIGATORIAS_ENGENHARIAS = FORMATIVAS_OBRIGATORIAS_ENGENHARIAS;
/** Azul na trilha fora do subnúcleo tecnológico: obrigatórias da Computação cursadas durante o BICT. */
const ELETIVAS_COMPUTACAO = new Set(["BF011"]);

export function categoriaTrilha(d: Disciplina): CategoriaTrilha {
  if (d.creditos === 0 && !d.optativa) return "atividade";
  // Eletiva neste currículo (ex.: formativa de outra engenharia, que vira eletiva em Transportes).
  if (d.optativa && !d.vagaOptativa) return "optativa";
  if (d.grupo === "comum" && d.engenharias === "bict") return "obrigatoria-bict";
  if (OBRIGATORIAS_ENGENHARIAS.has(d.codigo)) return "obrigatoria-engenharias";
  if (
    d.grupo === "tecnologico" ||
    ELETIVAS_COMPUTACAO.has(d.codigo) ||
    // Formativa própria de uma engenharia (ex.: Geologia e Ecologia em Transportes).
    (d.grupo === "formativo" && d.engenharias !== "bict") ||
    // Formativa do BICT exigida pela engenharia escolhida (ex.: Fenômenos Térmicos na Aeroespacial).
    (d.grupo === "formativo" && !d.optativa) ||
    d.trilhaEm?.includes("computacao")
  ) {
    return "computacao-no-bict";
  }
  if (d.grupo === "especifico") return "engenharia-computacao";
  return "optativa";
}
