/**
 * Ramos de aprofundamento para as Optativas I, II e III (10º período) da Engenharia da Computação.
 *
 * Cada ramo corresponde a um dos 5 grupos em que foram reunidas as áreas de atuação da Pesquisa
 * Salarial de Programadores 2026 (Código Fonte TV, https://pesquisa.codigofonte.com.br/2026). Os
 * grupos não têm hierarquia: a ordem da lista é só de identificação. Cada ramo usa
 * exatamente 3 optativas de 60 h do rol oficial do PPC de Computação (seção 7.2, p. 29–30).
 * Ficaram de fora: Tópicos I e II (ementa aberta), Eletrônica Aplicada II (quadro e ementa do PPC
 * divergem: 60 h optativa × 90 h obrigatória) e VHDL (sem relação direta com as 5 áreas).
 *
 * As bases separam o que o PPC cita como "conhecimentos prévios aconselhados" (seção 8.2) do que é
 * recomendação do projeto a partir da ementa. Nada aqui é pré-requisito obrigatório.
 */
import { aprovadaOuCursando } from "./grade";

/** Disciplinas que servem de base para uma optativa, separadas pela origem da indicação. */
export interface BasesOptativa {
  /** Citadas pelo PPC na ementa da optativa (vazio quando o PPC deixa o campo em branco). */
  ppc: string[];
  /** Recomendadas pelo projeto a partir do conteúdo da ementa (obrigatórias do BICT e do 2º ciclo). */
  recomendadas: string[];
}

/** Bases de cada optativa usada nos ramos, por código local (CO…). */
export const BASES_OPTATIVAS: Record<string, BasesOptativa> = {
  CO001: { ppc: [], recomendadas: ["BC016", "CT009", "CT010", "CE005"] }, // Avaliação de Desempenho
  CO003: { ppc: [], recomendadas: ["CE006", "CE012", "CE001", "CE013"] }, // Robótica
  CO004: { ppc: [], recomendadas: ["CE005", "CE011", "CE014"] }, // Redes Industriais e Segurança
  CO005: { ppc: ["BC012", "BF013", "BC020"], recomendadas: ["CT009", "CE010"] }, // Computação Científica
  CO006: { ppc: ["BC012", "BF013"], recomendadas: ["CT004", "CE005", "CT005"] }, // Desenvolvimento Web
  CO007: { ppc: ["BC012", "BF013"], recomendadas: ["CT003", "CE005", "BC008"] }, // Governança de TI
  CO008: { ppc: ["BC012"], recomendadas: ["CT003", "CT011"] }, // Engenharia de Software II
  CO009: { ppc: ["BC012"], recomendadas: ["CT004", "CT010", "CE010"] }, // Banco de Dados II
  CO010: { ppc: [], recomendadas: ["BC016", "BC009", "CT004", "CT008"] }, // Mineração de Dados
  CO012: { ppc: ["BC012"], recomendadas: ["BC009", "BC020", "CE004"] }, // Otimização Linear
};

/** Um ramo de aprofundamento: três optativas escolhidas para uma área de atuação. */
export interface TrilhaEspecializacao {
  /** Identificador do ramo, salvo no planejamento do aluno. */
  id: string;
  /** Nome mostrado na tela. */
  nome: string;
  /** Grupo de áreas de atuação da pesquisa a que o ramo corresponde (sem ordem de importância). */
  area: string;
  /** As 3 optativas, na ordem em que preenchem Optativa I, II e III. */
  optativas: [string, string, string];
  /** Por que essas três optativas atendem à área (texto mostrado ao aluno). */
  justificativa: string;
}

/** Os cinco ramos, um por grupo da pesquisa salarial (a ordem não indica importância). */
export const TRILHAS_ESPECIALIZACAO: TrilhaEspecializacao[] = [
  {
    id: "dados",
    nome: "Engenharia de Dados e Analytics",
    area: "Dados, Analytics e Engenharia de Dados",
    optativas: ["CO009", "CO010", "CO005"],
    justificativa:
      "A passagem de relatórios estáticos para pipelines de dados sustenta alta demanda. Banco de Dados II dá a base dos pipelines (consultas, indexação, concorrência, BD distribuído), Mineração de Dados a camada analítica (classificação, clusters, anomalias) e Computação Científica o processamento paralelo, princípio de frameworks distribuídos como o Spark, que na pesquisa supera a média de nível Pleno/Sênior.",
  },
  {
    id: "devops",
    nome: "DevOps, Cloud e Confiabilidade",
    area: "DevOps, Cloud e Infraestrutura",
    optativas: ["CO007", "CO001", "CO008"],
    justificativa:
      "A pesquisa liga o salto salarial à automação, resiliência e governança em nuvem (Terraform: R$ 17.558,15 no recorte Python). Governança de TI cobre mudanças, nível de serviço, segurança, recuperação e capacidade; Avaliação de Desempenho, medição, filas e planejamento de capacidade; Engenharia de Software II, gerência de configuração e controle de versões, base de infraestrutura como código.",
  },
  {
    id: "arquitetura",
    nome: "Arquitetura de Sistemas e Back-End",
    area: "Sistemas Distribuídos e Arquitetura (Back-End / Liderança Técnica)",
    optativas: ["CO006", "CO009", "CO001"],
    justificativa:
      "A maior valorização está na complexidade arquitetural: Pleno R$ 7.840,74, Sênior R$ 15.635,35 e Especialista/Tech Lead R$ 19.290,08. Desenvolvimento Web cobre aplicações cliente/servidor com banco de dados; Banco de Dados II, concorrência, recuperação e BD distribuído; Avaliação de Desempenho, decisões de arquitetura baseadas em medição (latência, vazão, filas).",
  },
  {
    id: "ia",
    nome: "Engenharia de IA",
    area: "Engenharia e Aplicações de IA",
    optativas: ["CO010", "CO012", "CO006"],
    justificativa:
      "IA em produção exige dados, APIs e engenharia de software (Python e FastAPI em destaque). Mineração de Dados traz os modelos (classificação, clustering, anomalias), Otimização Linear a base matemática do treinamento e Desenvolvimento Web a exposição do modelo como serviço cliente/servidor.",
  },
  {
    id: "qualidade",
    nome: "Automação, Integração e Qualidade",
    area: "Automação, Integração e Qualidade (QA / RPA)",
    optativas: ["CO008", "CO004", "CO003"],
    justificativa:
      "Empresas buscam reduzir falhas em produção e retrabalho manual em sistemas cada vez mais integrados. Engenharia de Software II cobre testes e garantia da qualidade; Redes Industriais e Segurança, integração por protocolos (Modbus, Profibus, IEC 61850, SCADA) e detecção de anomalias; Robótica, automação física com sensores, atuadores, controle e visão.",
  },
];

/** Procura um ramo pelo identificador; devolve null quando nenhum foi escolhido. */
export function trilhaEspecializacao(id: string | null | undefined) {
  return TRILHAS_ESPECIALIZACAO.find((t) => t.id === id) ?? null;
}

/**
 * Qual optativa do ramo ocupa cada vaga genérica (Optativa I, II, III), na mesma lógica da
 * sugestão: vagas já preenchidas (aprovada/cursando) ficam com as optativas do ramo já cursadas e
 * as vagas pendentes recebem as restantes, na ordem do ramo. Vaga preenchida por optativa de fora
 * do ramo fica sem correspondência (mantém o nome genérico).
 */
export function optativasDasVagas(
  ramo: TrilhaEspecializacao | null,
  vagas: string[],
  status: Record<string, string | undefined>,
): Map<string, string> {
  const out = new Map<string, string>();
  if (!ramo) return out;
  // Optativa já aprovada ou em curso.
  const feita = (c: string) => aprovadaOuCursando(status[c]);
  const cursadas = ramo.optativas.filter(feita);
  const restantes = ramo.optativas.filter((c) => !feita(c));
  // Vaga já preenchida recebe uma optativa do ramo já cursada; vaga pendente, a próxima a cursar.
  for (const vaga of vagas) {
    const co = feita(vaga) ? cursadas.shift() : restantes.shift();
    if (co) out.set(vaga, co);
  }
  return out;
}
