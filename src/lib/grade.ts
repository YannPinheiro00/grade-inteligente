import {
  DIFICULDADE,
  ROTULO_NIVEL,
  subirNivelPorReprovacao,
  type NivelDificuldade,
} from "./dificuldade";
import { BASE_ACONSELHADA } from "./bases-aconselhadas";
import { CATALOGO_PPC } from "./catalogo-ppc";

export type Turno = "manha" | "tarde" | "noite";
export type TurnoCurso = "matutino" | "noturno";
export type Disponibilidade =
  "integral" | "manha-tarde" | "noite" | "trabalha-manha" | "trabalha-tarde";
/** "bict" = concluir só o BICT, na formação generalista (Núcleo Eletivo Generalista, PPC BICT p. 34). */
export type Engenharia =
  "bict" | "civil" | "computacao" | "transportes" | "aeroespacial" | "ambiental" | "mecanica";

export interface Disciplina {
  codigo: string;
  nome: string;
  periodo: number;
  creditos: number;
  preReq: string[];
  turnos: Turno[];
  engenharias: Engenharia[] | "bict";
  optativa?: boolean;
  grupo?:
    | "comum"
    | "formativo"
    | "generalista"
    | "tecnologico"
    | "especifico"
    | "optativa-computacao"
    | "optativa-transportes"
    | "optativa-aeroespacial";
  cargaHoraria?: number;
  creditosTeoricos?: number;
  creditosPraticos?: number;
  periodoNoturno?: number;
  fonte?: string;
  notaTurno?: string;
  exigeNorma?: boolean;
  /** Códigos do componente no SIGAA/UFMA (observados em históricos). */
  codigosSigaa?: string[];
  /** Nomes como o SIGAA escreve, quando diferem do PPC. */
  nomesAlternativos?: string[];
  /**
   * Eletiva no BICT, mas obrigatória para estas engenharias e cursada durante o BICT (azul na trilha
   * formativa da Computação): entra no fluxograma, no motor e na previsão.
   */
  trilhaEm?: Engenharia[];
  /** Vaga genérica (Optativa I, II, III) preenchida por qualquer optativa do 2º ciclo. */
  vagaOptativa?: boolean;
  /** Área de concentração de uma optativa sugerida pelo PPC (ex.: Transportes, Tab. 08). */
  areaOptativa?: string;
  /** Período diferente numa engenharia específica (ex.: quando um PPC sugere outro semestre). */
  periodoEm?: Partial<Record<Engenharia, { periodo: number; periodoNoturno?: number }>>;
  /** Nome usado pelo PPC de uma engenharia específica (quando um PPC usa outro nome para a mesma disciplina). */
  nomeEm?: Partial<Record<Engenharia, string>>;
}

/** Duração regular prevista para o BICT por turno de matrícula. */
export const DURACAO_BICT: Record<TurnoCurso, number> = { matutino: 6, noturno: 7 };

/** Semestres da trilha BICT + Engenharia da Computação (4 semestres de 2º ciclo após o BICT). */
export const DURACAO_TRILHA: Record<TurnoCurso, number> = { matutino: 10, noturno: 11 };
/** Semestres da matriz para o percurso escolhido: só o BICT ou a trilha até a engenharia. */
export function duracaoPercurso(eng: Engenharia, turno: TurnoCurso): number {
  return eng === "bict" ? DURACAO_BICT[turno] : DURACAO_TRILHA[turno];
}

/** `temPPC`: há PPC do 2º ciclo cadastrado; as demais mostram só o BICT. */
export const ENGENHARIAS: { id: Engenharia; nome: string; curto: string; temPPC: boolean }[] = [
  { id: "computacao", nome: "Engenharia de Computação", curto: "Computação", temPPC: true },
  { id: "transportes", nome: "Engenharia de Transportes", curto: "Transportes", temPPC: true },
  { id: "aeroespacial", nome: "Engenharia Aeroespacial", curto: "Aeroespacial", temPPC: true },
  { id: "civil", nome: "Engenharia Civil", curto: "Civil", temPPC: false },
  { id: "mecanica", nome: "Engenharia Mecânica", curto: "Mecânica", temPPC: false },
  {
    id: "ambiental",
    nome: "Engenharia Ambiental e Sanitária",
    curto: "Ambiental e Sanitária",
    temPPC: false,
  },
  {
    id: "bict",
    nome: "Só concluir o BICT (formação generalista)",
    curto: "BICT generalista",
    temPPC: true,
  },
];

export const DISPONIBILIDADES: {
  id: Disponibilidade;
  nome: string;
  desc: string;
  turnos: Turno[];
}[] = [
  {
    id: "integral",
    nome: "Dia todo",
    desc: "Manhã, tarde e noite",
    turnos: ["manha", "tarde", "noite"],
  },
  { id: "manha-tarde", nome: "Diurno", desc: "Manhã e tarde", turnos: ["manha", "tarde"] },
  {
    id: "trabalha-manha",
    nome: "Trabalho de manhã",
    desc: "Tarde e noite livres",
    turnos: ["tarde", "noite"],
  },
  {
    id: "trabalha-tarde",
    nome: "Trabalho à tarde",
    desc: "Manhã e noite livres",
    turnos: ["manha", "noite"],
  },
  { id: "noite", nome: "Só à noite", desc: "Trabalho o dia todo", turnos: ["noite"] },
];

/** UFMA: 26 CR por semestre sem pedido à coordenação. */
export const LIMITE_CR_UFMA = 26;
/** Horários de 50 min por dia (Guia do Estudante UFMA), seg–sex. */
export const HORARIOS_POR_DIA: Record<Turno, number> = { manha: 6, tarde: 6, noite: 4 };
export const DIAS_LETIVOS = 5;
export const CAPACIDADE_TURNO: Record<Turno, number> = {
  manha: HORARIOS_POR_DIA.manha * DIAS_LETIVOS,
  tarde: HORARIOS_POR_DIA.tarde * DIAS_LETIVOS,
  noite: HORARIOS_POR_DIA.noite * DIAS_LETIVOS,
};
/** Aulas semanais: carga horária / 15 semanas (fallback: créditos). */
export function aulasSemanais(d: { cargaHoraria?: number; creditos: number }): number {
  return d.cargaHoraria ? Math.ceil(d.cargaHoraria / 15) : d.creditos;
}

export const DISCIPLINAS: Disciplina[] = CATALOGO_PPC;

export const GRUPO_LABEL = {
  comum: "BICT · Núcleo comum",
  formativo: "BICT · Núcleo formativo",
  generalista: "BICT · Eletivas generalistas",
  tecnologico: "BICT · Núcleo Tecnológico (subnúcleo Computação)",
  especifico: "Computação · Núcleo específico",
  "optativa-computacao": "Computação · Optativas",
  "optativa-transportes": "Transportes · Optativas",
  "optativa-aeroespacial": "Aeroespacial · Optativas",
};

/** Nome curto da engenharia a partir do nome completo (padrão: Computação). */
export function curtoDaEngenharia(nome?: string): string {
  return ENGENHARIAS.find((e) => e.nome === nome)?.curto ?? "Computação";
}

/**
 * Rótulos dos núcleos para a engenharia escolhida. O 5º–6º período segue o termo do PPC da
 * Computação (p. 23): "Núcleo Tecnológico (subnúcleo …)".
 */
export function rotulosGrupo(nomeEngenharia?: string): Record<string, string> {
  const curto = curtoDaEngenharia(nomeEngenharia);
  return {
    ...GRUPO_LABEL,
    tecnologico: `BICT · Núcleo Tecnológico (subnúcleo ${curto})`,
    especifico: `${curto} · Núcleo específico`,
  };
}

export function periodoDisciplina(d: Disciplina, turnoCurso: TurnoCurso): number {
  return turnoCurso === "noturno" ? (d.periodoNoturno ?? d.periodo) : d.periodo;
}

/** Ordena o hall pelo período a que o componente pertence (matriz noturna quando for o caso) e, dentro do período, pelo nome. */
export function ordenarPorPeriodo(lista: Disciplina[], turnoCurso: TurnoCurso): Disciplina[] {
  return [...lista].sort((a, b) => {
    const pa = periodoDisciplina(a, turnoCurso);
    const pb = periodoDisciplina(b, turnoCurso);
    if (pa !== pb) return pa - pb;
    return a.nome.localeCompare(b.nome, "pt-BR");
  });
}

export type Categoria = "calculo" | "fisica" | "quimica" | "obrigatoria" | "optativa";
export const CATEGORIA_LABEL: Record<Categoria, string> = {
  calculo: "Cálculo",
  fisica: "Física",
  quimica: "Química",
  obrigatoria: "Demais da trilha",
  optativa: "Optativas",
};

export function categoria(d: Disciplina): Categoria {
  if (d.optativa) return "optativa";
  if (/Cálculo|Equações Diferenciais|Funções de Várias Variáveis/.test(d.nome)) return "calculo";
  if (/Física|Fenômenos Mecânicos|Oscilações, Ondas|Fenômenos Eletromagnéticos/.test(d.nome))
    return "fisica";
  if (/Química/i.test(d.nome)) return "quimica";
  return "obrigatoria";
}

/**
 * Formativas do BICT exigidas por Transportes (PPC Transportes p. 25 e Tab. 05: 270 h): Ciência dos
 * Materiais, Mecânica dos Fluidos, Resistência dos Materiais, Geologia e Ecologia. Mecânica dos Sólidos não é exigida.
 * As demais formativas obrigatórias de outras engenharias viram eletivas para Transportes.
 */
const FORMATIVAS_TRANSPORTES = new Set(["BF008", "BF009", "TR001", "TR002", "TR003"]);

/**
 * Eletivas do BICT que a Tab. 08 do PPC de Transportes também sugere como optativas: para Transportes,
 * contam como opção para as vagas Optativa I, II e III.
 */
const OPTATIVAS_BICT_TRANSPORTES = new Set(["BF001", "BF003"]); // Empreendedorismo e Inovação; Direito Administrativo

/**
 * Formativas do BICT exigidas pela Aeroespacial (PPC Aeroespacial p. 30–31, Tab. 01: 330 h): Ciência e
 * Tecnologia dos Materiais, Fenômenos Térmicos, Mecânica dos Sólidos, Resistência dos Materiais I,
 * Mecânica dos Fluidos e Eletricidade Aplicada. As demais formativas viram eletivas.
 */
const FORMATIVAS_AEROESPACIAL = new Set(["BF008", "BF016", "BF010", "TR003", "BF009", "BF011"]);

/**
 * Disciplinas do BICT que a Aeroespacial põe em outro núcleo: Laboratório de Programação integra o
 * núcleo tecnológico (5º, Tab. 02) e Direito Administrativo, o 2º ciclo (7º, Tab. 03).
 */
const BICT_NA_AEROESPACIAL: Record<
  string,
  Pick<Disciplina, "grupo" | "periodo" | "periodoNoturno">
> = {
  // No noturno, Laboratório de Programação (30 h, base no 2º) fica no 5º para aliviar o 6º.
  BF012: { grupo: "tecnologico", periodo: 5, periodoNoturno: 5 },
  BF003: { grupo: "especifico", periodo: 7, periodoNoturno: 11 },
  // Atividades complementares do BICT no 6º período, como no fluxograma do Fluxo BICT.
  BC025: { grupo: "comum", periodo: 6, periodoNoturno: 7 },
};

/**
 * Noturno da Aeroespacial redistribuído por horas, quantidade e peso das disciplinas. O BICT noturno
 * vai até o 7º período e o 2º ciclo começa no 8º. No bloco BICT + núcleo tecnológico, Governança e
 * Cidadania (a mais leve) foi puxada para o 4º e Laboratório de Programação para o 5º; Mecânica
 * Orbital (30 h) fica no 6º, junto com o TCC do BICT, e o 7º, com as atividades do BICT, tem 5
 * disciplinas. Do 4º ao 7º há uma disciplina pesada por período, exceto o 6º (Sinais e Sistemas e
 * Mecânica Orbital), e toda base aconselhada fica num período anterior.
 */
const NOTURNO_AEROESPACIAL: Record<string, number> = {
  TR003: 4, // Resistência dos Materiais I
  AE112: 4, // Governança e Cidadania (leve; base: Ciência, Tecnologia e Sociedade)
  AE104: 6, // Introdução à Mecânica Orbital (30 h, sem base; no 6º, a pedido do autor)
  AE101: 6, // Introdução a Sinais e Sistemas Lineares (base de Controle e Telemetria, no 7º)
  AE103: 6, // Combustíveis Avançados
  AE110: 7, // Circuitos Digitais
  AE211: 11, // Logística
};

/** Disciplina que, aprovada, preenche uma das vagas genéricas Optativa I, II e III. */
export function ehOpcaoDeOptativa(d: Disciplina): boolean {
  return (
    d.grupo === "optativa-computacao" ||
    d.grupo === "optativa-transportes" ||
    d.grupo === "optativa-aeroespacial"
  );
}

/** Aplica o período próprio da engenharia, quando houver. */
function noPeriodoDa(eng: Engenharia, d0: Disciplina): Disciplina {
  const nome = d0.nomeEm?.[eng];
  const d = nome ? { ...d0, nome } : d0;
  const p = d.periodoEm?.[eng];
  return p
    ? {
        ...d,
        periodo: p.periodo,
        ...(p.periodoNoturno ? { periodoNoturno: p.periodoNoturno } : {}),
      }
    : d;
}

/**
 * Formativas necessárias para formar no BICT e obrigatórias para todas as engenharias (roxo na
 * trilha formativa). As demais formativas obrigatórias são de uma engenharia específica.
 */
export const FORMATIVAS_OBRIGATORIAS_ENGENHARIAS = new Set(["BF008", "BF009", "BF010"]);

export function curriculo(eng: Engenharia): Disciplina[] {
  // Formação generalista: componentes do BICT e, como livre escolha (PPC BICT p. 46), o Núcleo
  // Tecnológico de Computação oferecido pelo curso. Nada do 2º ciclo.
  if (eng === "bict")
    return DISCIPLINAS.filter((d) => d.engenharias === "bict" || d.grupo === "tecnologico").map(
      (d) =>
        d.grupo === "tecnologico" ||
        (d.grupo === "formativo" && !FORMATIVAS_OBRIGATORIAS_ENGENHARIAS.has(d.codigo))
          ? { ...d, optativa: true }
          : d,
    );
  if (eng === "aeroespacial")
    return DISCIPLINAS.filter((d) => d.engenharias === "bict" || d.engenharias.includes(eng)).map(
      (d) => {
        const pn = NOTURNO_AEROESPACIAL[d.codigo];
        const d1 = pn ? { ...d, periodoNoturno: pn } : d;
        const mov = BICT_NA_AEROESPACIAL[d1.codigo];
        if (mov) return { ...d1, ...mov, optativa: false };
        if (d1.grupo !== "formativo") return d1;
        return { ...d1, optativa: !FORMATIVAS_AEROESPACIAL.has(d1.codigo) };
      },
    );
  if (eng === "transportes")
    return DISCIPLINAS.filter((d) => d.engenharias === "bict" || d.engenharias.includes(eng)).map(
      (d) =>
        noPeriodoDa(
          eng,
          OPTATIVAS_BICT_TRANSPORTES.has(d.codigo)
            ? {
                ...d,
                optativa: true,
                grupo: "optativa-transportes",
                areaOptativa: "Governança e Gestão",
              }
            : d.grupo === "formativo" && !d.optativa && !FORMATIVAS_TRANSPORTES.has(d.codigo)
              ? { ...d, optativa: true }
              : d,
        ),
    );
  return DISCIPLINAS.filter((d) => d.engenharias === "bict" || d.engenharias.includes(eng)).map(
    (d) => (d.optativa && d.trilhaEm?.includes(eng) ? { ...d, optativa: false } : d),
  );
}

/** Carga eletiva exigida por núcleo. Eletivas só contam para o próprio núcleo. */
export interface ExigenciaEletiva {
  /** Núcleo das eletivas, ou "livre" para a livre escolha da formação generalista. */
  grupo: NonNullable<Disciplina["grupo"]> | "livre";
  horas: number;
  /** Só para "livre": núcleos cujas eletivas (além do mínimo de cada um) contam aqui. */
  aceita?: NonNullable<Disciplina["grupo"]>[];
}

export function exigenciasEletivas(eng: Engenharia): ExigenciaEletiva[] {
  // Transportes define o formativo (270 h, Tab. 05) e o núcleo do 5º–6º período como obrigatórios;
  // as únicas eletivas do curso são as Optativas I, II e III, já na trilha como vagas.
  if (eng === "transportes") return [{ grupo: "formativo", horas: 0 }];
  // Aeroespacial: as seis formativas da Tab. 01 somam as 330 h do formativo, e o núcleo tecnológico
  // (720 h) cumpre o eletivo do BICT; as optativas do curso estão nas vagas Optativa I, II e III.
  if (eng === "aeroespacial") return [{ grupo: "formativo", horas: 0 }];
  // Núcleo formativo: mínimo de 330 h (PPC BICT p. 32), descontadas as formativas obrigatórias da engenharia.
  // Na Computação, as seis formativas obrigatórias já somam 330 h (núcleo comum de 1.530 h, PPC Computação p. 24).
  const formativasObrigatorias = curriculo(eng)
    .filter((d) => d.grupo === "formativo" && !d.optativa)
    .reduce((a, d) => a + (d.cargaHoraria ?? 0), 0);
  if (eng === "bict")
    // Formação generalista (PPC BICT p. 32–34 e 45–46): formativo de 330 h (descontadas as
    // formativas obrigatórias), 180 h de opção limitada (Tabela 6) e 540 h de livre escolha.
    return [
      { grupo: "formativo", horas: Math.max(0, 330 - formativasObrigatorias) },
      { grupo: "generalista", horas: 180 },
      { grupo: "livre", horas: 540, aceita: ["formativo", "generalista", "tecnologico"] },
    ];
  return [
    { grupo: "formativo", horas: Math.max(0, 330 - formativasObrigatorias) },
    // Computação: as 180 h de optativas estão nas vagas Optativa I, II e III da trilha.
    eng === "computacao"
      ? { grupo: "optativa-computacao", horas: 0 }
      : { grupo: "generalista", horas: 720 },
  ];
}

/** Horas eletivas que ainda faltam em cada núcleo, descontando as concluídas (e as em curso, se informadas). */
export function horasEletivasFaltando(
  eng: Engenharia,
  concluidas: Set<string>,
): Map<string, number> {
  const cur = curriculo(eng);
  const faltam = new Map<string, number>();
  const excedente = new Map<string, number>();
  const exigencias = exigenciasEletivas(eng);
  const feitasNo = (grupo: string) =>
    cur
      .filter((d) => d.optativa && d.grupo === grupo && concluidas.has(d.codigo))
      .reduce((a, d) => a + (d.cargaHoraria ?? 0), 0);
  for (const ex of exigencias) {
    if (ex.grupo === "livre") continue;
    const feitas = feitasNo(ex.grupo);
    faltam.set(ex.grupo, Math.max(0, ex.horas - feitas));
    excedente.set(ex.grupo, Math.max(0, feitas - ex.horas));
  }
  // Livre escolha: o que passou do mínimo de cada núcleo e as eletivas de núcleos sem mínimo próprio.
  for (const ex of exigencias) {
    if (ex.grupo !== "livre") continue;
    const feitas = (ex.aceita ?? []).reduce(
      (a, g) => a + (excedente.has(g) ? excedente.get(g)! : feitasNo(g)),
      0,
    );
    faltam.set("livre", Math.max(0, ex.horas - feitas));
  }
  return faltam;
}

/** Núcleos que alimentam a livre escolha (vazio fora da formação generalista). */
export function nucleosLivreEscolha(eng: Engenharia): Set<string> {
  return new Set(exigenciasEletivas(eng).find((e) => e.grupo === "livre")?.aceita ?? []);
}

/** Bases aconselhadas pelo PPC ou pela trilha formativa (não as complementares) e pré-requisitos formais, se houver. */
function basesDe(d: Disciplina): string[] {
  const ppc = (BASE_ACONSELHADA[d.codigo] ?? [])
    .filter((b) => b.tipo !== "complementar")
    .map((b) => b.codigo);
  return [...new Set([...d.preReq, ...ppc])];
}

/** Componentes sem turma regular (atividades registradas pela coordenação). */
function semTurma(d: Disciplina): boolean {
  return d.creditos === 0 && !d.exigeNorma;
}

export interface Progresso {
  porCategoria: { categoria: Categoria; feitas: number; total: number; faltam: number }[];
  faltamDisciplinas: number;
  faltamCreditos: number;
  semestres: number;
}

/**
 * Estima a formatura: optativas contam por horas exigidas no próprio núcleo; semestres = maior entre
 * créditos restantes / carga por semestre e a cadeia de bases aconselhadas pendentes. Componentes de
 * 0 crédito (TCC, estágio, atividades complementares) também mantêm o curso em aberto.
 */
export function calcularProgresso(
  eng: Engenharia,
  aprovadasLista: string[],
  maxCreditos: number,
): Progresso {
  const aprovadas = new Set(aprovadasLista);
  const cur = curriculo(eng);
  const obrig = cur.filter((d) => !d.optativa);
  const ordem: Categoria[] = ["calculo", "fisica", "quimica", "obrigatoria"];
  const porCategoria: Progresso["porCategoria"] = ordem.map((c) => {
    const ds = obrig.filter((d) => categoria(d) === c);
    const feitas = ds.filter((d) => aprovadas.has(d.codigo)).length;
    return { categoria: c, feitas, total: ds.length, faltam: ds.length - feitas };
  });
  let faltamOpt = 0,
    faltaCredOpt = 0,
    optFeitas = 0;
  const horasFaltando = horasEletivasFaltando(eng, aprovadas);
  const contadas = new Set<string>();
  for (const exigencia of exigenciasEletivas(eng)) {
    const doNucleo = (g: Disciplina["grupo"]) =>
      exigencia.grupo === "livre" ? !!g && !!exigencia.aceita?.includes(g) : g === exigencia.grupo;
    const opts = cur.filter((d) => d.optativa && doNucleo(d.grupo));
    optFeitas += opts.filter((d) => aprovadas.has(d.codigo) && !contadas.has(d.codigo)).length;
    opts.forEach((d) => aprovadas.has(d.codigo) && contadas.add(d.codigo));
    let horasRestantes = horasFaltando.get(exigencia.grupo) ?? 0;
    for (const d of opts
      .filter((d) => !aprovadas.has(d.codigo) && !contadas.has(d.codigo))
      .sort((a, b) => (b.cargaHoraria ?? 0) - (a.cargaHoraria ?? 0))) {
      if (horasRestantes <= 0) break;
      contadas.add(d.codigo);
      horasRestantes -= d.cargaHoraria ?? 0;
      faltaCredOpt += d.creditos;
      faltamOpt++;
    }
  }
  porCategoria.push({
    categoria: "optativa",
    feitas: optFeitas,
    total: optFeitas + faltamOpt,
    faltam: faltamOpt,
  });

  const pendObrig = obrig.filter((d) => !aprovadas.has(d.codigo));
  const faltamCreditos = pendObrig.reduce((a, d) => a + d.creditos, 0) + faltaCredOpt;
  // Profundidade da cadeia de bases aconselhadas pendentes (orienta a ordem; não bloqueia matrícula).
  const porCodigo = new Map(cur.map((d) => [d.codigo, d]));
  const memo = new Map<string, number>();
  const prof = (c: string, visitando = new Set<string>()): number => {
    if (aprovadas.has(c) || visitando.has(c)) return 0;
    const cached = memo.get(c);
    if (cached !== undefined) return cached;
    const d = porCodigo.get(c);
    if (!d) return 0;
    visitando.add(c);
    const v = 1 + Math.max(0, ...basesDe(d).map((b) => prof(b, visitando)));
    visitando.delete(c);
    memo.set(c, v);
    return v;
  };
  const cadeia = Math.max(0, ...pendObrig.map((d) => prof(d.codigo)));
  const pendente = pendObrig.length > 0 || faltamOpt > 0;
  const semestres = pendente
    ? Math.max(1, cadeia, Math.ceil(faltamCreditos / Math.max(1, maxCreditos)))
    : 0;
  const faltamDisciplinas = porCategoria.reduce((a, c) => a + c.faltam, 0);
  return { porCategoria, faltamDisciplinas, faltamCreditos, semestres };
}

/** Nível escolhido pelo próprio aluno para uma disciplina. */
export type AjusteDificuldade = NivelDificuldade;

export interface Dificuldade {
  nivel: NivelDificuldade;
  /** Conta no limite de disciplinas pesadas do semestre. */
  pesada: boolean;
  motivos: string[];
  /** Verdadeiro quando o aluno marcou a disciplina manualmente. */
  ajustada: boolean;
}

/**
 * Estimativa de reserva para componentes sem classificação revisada em `dificuldade.ts`
 * (ex.: outras engenharias). Não vem dos PPCs.
 */
const CONTEUDO_DENSO =
  /Cálculo|Equações Diferenciais|Funções de Várias Variáveis|Álgebra Linear|Vetores e Geometria|Fenômenos (Mecânicos|Eletromagnéticos)|Oscilações, Ondas|Probabilidade|Mecânica dos (Sólidos|Fluidos)|Sistemas Lineares|Processamento Digital de Sinais|Engenharia de Controle|Matemática Discreta|Linguagens Formais|Métodos Formais|Compiladores/;

const memoProfundidade = new Map<string, number>();
/** Quantos níveis de bases aconselhadas há antes desta disciplina (0 = nenhuma base). */
export function profundidadeBase(codigo: string, visitando = new Set<string>()): number {
  const cached = memoProfundidade.get(codigo);
  if (cached !== undefined) return cached;
  if (visitando.has(codigo)) return 0;
  visitando.add(codigo);
  const bases = (BASE_ACONSELHADA[codigo] ?? [])
    .filter((b) => b.tipo !== "complementar")
    .map((b) => b.codigo);
  const v = bases.length ? 1 + Math.max(...bases.map((b) => profundidadeBase(b, visitando))) : 0;
  visitando.delete(codigo);
  memoProfundidade.set(codigo, v);
  return v;
}

/**
 * Dificuldade da disciplina em três níveis: a classificação revisada de `dificuldade.ts`
 * (ou a estimativa de reserva), subindo de leve para moderada se o aluno já reprovou (nunca para
 * pesada), ou o nível que o aluno marcou.
 */
export function avaliarDificuldade(
  d: Disciplina,
  ctx: {
    reprovadas?: Set<string> | undefined;
    ajustes?: Record<string, AjusteDificuldade> | undefined;
  } = {},
): Dificuldade {
  const ajuste = ctx.ajustes?.[d.codigo];
  if (ajuste)
    return {
      nivel: ajuste,
      pesada: ajuste === "pesada",
      motivos: [`marcada por você como ${ROTULO_NIVEL[ajuste].toLowerCase()}`],
      ajustada: true,
    };
  let nivel: NivelDificuldade;
  const motivos: string[] = [];
  const revisada = DIFICULDADE[d.codigo];
  if (revisada) {
    nivel = revisada[0];
    motivos.push(revisada[1]);
  } else {
    let pontos = 0;
    if (CONTEUDO_DENSO.test(d.nome)) {
      pontos += 2;
      motivos.push("conteúdo matemático/teórico denso");
    }
    if ((d.cargaHoraria ?? 0) >= 90) {
      pontos += 1;
      motivos.push(`${d.cargaHoraria} h`);
    }
    if (profundidadeBase(d.codigo) >= 3) {
      pontos += 1;
      motivos.push("avançada na cadeia de bases");
    }
    nivel = pontos >= 2 ? "pesada" : pontos === 1 ? "moderada" : "leve";
  }
  if (ctx.reprovadas?.has(d.codigo)) {
    nivel = subirNivelPorReprovacao(nivel);
    motivos.push("você já reprovou");
  }
  return { nivel, pesada: nivel === "pesada", motivos, ajustada: false };
}

/**
 * Estima o período do aluno pelo histórico: conta os períodos da matriz em que ele já concluiu
 * (ou está cursando) pelo menos metade da carga obrigatória, e soma 1.
 */
export function estimarPeriodo(
  eng: Engenharia,
  turnoCurso: TurnoCurso,
  concluidas: Set<string>,
): number {
  const obrig = curriculo(eng).filter((d) => !d.optativa);
  const porPeriodo = new Map<number, { total: number; feitas: number }>();
  for (const d of obrig) {
    const p = periodoDisciplina(d, turnoCurso);
    const acc = porPeriodo.get(p) ?? { total: 0, feitas: 0 };
    acc.total += d.cargaHoraria ?? 0;
    if (concluidas.has(d.codigo)) acc.feitas += d.cargaHoraria ?? 0;
    porPeriodo.set(p, acc);
  }
  const ultimo = Math.max(...porPeriodo.keys());
  const cumpridos = [...porPeriodo.values()].filter(
    (v) => v.total > 0 && v.feitas / v.total >= 0.5,
  ).length;
  return Math.min(ultimo, cumpridos + 1);
}

export interface Perfil {
  /** Período informado pelo aluno; `null` = não informado (estimado pelo histórico). */
  periodo: number | null;
  turnoCurso?: TurnoCurso;
  engenharia: Engenharia;
  disponibilidade: Disponibilidade;
  aprovadas: string[];
  cursando?: string[];
  reprovadas: string[];
  maxCreditos: number;
  /** Máximo de disciplinas pesadas no semestre; `null` ou ausente = sem limite. */
  maxPesadas?: number | null;
  /** Ajustes do próprio aluno sobre a dificuldade estimada. */
  ajustesDificuldade?: Record<string, AjusteDificuldade>;
  /** Disciplinas cuja situação o histórico não permitiu concluir (contam como não concluídas). */
  indeterminadas?: string[];
  /** Disciplinas com alguma reprovação em qualquer tentativa do histórico (pesa na dificuldade). */
  reprovacoesAnteriores?: string[];
  /**
   * Oferta de turma que o próprio aluno conferiu, por disciplina e turno. Turnos marcados como
   * indisponíveis deixam de ser usados; se não sobrar turno livre, a disciplina fica de fora e a
   * recomendação passa para as próximas da fila.
   */
  oferta?: Record<string, Partial<Record<Turno, OfertaTurno>>>;
  /**
   * Ramo de aprofundamento escolhido pelo aluno: as vagas genéricas de optativa pendentes passam a
   * ser sugeridas como estas optativas, na ordem. Sem ramo, as vagas seguem genéricas.
   */
  optativasPreferidas?: { codigos: string[]; rotulo: string } | undefined;
}

/** Oferta de turma conferida pelo aluno (ex.: na lista de ofertas do SIGAA). */
export type OfertaTurno = "disponivel" | "indisponivel";

export interface Sugestao {
  disciplina: Disciplina;
  turno: Turno;
  prioridade: number;
  motivo: string;
  dificuldade: Dificuldade;
  /** Oferta conferida pelo aluno para o turno sugerido; ausente = ainda não conferida. */
  oferta?: OfertaTurno;
  /** O PPC prevê turma em outro turno: a oferta neste horário precisa ser conferida pelo aluno. */
  foraDoTurnoPrevisto?: boolean;
  /** Vaga genérica (ex.: Optativa I) que esta optativa do ramo escolhido vai preencher. */
  vaga?: string;
}

export interface Resultado {
  grade: Sugestao[];
  bloqueadas: { disciplina: Disciplina; motivo: string }[];
  creditos: number;
  aulasPorTurno: Record<Turno, number>;
  precisaCoordenacao: boolean;
  /** Período usado como referência (o informado ou o estimado pelo histórico). */
  /**
   * Âncora interna da prioridade: o período para o qual a sugestão é feita. Com o período informado
   * é o seguinte ao atual; sem ele, é uma referência pelo histórico que não é mostrada como número.
   */
  periodoReferencia: number;
  periodoEstimado: boolean;
  /** Período da sugestão (o seguinte ao atual); `null` quando o aluno não informou o período. */
  periodoAlvo: number | null;
  pesadas: number;
}

export const TURNO_NOME: Record<Turno, string> = { manha: "manhã", tarde: "tarde", noite: "noite" };

/** Turno natural do curso: o BICT matutino tem turmas de manhã; o noturno, à noite. */
const ORDEM_TURNOS: Record<TurnoCurso, Turno[]> = {
  matutino: ["manha", "tarde", "noite"],
  noturno: ["noite", "manha", "tarde"],
};

const ROTULO_GRUPO: Record<string, string> = {
  formativo: "formativa",
  generalista: "generalista (opção limitada)",
  tecnologico: "do núcleo tecnológico",
  livre: "de livre escolha",
  "optativa-computacao": "optativa de Computação",
  "optativa-transportes": "optativa de Transportes",
  "optativa-aeroespacial": "optativa da Aeroespacial",
};

/**
 * Calcula a grade recomendada. Ordem: obrigatórias reprovadas, atrasadas, do período e do próximo;
 * eletivas só enquanto faltarem horas no próprio núcleo e sempre depois das obrigatórias.
 * Bases aconselhadas pendentes reduzem a prioridade (não bloqueiam). Respeita turnos, aulas por turno e créditos.
 */
export function calcularGrade(p: Perfil): Resultado {
  const turnoCurso: TurnoCurso = p.turnoCurso ?? "matutino";
  const turnosLivres = DISPONIBILIDADES.find((d) => d.id === p.disponibilidade)?.turnos ?? [];
  const concluidas = new Set([...p.aprovadas, ...(p.cursando ?? [])]);
  const reprovadas = new Set(p.reprovadas);
  const indeterminadas = new Set(p.indeterminadas ?? []);
  const jaReprovou = new Set([...p.reprovadas, ...(p.reprovacoesAnteriores ?? [])]);
  const cur = curriculo(p.engenharia);
  const porCodigo = new Map(cur.map((d) => [d.codigo, d]));
  const horasFaltando = horasEletivasFaltando(p.engenharia, concluidas);
  const livreAceita = nucleosLivreEscolha(p.engenharia);
  /** Núcleo onde a eletiva ainda conta: o próprio (se faltar) ou a livre escolha. */
  const nucleoQueConta = (horas: Map<string, number>, grupo: string): string | null =>
    (horas.get(grupo) ?? 0) > 0
      ? grupo
      : livreAceita.has(grupo) && (horas.get("livre") ?? 0) > 0
        ? "livre"
        : null;
  const periodoEstimado = p.periodo == null;
  // A sugestão é sempre para o semestre seguinte: período atual + 1. Sem o período informado, usa
  // só uma referência interna pelo histórico; as pendências mais antigas vêm primeiro de todo modo.
  const periodoAlvo = p.periodo == null ? null : p.periodo + 1;
  const periodoRef = periodoAlvo ?? estimarPeriodo(p.engenharia, turnoCurso, concluidas);
  // Sugestões só nos turnos livres do aluno. O turno previsto no PPC não bloqueia: aluno do noturno
  // pode cursar de dia e vice-versa, e a oferta real só se conhece na matrícula. O aluno informa a
  // oferta em cada disciplina; o turno previsto no PPC só serve de preferência.
  const candidatas: (Sugestao & { turnos: Turno[] })[] = [];
  const bloqueadas: Resultado["bloqueadas"] = [];

  // Ramo escolhido: cada vaga genérica pendente recebe a próxima optativa do ramo ainda não cursada.
  const substitutas = new Map<string, Disciplina>();
  if (p.optativasPreferidas) {
    const livres = p.optativasPreferidas.codigos.filter((c) => !concluidas.has(c));
    for (const vaga of cur.filter((x) => x.vagaOptativa && !concluidas.has(x.codigo))) {
      const co = porCodigo.get(livres.shift() ?? "");
      if (co) substitutas.set(vaga.codigo, { ...co, optativa: false });
    }
  }

  for (const original of cur) {
    if (concluidas.has(original.codigo)) continue;
    const d = substitutas.get(original.codigo) ?? original;
    const periodo = periodoDisciplina(d, turnoCurso);
    if (periodo > periodoRef + 1) continue;
    if (d.optativa && !nucleoQueConta(horasFaltando, d.grupo ?? "")) continue;
    if (d.exigeNorma) {
      bloqueadas.push({
        disciplina: d,
        motivo: "Requisitos dependem de normas específicas do colegiado",
      });
      continue;
    }
    if (semTurma(d)) {
      bloqueadas.push({
        disciplina: d,
        motivo: "Registrada pela coordenação; não é disciplina com turma",
      });
      continue;
    }
    const faltando = d.preReq.filter((r) => !concluidas.has(r));
    if (faltando.length) {
      bloqueadas.push({ disciplina: d, motivo: `Falta pré-requisito: ${faltando.join(", ")}` });
      continue;
    }
    const ofertaD = p.oferta?.[d.codigo] ?? {};
    const livres = ORDEM_TURNOS[turnoCurso].filter((t) => turnosLivres.includes(t));
    // Ordem: turma confirmada pelo aluno › turno previsto no PPC › turno do curso.
    const peso = (t: Turno) =>
      (ofertaD[t] === "disponivel" ? 0 : 2) + (d.turnos.includes(t) ? 0 : 1);
    const turnos = livres
      .filter((t) => ofertaD[t] !== "indisponivel")
      .sort((x, y) => peso(x) - peso(y));
    if (!livres.length) continue;
    if (!turnos.length) {
      bloqueadas.push({
        disciplina: d,
        motivo: `Sem turma nos seus horários livres (${livres.map((t) => TURNO_NOME[t]).join(", ")}), conforme você marcou`,
      });
      continue;
    }
    const destrava = cur.filter((x) => basesDe(x).includes(d.codigo)).length;
    const basesPendentes = basesDe(d).filter((b) => !concluidas.has(b));
    let prioridade = destrava * 5;
    let motivo: string;
    if (d.optativa) {
      const nucleo = nucleoQueConta(horasFaltando, d.grupo ?? "")!;
      const faltam = horasFaltando.get(nucleo) ?? 0;
      // Mínimo do próprio núcleo antes da livre escolha.
      prioridade += nucleo === "livre" ? 10 : 15;
      motivo =
        nucleo === "livre"
          ? `Eletiva de livre escolha (${ROTULO_GRUPO[d.grupo ?? ""] ?? ""}) · faltam ${faltam}h`
          : `Eletiva ${ROTULO_GRUPO[d.grupo ?? ""] ?? ""} · faltam ${faltam}h no núcleo`;
      if (reprovadas.has(d.codigo)) motivo += " · já cursada sem aprovação (pode trocar por outra)";
    } else if (reprovadas.has(d.codigo)) {
      prioridade += 100;
      motivo = "Já cursada sem aprovação: refazer o quanto antes";
    } else if (periodo < periodoRef) {
      // Quanto mais antiga a pendência, mais cedo ela entra.
      prioridade += 60 + (periodoRef - periodo) * 5;
      motivo = periodoEstimado
        ? `Pendente do ${periodo}º período`
        : `Atrasada (${periodo}º período)`;
    } else if (periodo === periodoRef) {
      prioridade += 40;
      motivo = periodoEstimado
        ? `Próxima etapa (${periodo}º período)`
        : `Do ${periodo}º período, o seguinte ao seu`;
    } else {
      prioridade += 10;
      motivo = "Adiantamento do próximo período";
    }
    if (destrava > 0) motivo += ` · base de ${destrava} adiante`;
    if (basesPendentes.length) {
      prioridade -= 30;
      motivo += ` · base aconselhada pendente: ${basesPendentes.map((b) => porCodigo.get(b)?.nome ?? b).join(", ")}`;
    }
    if (indeterminadas.has(d.codigo)) motivo += " · situação a confirmar no histórico";
    const dificuldade = avaliarDificuldade(d, {
      reprovadas: jaReprovou,
      ajustes: p.ajustesDificuldade,
    });
    const ehSubstituta = d !== original;
    if (ehSubstituta)
      motivo = `${original.nome} do ramo ${p.optativasPreferidas?.rotulo ?? ""} · ${motivo}`;
    candidatas.push({
      disciplina: d,
      turno: turnos[0]!,
      turnos,
      prioridade,
      motivo,
      dificuldade,
      ...(ehSubstituta ? { vaga: original.codigo } : {}),
    });
  }

  candidatas.sort(
    (a, b) =>
      b.prioridade - a.prioridade ||
      periodoDisciplina(a.disciplina, turnoCurso) - periodoDisciplina(b.disciplina, turnoCurso) ||
      a.disciplina.nome.localeCompare(b.disciplina.nome, "pt-BR"),
  );
  const grade: Sugestao[] = [];
  let creditos = 0;
  const aulasPorTurno: Record<Turno, number> = { manha: 0, tarde: 0, noite: 0 };
  const horasEletivas = new Map(horasFaltando);
  const maxPesadas = p.maxPesadas ?? Infinity;
  let pesadas = 0;
  for (const c of candidatas) {
    const d = c.disciplina;
    if (creditos + d.creditos > p.maxCreditos) continue;
    if (c.dificuldade.pesada && pesadas >= maxPesadas) {
      bloqueadas.push({
        disciplina: d,
        motivo: `Adiada: limite de ${maxPesadas} disciplina${maxPesadas === 1 ? "" : "s"} pesada${maxPesadas === 1 ? "" : "s"} no semestre`,
      });
      continue;
    }
    const nucleoEletiva = d.optativa ? nucleoQueConta(horasEletivas, d.grupo ?? "") : null;
    if (d.optativa && !nucleoEletiva) continue;
    const aulas = aulasSemanais(d);
    const turno = c.turnos.find((t) => aulasPorTurno[t] + aulas <= CAPACIDADE_TURNO[t]);
    if (!turno) continue;
    aulasPorTurno[turno] += aulas;
    if (nucleoEletiva)
      horasEletivas.set(
        nucleoEletiva,
        (horasEletivas.get(nucleoEletiva) ?? 0) - (d.cargaHoraria ?? 0),
      );
    let motivo = c.motivo;
    const ofertaTurno = p.oferta?.[d.codigo]?.[turno];
    const foraDoPrevisto = !d.turnos.includes(turno) && ofertaTurno !== "disponivel";
    if (foraDoPrevisto)
      motivo += ` · o PPC prevê turma de ${d.turnos.map((t) => TURNO_NOME[t]).join(" ou ")}: confira se há turma de ${TURNO_NOME[turno]}`;
    grade.push({
      disciplina: d,
      turno,
      prioridade: c.prioridade,
      motivo,
      dificuldade: c.dificuldade,
      ...(ofertaTurno ? { oferta: ofertaTurno } : {}),
      ...(foraDoPrevisto ? { foraDoTurnoPrevisto: true } : {}),
      ...(c.vaga ? { vaga: c.vaga } : {}),
    });
    creditos += d.creditos;
    if (c.dificuldade.pesada) pesadas++;
  }
  return {
    grade,
    bloqueadas,
    creditos,
    aulasPorTurno,
    precisaCoordenacao: creditos > LIMITE_CR_UFMA,
    periodoReferencia: periodoRef,
    periodoEstimado,
    periodoAlvo,
    pesadas,
  };
}

/**
 * Preenche as vagas Optativa I, II e III com as optativas do 2º ciclo aprovadas (e depois as em curso).
 * Situações marcadas manualmente nas vagas são respeitadas.
 */
export function preencherVagasOptativas<S extends string>(
  status: Record<string, S | undefined>,
  eng: Engenharia,
  rotulos: { aprovada: S; cursando: S; pendente: S },
): Record<string, S | undefined> {
  const cur = curriculo(eng);
  const vagas = cur.filter((d) => d.vagaOptativa);
  if (!vagas.length) return status;
  const opcoes = cur.filter(ehOpcaoDeOptativa);
  const aprovadas = opcoes.filter((d) => status[d.codigo] === rotulos.aprovada).length;
  const cursando = opcoes.filter((d) => status[d.codigo] === rotulos.cursando).length;
  const out = { ...status };
  let a = aprovadas;
  let c = cursando;
  for (const v of vagas) {
    const atual = status[v.codigo];
    if (atual && atual !== rotulos.pendente) continue;
    if (a > 0) {
      out[v.codigo] = rotulos.aprovada;
      a--;
    } else if (c > 0) {
      out[v.codigo] = rotulos.cursando;
      c--;
    }
  }
  return out;
}
