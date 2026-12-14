/**
 * Bases aconselhadas: para cada disciplina, quais outras convém cursar antes. Alimentam as setas
 * do fluxograma, a prioridade da sugestão e a previsão de formatura.
 */

/**
 * Origem de cada ligação: "ppc" = conhecimento prévio citado no PPC; "trilha" = seta da trilha formativa
 * oficial do curso (docs/trilha/trilha-formativa-bict-computacao.jpg); "complementar" = sugestão do app,
 * sem fonte documental. Nenhuma é pré-requisito obrigatório de matrícula.
 */
export type TipoLigacao = "ppc" | "trilha" | "complementar";

/**
 * Conhecimentos prévios aconselhados (não são pré-requisitos mandatórios de matrícula), por código
 * local da disciplina. Cobrem o BICT e as engenharias com PPC (Computação, Transportes e
 * Aeroespacial) e orientam a trilha visual do 2º período em diante.
 */
export const BASE_ACONSELHADA: Record<string, { codigo: string; tipo: TipoLigacao }[]> = {
  // ── BICT e Engenharia da Computação, pelo período da trilha formativa.
  // 2º período
  BC009: [{ codigo: "BC007", tipo: "ppc" }],
  BC010: [{ codigo: "BC001", tipo: "ppc" }],
  BC011: [
    { codigo: "BC001", tipo: "ppc" },
    { codigo: "BC007", tipo: "trilha" },
  ],
  BC014: [{ codigo: "BC004", tipo: "complementar" }],
  BC015: [{ codigo: "BC006", tipo: "ppc" }],
  // 3º período
  BC016: [{ codigo: "BC010", tipo: "trilha" }],
  BC017: [
    { codigo: "BC010", tipo: "ppc" },
    { codigo: "BC009", tipo: "trilha" },
    { codigo: "BC007", tipo: "complementar" },
  ],
  BC018: [
    { codigo: "BC011", tipo: "ppc" },
    { codigo: "BC010", tipo: "trilha" },
  ],
  BC019: [{ codigo: "BC011", tipo: "ppc" }],
  BF008: [{ codigo: "BC006", tipo: "trilha" }],
  BF010: [{ codigo: "BC011", tipo: "ppc" }],
  BF012: [{ codigo: "BC012", tipo: "trilha" }],
  // 4º período
  BC020: [
    { codigo: "BC012", tipo: "ppc" },
    { codigo: "BC009", tipo: "trilha" },
    { codigo: "BC010", tipo: "trilha" },
  ],
  BC021: [
    { codigo: "BC010", tipo: "ppc" },
    { codigo: "BC017", tipo: "trilha" },
    { codigo: "BC009", tipo: "complementar" },
  ],
  BC022: [
    { codigo: "BC017", tipo: "ppc" },
    { codigo: "BC018", tipo: "trilha" },
    { codigo: "BC011", tipo: "complementar" },
  ],
  BC023: [
    { codigo: "BC019", tipo: "ppc" },
    { codigo: "BC018", tipo: "trilha" },
  ],
  BF009: [
    { codigo: "BC011", tipo: "ppc" },
    { codigo: "BC017", tipo: "trilha" },
    { codigo: "BC018", tipo: "trilha" },
  ],
  BF011: [
    { codigo: "BC017", tipo: "trilha" },
    { codigo: "BC018", tipo: "trilha" },
    { codigo: "BC022", tipo: "trilha" },
    { codigo: "BC010", tipo: "complementar" },
  ],
  BF013: [{ codigo: "BF012", tipo: "trilha" }],
  // 5º período
  CT001: [
    { codigo: "BF011", tipo: "ppc" },
    { codigo: "BC022", tipo: "complementar" },
  ],
  CT002: [{ codigo: "BC012", tipo: "ppc" }],
  CT003: [
    { codigo: "BC012", tipo: "ppc" },
    { codigo: "BF013", tipo: "trilha" },
  ],
  CT004: [
    { codigo: "BC012", tipo: "ppc" },
    { codigo: "BF013", tipo: "trilha" },
  ],
  CT005: [
    { codigo: "BC012", tipo: "ppc" },
    { codigo: "BF013", tipo: "trilha" },
  ],
  // 6º período
  CT006: [{ codigo: "CT001", tipo: "ppc" }],
  CT007: [{ codigo: "CT002", tipo: "ppc" }],
  CT008: [
    { codigo: "CT005", tipo: "ppc" },
    { codigo: "BC016", tipo: "complementar" },
  ],
  CT009: [{ codigo: "CT002", tipo: "ppc" }],
  CT010: [
    { codigo: "CT005", tipo: "ppc" },
    { codigo: "CT002", tipo: "complementar" },
  ],
  CT011: [
    { codigo: "CT003", tipo: "ppc" },
    { codigo: "CT004", tipo: "trilha" },
    { codigo: "CT005", tipo: "trilha" },
  ],
  // 7º período
  CE001: [
    { codigo: "CT001", tipo: "ppc" },
    { codigo: "CT006", tipo: "complementar" },
  ],
  CE002: [
    { codigo: "BC021", tipo: "ppc" },
    { codigo: "BC009", tipo: "complementar" },
  ],
  CE003: [
    { codigo: "BC009", tipo: "ppc" },
    { codigo: "BF013", tipo: "trilha" },
    { codigo: "CT005", tipo: "complementar" },
  ],
  CE004: [{ codigo: "BC012", tipo: "ppc" }],
  CE005: [
    { codigo: "CT010", tipo: "ppc" },
    { codigo: "CT009", tipo: "trilha" },
  ],
  // 8º período
  CE006: [
    { codigo: "CE002", tipo: "ppc" },
    { codigo: "CE001", tipo: "trilha" },
  ],
  CE007: [{ codigo: "CE002", tipo: "ppc" }],
  CE008: [{ codigo: "CE004", tipo: "ppc" }],
  CE009: [{ codigo: "CE004", tipo: "ppc" }],
  CE010: [
    { codigo: "CE005", tipo: "ppc" },
    { codigo: "CT010", tipo: "complementar" },
  ],
  // 9º período
  CE011: [
    { codigo: "CE006", tipo: "ppc" },
    { codigo: "CE001", tipo: "complementar" },
  ],
  CE012: [
    { codigo: "CT009", tipo: "ppc" },
    { codigo: "CT007", tipo: "complementar" },
  ],
  CE013: [
    { codigo: "CE007", tipo: "ppc" },
    { codigo: "CE003", tipo: "complementar" },
  ],
  CE014: [
    { codigo: "CT010", tipo: "ppc" },
    { codigo: "CE008", tipo: "trilha" },
    { codigo: "CT009", tipo: "complementar" },
  ],
  CE015: [
    { codigo: "CE009", tipo: "ppc" },
    { codigo: "CT005", tipo: "complementar" },
  ],
  // 10º período
  CE017: [{ codigo: "CE016", tipo: "ppc" }],
  // Optativas do rol (grupo "optativa-computacao"): critério do TCC (seção 4.2.1), as arestas do PPC
  // cujo destino é uma optativa do rol não entram aqui, para não contar no n_d da prioridade. O aluno
  // cursa só 3 das 14 optativas; contá-las como dependentes certas inflaria a prioridade das bases
  // (Fundamentos da Computação passaria de 7 para 13). São 10 arestas: Fundamentos da Computação → 6
  // optativas, AED I → 3 e Cálculo Numérico → Computação Científica. Ficam em BASES_OPTATIVAS
  // (trilhas-especializacao.ts) e aparecem no quadro do ramo de aprofundamento. Aqui só complementares.
  CO001: [
    { codigo: "CT010", tipo: "complementar" },
    { codigo: "BC016", tipo: "complementar" },
  ],
  CO002: [{ codigo: "CT001", tipo: "complementar" }],
  CO003: [{ codigo: "CE006", tipo: "complementar" }],
  CO004: [{ codigo: "CE005", tipo: "complementar" }],
  CO006: [
    { codigo: "CT003", tipo: "complementar" },
    { codigo: "CT004", tipo: "complementar" },
  ],
  CO008: [{ codigo: "CT003", tipo: "complementar" }],
  CO009: [{ codigo: "CT004", tipo: "complementar" }],
  CO010: [
    { codigo: "CT004", tipo: "complementar" },
    { codigo: "BC016", tipo: "complementar" },
  ],
  CO011: [
    { codigo: "CT002", tipo: "complementar" },
    { codigo: "CT007", tipo: "complementar" },
  ],
  CO012: [{ codigo: "BC009", tipo: "complementar" }],
  // Engenharia de Transportes: o PPC não define pré-requisitos nem conhecimentos prévios; estas
  // ligações são inferidas do conteúdo das ementas (sugestão do app, por isso "complementar").
  TR101: [
    { codigo: "TR001", tipo: "complementar" },
    { codigo: "TR003", tipo: "complementar" },
  ],
  TR102: [{ codigo: "BC008", tipo: "complementar" }],
  TR103: [{ codigo: "BC003", tipo: "complementar" }],
  TR105: [{ codigo: "BF009", tipo: "complementar" }],
  TR106: [
    { codigo: "BC016", tipo: "complementar" },
    { codigo: "BC008", tipo: "complementar" },
  ],
  TR107: [{ codigo: "TR105", tipo: "complementar" }],
  TR108: [
    { codigo: "TR103", tipo: "complementar" },
    { codigo: "BC012", tipo: "complementar" },
  ],
  TR109: [
    { codigo: "TR104", tipo: "complementar" },
    { codigo: "BC008", tipo: "complementar" },
  ],
  TR110: [{ codigo: "TR105", tipo: "complementar" }],
  TR201: [
    { codigo: "TR101", tipo: "complementar" },
    { codigo: "BF008", tipo: "complementar" },
  ],
  TR202: [{ codigo: "TR104", tipo: "complementar" }],
  TR203: [{ codigo: "BC012", tipo: "complementar" }],
  TR204: [{ codigo: "TR104", tipo: "complementar" }],
  TR205: [{ codigo: "TR107", tipo: "complementar" }],
  TR206: [
    { codigo: "TR002", tipo: "complementar" },
    { codigo: "BC005", tipo: "complementar" },
  ],
  TR207: [
    { codigo: "TR202", tipo: "complementar" },
    { codigo: "BC008", tipo: "complementar" },
  ],
  TR208: [{ codigo: "TR104", tipo: "complementar" }],
  TR209: [
    { codigo: "TR105", tipo: "complementar" },
    { codigo: "TR101", tipo: "complementar" },
  ],
  TR210: [
    { codigo: "TR104", tipo: "complementar" },
    { codigo: "BC016", tipo: "complementar" },
    { codigo: "BC008", tipo: "complementar" },
  ],
  TR211: [
    { codigo: "TR103", tipo: "complementar" },
    { codigo: "TR201", tipo: "complementar" },
  ],
  TR212: [
    { codigo: "TR210", tipo: "complementar" },
    { codigo: "BC016", tipo: "complementar" },
    { codigo: "TR102", tipo: "complementar" },
  ],
  TR213: [
    { codigo: "TR201", tipo: "complementar" },
    { codigo: "TR103", tipo: "complementar" },
  ],
  TR214: [{ codigo: "TR205", tipo: "complementar" }],
  TR222: [{ codigo: "TR221", tipo: "complementar" }],
  // ── Engenharia Aeroespacial: conhecimentos prévios aconselhados das ementas do PPC (p. 37 em diante).
  // Formativas exigidas pela Aeroespacial, com as bases da ementa do PPC (Tab. 01).
  BF016: [{ codigo: "BC011", tipo: "ppc" }],
  TR003: [
    { codigo: "BC011", tipo: "ppc" },
    { codigo: "BC010", tipo: "ppc" },
  ],
  AE105: [{ codigo: "BF009", tipo: "ppc" }],
  AE106: [{ codigo: "BF011", tipo: "ppc" }],
  AE107: [{ codigo: "AE101", tipo: "ppc" }],
  AE108: [{ codigo: "BC012", tipo: "ppc" }],
  AE109: [{ codigo: "AE106", tipo: "ppc" }],
  AE111: [{ codigo: "AE101", tipo: "ppc" }],
  AE112: [{ codigo: "BC002", tipo: "ppc" }],
  AE202: [{ codigo: "AE110", tipo: "ppc" }],
  // A ementa cita "Resistência dos Materiais II", que não existe na matriz: usa-se a I.
  AE204: [
    { codigo: "BF008", tipo: "ppc" },
    { codigo: "TR003", tipo: "ppc" },
  ],
  AE205: [{ codigo: "AE110", tipo: "ppc" }],
  AE206: [
    { codigo: "AE107", tipo: "ppc" },
    { codigo: "AE109", tipo: "ppc" },
  ],
  AE207: [
    { codigo: "AE107", tipo: "ppc" },
    { codigo: "AE109", tipo: "ppc" },
  ],
  AE212: [{ codigo: "AE105", tipo: "ppc" }],
  AE213: [{ codigo: "BC012", tipo: "ppc" }],
  AE214: [
    { codigo: "AE107", tipo: "ppc" },
    { codigo: "AE207", tipo: "ppc" },
  ],
  AE216: [
    { codigo: "BF009", tipo: "ppc" },
    { codigo: "AE105", tipo: "ppc" },
  ],
  AE217: [
    { codigo: "AE103", tipo: "ppc" },
    { codigo: "AE105", tipo: "ppc" },
  ],
};

/**
 * Bases que contam para a ordem do curso: as do PPC e as da trilha formativa, sem as
 * complementares (sugestões do app). Usada pelo motor, pela previsão e pelo fluxograma.
 */
export function basesObrigatorias(codigo: string): string[] {
  return (BASE_ACONSELHADA[codigo] ?? [])
    .filter((b) => b.tipo !== "complementar")
    .map((b) => b.codigo);
}
