/**
 * Dificuldade estimada de cada componente, em três níveis.
 *
 * NÃO vem dos PPCs: é uma estimativa revisável, usada só para equilibrar a carga do semestre
 * (limite de disciplinas pesadas) e para informar o aluno. Critérios:
 *  - pesada: disciplinas de matemática (cálculos, geometria analítica, álgebra linear, estatística,
 *    cálculo numérico, EDOs, matemática discreta) e teorias avançadas (sinais, controle, linguagens
 *    formais, compiladores, computação gráfica, processamento de imagens);
 *  - moderada: físicas (inclusive mecânicas e eletromagnetismo), químicas, conteúdo técnico com
 *    cálculo ou programação e disciplinas de sistemas com projeto;
 *  - leve: leitura, escrita, gestão, humanidades, laboratórios curtos e atividades.
 * Reprovação anterior faz uma leve virar moderada (nunca pesada), e o aluno pode corrigir cada uma
 * manualmente.
 */

/** Os três níveis de dificuldade usados na sugestão e no limite de pesadas por semestre. */
export type NivelDificuldade = "leve" | "moderada" | "pesada";

/** Motivos curtos exibidos ao aluno. */
const M = {
  baseExatas: "base de matemática com muita reprovação",
  fisica: "física com cálculos",
  teoriaAvancada: "teoria matemática avançada",
  teoriaComputacao: "teoria da computação abstrata",
  programacao: "programação e lógica",
  tecnica: "conteúdo técnico com cálculos",
  sistemas: "sistemas computacionais com projeto prático",
  cargaCadeia: "carga de 90 h e cadeia longa de bases",
  matematica: "matemática aplicada",
  quimica: "química com cálculos",
  laboratorio: "laboratório ou prática",
  humanas: "leitura, escrita ou gestão",
  atividade: "atividade de curso (sem aula regular)",
  aberta: "conteúdo varia conforme a oferta",
} as const;

/** Nível e motivo de uma disciplina. */
type Entrada = [NivelDificuldade, string];

/** Classificação de cada disciplina, pelo código local, agrupada por núcleo e por curso. */
export const DIFICULDADE: Record<string, Entrada> = {
  // Núcleo comum do BICT
  BC001: ["pesada", M.baseExatas], // Cálculo Diferencial
  BC002: ["leve", M.humanas], // Ciência, Tecnologia e Sociedade
  BC003: ["leve", M.laboratorio], // Desenho Computacional
  BC004: ["leve", M.humanas], // Práticas de Leitura e Escrita
  BC005: ["leve", M.humanas], // Meio Ambiente e Sustentabilidade
  BC006: ["moderada", M.quimica], // Química Geral e Inorgânica
  BC007: ["pesada", M.baseExatas], // Vetores e Geometria Analítica
  BC008: ["leve", M.humanas], // Administração e Economia
  BC009: ["pesada", M.baseExatas], // Álgebra Linear
  BC010: ["pesada", M.baseExatas], // Cálculo Integral
  BC011: ["moderada", M.fisica], // Fenômenos Mecânicos
  BC012: ["moderada", M.programacao], // Fundamentos da Computação
  BC013: ["leve", M.humanas], // Fundamentos de Segurança no Trabalho
  BC014: ["leve", M.humanas], // Metodologia da Pesquisa Científica
  BC015: ["leve", M.laboratorio], // Química Experimental
  BC016: ["pesada", M.baseExatas], // Introdução à Probabilidade e Estatística
  BC017: ["pesada", M.baseExatas], // Funções de Várias Variáveis
  BC018: ["moderada", M.fisica], // Oscilações, Ondas e Óptica
  BC019: ["leve", M.laboratorio], // Física Experimental I
  BC020: ["pesada", M.baseExatas], // Cálculo Numérico
  BC021: ["pesada", M.teoriaAvancada], // Equações Diferenciais Ordinárias I
  BC022: ["moderada", M.fisica], // Fenômenos Eletromagnéticos
  BC023: ["leve", M.laboratorio], // Física Experimental II
  BC024: ["leve", M.atividade], // Trabalho de Conclusão de Curso (BICT)
  BC025: ["leve", M.atividade], // Atividades Acadêmicas Complementares (BICT)

  // Formativo (eletivas do BICT e obrigatórias das engenharias)
  BF001: ["leve", M.humanas], // Empreendedorismo e Inovação
  BF002: ["leve", M.humanas], // Gestão de Pequenas Empresas de Base Tecnológica
  BF003: ["leve", M.humanas], // Direito Administrativo
  BF004: ["leve", M.humanas], // Direito Constitucional
  BF005: ["leve", M.quimica], // Química Aplicada
  BF006: ["moderada", M.quimica], // Fundamentos de Química Orgânica e Biotecnologia
  BF007: ["moderada", M.quimica], // Físico-química Fundamental
  BF008: ["moderada", M.tecnica], // Ciência e Tecnologia dos Materiais
  BF009: ["moderada", M.fisica], // Mecânica dos Fluidos
  BF010: ["moderada", M.fisica], // Mecânica dos Sólidos
  BF011: ["moderada", M.tecnica], // Eletricidade Aplicada
  BF012: ["leve", M.laboratorio], // Laboratório de Programação
  BF013: ["moderada", M.programacao], // Algoritmos e Estruturas de Dados I
  BF014: ["leve", M.matematica], // Análise de Dados
  BF015: ["moderada", M.programacao], // Computação Científica
  BF016: ["moderada", M.fisica], // Fenômenos Térmicos
  BF017: ["moderada", M.fisica], // Tópicos de Física Moderna
  BF018: ["moderada", M.fisica], // Tópicos em Mecânica Analítica
  BF019: ["pesada", M.teoriaAvancada], // Tópicos em Física Matemática
  BF020: ["moderada", M.programacao], // Tópicos em Física Computacional
  BF021: ["leve", M.humanas], // Práticas de Leitura e Escrita em Inglês
  BF022: ["pesada", M.teoriaAvancada], // Funções de uma Variável Complexa
  BF023: ["pesada", M.teoriaAvancada], // Equações Diferenciais Parciais
  BF024: ["pesada", M.teoriaAvancada], // Dinâmica não-Linear e Caos

  // Generalista (eletivas livres do BICT)
  BG001: ["leve", M.programacao], // Introdução ao Desenvolvimento de Sistemas Web
  BG002: ["leve", M.humanas], // Governança de Tecnologia da Informação
  BG003: ["leve", M.humanas], // Educação Ambiental
  BG004: ["leve", M.humanas], // Gestão de Projetos
  BG005: ["leve", M.humanas], // Gestão de Desenvolvimento de Produtos
  BG006: ["leve", M.laboratorio], // Laboratório de Química Aplicada
  BG007: ["moderada", M.quimica], // Fundamentos de Química de Alimentos
  BG008: ["leve", M.quimica], // Introdução a Química Verde e Química Sustentável
  BG009: ["leve", M.humanas], // Linguagem Brasileira de Sinais
  BG010: ["leve", M.humanas], // Escrita Acadêmica e Profissional
  BG011: ["leve", M.humanas], // Português Instrumental
  BG012: ["moderada", M.matematica], // Planejamento e Otimização de Experimentos
  BG013: ["moderada", M.tecnica], // Planejamento, Programação e Controle da Produção
  BG014: ["leve", M.humanas], // Políticas Públicas
  BG015: ["leve", M.matematica], // Fundamentos de Matemática
  BG016: ["pesada", M.teoriaAvancada], // Equações Diferenciais Ordinárias II
  BG017: ["pesada", M.teoriaAvancada], // Introdução ao Cálculo Estocástico
  BG018: ["moderada", M.aberta], // Tópicos em Ciência e Tecnologia I
  BG019: ["moderada", M.aberta], // Tópicos em Ciência e Tecnologia II

  // Tecnológico de Computação (cursado no BICT)
  CT001: ["moderada", M.tecnica], // Eletrônica Aplicada
  CT002: ["moderada", M.tecnica], // Circuitos Digitais
  CT003: ["leve", M.humanas], // Engenharia de Software
  CT004: ["moderada", M.programacao], // Banco de Dados
  CT005: ["moderada", M.programacao], // Paradigmas de Programação
  CT006: ["moderada", M.laboratorio], // Laboratório de Eletrônica Aplicada
  CT007: ["leve", M.laboratorio], // Laboratório de Circuitos Digitais
  CT008: ["moderada", M.programacao], // Inteligência Artificial
  CT009: ["moderada", M.sistemas], // Arquitetura de Computadores
  CT010: ["moderada", M.sistemas], // Sistemas Operacionais
  CT011: ["moderada", M.sistemas], // Projeto e Desenvolvimento de Software

  // Núcleo específico da Engenharia da Computação
  CE001: ["moderada", M.tecnica], // Instrumentação
  CE002: ["pesada", M.teoriaAvancada], // Análise de Sistemas Lineares
  CE003: ["pesada", M.teoriaAvancada], // Computação Gráfica
  CE004: ["pesada", M.teoriaComputacao], // Lógica e Matemática Discreta
  CE005: ["pesada", M.cargaCadeia], // Comunicação de Dados e Redes de Computadores
  CE006: ["pesada", M.teoriaAvancada], // Engenharia de Controle
  CE007: ["pesada", M.teoriaAvancada], // Processamento Digital de Sinais
  CE008: ["pesada", M.teoriaComputacao], // Métodos Formais
  CE009: ["pesada", M.teoriaComputacao], // Linguagens Formais e Autômatos
  CE010: ["moderada", M.sistemas], // Sistemas Distribuídos
  CE011: ["moderada", M.tecnica], // Automação Industrial
  CE012: ["moderada", M.sistemas], // Sistemas Embarcados
  CE013: ["pesada", M.teoriaAvancada], // Processamento de Imagens
  CE014: ["moderada", M.sistemas], // Sistemas de Tempo Real
  CE015: ["pesada", M.teoriaComputacao], // Compiladores
  CE016: ["leve", M.atividade], // Trabalho de Conclusão do Curso I
  CE017: ["leve", M.atividade], // Trabalho de Conclusão do Curso II
  CE018: ["leve", M.atividade], // Estágio Supervisionado
  CE019: ["leve", M.atividade], // Atividades Complementares
  OP001: ["moderada", M.aberta], // Optativa I
  OP002: ["moderada", M.aberta], // Optativa II
  OP003: ["moderada", M.aberta], // Optativa III

  // Optativas da Computação
  CO001: ["moderada", M.sistemas], // Avaliação de Desempenho de Sistemas Computacionais
  CO002: ["moderada", M.tecnica], // Eletrônica Aplicada II
  CO003: ["moderada", M.tecnica], // Princípios e Aplicações de Robótica
  CO004: ["moderada", M.sistemas], // Redes Industriais e Segurança
  CO005: ["moderada", M.programacao], // Computação Científica
  CO006: ["leve", M.programacao], // Desenvolvimento de Sistemas Web
  CO007: ["leve", M.humanas], // Governança de Tecnologia da Informação
  CO008: ["leve", M.humanas], // Engenharia de Software II
  CO009: ["moderada", M.programacao], // Banco de Dados II
  CO010: ["moderada", M.programacao], // Mineração de Dados e Aplicações na Engenharia
  CO011: ["moderada", M.tecnica], // VHDL e Sistemas Digitais Moderno
  CO012: ["pesada", M.teoriaAvancada], // Otimização Linear
  CO013: ["moderada", M.aberta], // Tópicos em Engenharia da Computação I
  CO014: ["moderada", M.aberta], // Tópicos em Engenharia da Computação II

  // Engenharia de Transportes (sem disciplinas de matemática pesada no 2º ciclo)
  TR001: ["moderada", M.tecnica], // Geologia
  TR002: ["leve", M.humanas], // Ecologia
  TR003: ["moderada", M.fisica], // Resistência dos Materiais
  TR101: ["moderada", M.tecnica], // Geotecnia
  TR102: ["leve", M.humanas], // Articulação Estratégica em Ambientes Empresariais
  TR103: ["moderada", M.tecnica], // Topografia
  TR104: ["leve", M.humanas], // Fundamentos da Engenharia de Transportes
  TR105: ["moderada", M.fisica], // Hidráulica
  TR106: ["leve", M.humanas], // Planejamento e Controle de Processos
  TR107: ["moderada", M.tecnica], // Obras Hidráulicas Costeiras
  TR108: ["moderada", M.tecnica], // Sensoriamento Remoto e Geoprocessamento
  TR109: ["leve", M.humanas], // Gestão de Projetos de Sistemas de Transporte
  TR110: ["moderada", M.tecnica], // Manejo e Drenagem de Águas Pluviais
  TR201: ["moderada", M.tecnica], // Pavimentação Rodoviária, Ferroviária e Portuária
  TR202: ["leve", M.humanas], // Logística
  TR203: ["leve", M.humanas], // Sistemas de Informação
  TR204: ["moderada", M.matematica], // Gestão de Transporte de Cargas e Roteirização
  TR205: ["moderada", M.tecnica], // Projetos Hidroviários e Portuários
  TR206: ["leve", M.humanas], // Aspectos e Impactos Ambientais
  TR207: ["leve", M.humanas], // Noções de Afretamento e Comércio Exterior
  TR208: ["leve", M.humanas], // Legislação e Normas
  TR209: ["moderada", M.tecnica], // Dragagem
  TR210: ["moderada", M.matematica], // Economia dos Transportes
  TR211: ["moderada", M.tecnica], // Projetos de Estradas
  TR212: ["leve", M.humanas], // Inteligência de Mercado
  TR213: ["moderada", M.tecnica], // Projetos Ferroviários
  TR214: ["leve", M.laboratorio], // Práticas em Estruturas Portuárias
  TR221: ["leve", M.atividade], // TCC I (Transportes)
  TR222: ["leve", M.atividade], // TCC II (Transportes)
  TR223: ["leve", M.atividade], // Atividades Complementares (Transportes)
  TR224: ["leve", M.atividade], // Estágio Supervisionado (Transportes)
  TR301: ["moderada", M.aberta], // Optativa I (Transportes)
  TR302: ["moderada", M.aberta], // Optativa II (Transportes)
  TR303: ["moderada", M.aberta], // Optativa III (Transportes)
  // ── Engenharia Aeroespacial (mesmo critério: matemática pesada, física moderada).
  AE101: ["pesada", M.teoriaAvancada], // Introdução a Sinais e Sistemas Lineares
  AE102: ["moderada", M.tecnica], // Instrumentação
  AE103: ["moderada", M.quimica], // Combustíveis Avançados
  AE104: ["pesada", M.teoriaAvancada], // Introdução à Mecânica Orbital (pesada, a pedido do autor)
  AE105: ["moderada", M.fisica], // Mecânica dos Fluidos II
  AE106: ["moderada", M.tecnica], // Eletrônica Aplicada
  AE107: ["pesada", M.teoriaAvancada], // Engenharia de Controle
  AE108: ["moderada", M.programacao], // Inteligência Artificial
  AE109: ["moderada", M.laboratorio], // Laboratório de Eletrônica Aplicada
  AE110: ["moderada", M.tecnica], // Circuitos Digitais
  AE111: ["moderada", M.tecnica], // Introdução à Telemetria Aeroespacial
  AE112: ["leve", M.humanas], // Governança e Cidadania
  AE201: ["leve", M.humanas], // Tópicos de Operações em Centros Espaciais
  AE202: ["moderada", M.sistemas], // Arquitetura de Computadores
  AE203: ["pesada", M.teoriaAvancada], // Processamento Digital de Sinais
  AE204: ["moderada", M.tecnica], // Materiais de Uso Aeroespacial
  AE205: ["leve", M.laboratorio], // Laboratório de Circuitos Digitais
  AE206: ["leve", M.laboratorio], // Laboratório de Controle
  AE207: ["moderada", M.sistemas], // Sistemas Embarcados
  AE208: ["moderada", M.tecnica], // Introdução à Tecnologia de Foguetes
  AE209: ["moderada", M.tecnica], // Automação de Sistemas
  AE210: ["leve", M.humanas], // Planejamento Estratégico
  AE211: ["leve", M.humanas], // Logística
  AE212: ["moderada", M.fisica], // Princípios de Aerodinâmica
  AE213: ["leve", M.humanas], // Governança de Tecnologia da Informação
  AE214: ["moderada", M.sistemas], // Projeto de Satélite
  AE215: ["leve", M.humanas], // Negociação e Processo Decisório
  AE216: ["pesada", M.matematica], // Fluidodinâmica Computacional
  AE217: ["moderada", M.fisica], // Introdução a Sistemas Propulsivos
  AE221: ["leve", M.atividade], // Trabalho de Conclusão de Curso (Aeroespacial)
  AE222: ["leve", M.atividade], // Estágio Supervisionado (Aeroespacial)
  AE223: ["leve", M.atividade], // Atividades Complementares (Aeroespacial)
  AE301: ["moderada", M.aberta], // Optativa I (Aeroespacial)
  AE302: ["moderada", M.aberta], // Optativa II (Aeroespacial)
  AE303: ["moderada", M.aberta], // Optativa III (Aeroespacial)
};

/** Nome de cada nível para a tela. */
export const ROTULO_NIVEL: Record<NivelDificuldade, string> = {
  leve: "Fácil",
  moderada: "Intermediária",
  pesada: "Difícil",
};

// Níveis do mais leve ao mais pesado, para subir ou comparar níveis.
const ORDEM: NivelDificuldade[] = ["leve", "moderada", "pesada"];
/**
 * Ajuste por reprovação anterior: sobe um nível, mas no máximo até moderada. Assim a reprovação
 * não transforma uma disciplina em pesada, nem a tira da sugestão pelo limite de pesadas.
 */
export function subirNivelPorReprovacao(n: NivelDificuldade): NivelDificuldade {
  const max = ORDEM.indexOf("moderada");
  return ORDEM[Math.max(ORDEM.indexOf(n), Math.min(ORDEM.indexOf(n) + 1, max))]!;
}
