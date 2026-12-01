/**
 * Motor do planejamento: tipos do domínio (disciplina, turno, percurso), currículo de cada
 * percurso, exigências de horas, previsão de formatura, dificuldade e a grade sugerida para o
 * próximo semestre. Os dados dos PPCs ficam em catalogo-ppc.ts; aqui ficam só as regras.
 */
import {
  DIFICULDADE,
  ROTULO_NIVEL,
  subirNivelPorReprovacao,
  type NivelDificuldade,
} from "./dificuldade";
import { basesObrigatorias } from "./bases-aconselhadas";
import { CATALOGO_PPC, REGRAS_ENGENHARIAS } from "./catalogo-ppc";

/** Turno de uma aula. */
export type Turno = "manha" | "tarde" | "noite";
/** Turno de matrícula no BICT; define a matriz de períodos e a duração. */
export type TurnoCurso = "matutino" | "noturno";
/** Horários em que o aluno pode estudar (opções do passo 4). */
export type Disponibilidade =
  "integral" | "manha-tarde" | "noite" | "trabalha-manha" | "trabalha-tarde";
/**
 * Núcleos de optativas do 2º ciclo, um por engenharia com PPC. Lista única: o tipo `grupo`, as
 * vagas Optativa I, II e III e a lista de disciplinas da engenharia derivam daqui.
 */
export const GRUPOS_OPTATIVA = [
  "optativa-computacao",
  "optativa-transportes",
  "optativa-aeroespacial",
] as const;
export type GrupoOptativa = (typeof GRUPOS_OPTATIVA)[number];

/** "bict" = concluir só o BICT, na formação generalista (Núcleo Eletivo Generalista, PPC BICT p. 34). */
export type Engenharia =
  "bict" | "civil" | "computacao" | "transportes" | "aeroespacial" | "ambiental" | "mecanica";

/** Um componente curricular do catálogo. */
export interface Disciplina {
  /** Código local do projeto (ex.: BC001), não o código do SIGAA. */
  codigo: string;
  /** Nome como está no PPC. */
  nome: string;
  /** Período sugerido na matriz do matutino (e do noturno, se não houver periodoNoturno). */
  periodo: number;
  /** Créditos pela matriz curricular (0 para TCC, estágio e atividades). */
  creditos: number;
  /** Pré-requisitos formais (só quando o PPC define; o resto são bases aconselhadas). */
  preReq: string[];
  /** Turnos em que o PPC prevê oferta. */
  turnos: Turno[];
  /** "bict" = do BICT, comum a todos; senão, as engenharias a que a disciplina pertence. */
  engenharias: Engenharia[] | "bict";
  /** Eletiva/optativa: não é obrigatória no percurso (curriculo() ajusta por percurso). */
  optativa?: boolean;
  /** Núcleo do PPC a que a disciplina pertence. */
  grupo?: "comum" | "formativo" | "generalista" | "tecnologico" | "especifico" | GrupoOptativa;
  /** Carga horária total, em horas. */
  cargaHoraria?: number;
  /** Divisão dos créditos entre teoria e prática. */
  creditosTeoricos?: number;
  creditosPraticos?: number;
  /** Período na matriz do noturno, quando difere do matutino. */
  periodoNoturno?: number;
  /** Documento e página de onde o dado foi tirado. */
  fonte?: string;
  /** Observação mostrada no noturno (ex.: oferta só em outro turno). */
  notaTurno?: string;
  /** Requisitos definidos por norma do colegiado (ex.: TCC, estágio). */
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
}

/** Duração regular prevista para o BICT por turno de matrícula. */
export const DURACAO_BICT: Record<TurnoCurso, number> = { matutino: 6, noturno: 7 };

/** Semestres da trilha BICT + engenharia (4 semestres de 2º ciclo após o BICT). */
export const DURACAO_TRILHA: Record<TurnoCurso, number> = { matutino: 10, noturno: 11 };
/** Semestres da matriz para o percurso escolhido: só o BICT ou a trilha até a engenharia. */
export function duracaoPercurso(eng: Engenharia, turno: TurnoCurso): number {
  return eng === "bict" ? DURACAO_BICT[turno] : DURACAO_TRILHA[turno];
}

/**
 * Percursos oferecidos no passo 2, na ordem da tela. `curto` é o nome abreviado usado em rótulos.
 * `temPPC`: há PPC do 2º ciclo cadastrado; as demais mostram só o BICT.
 */
export const ENGENHARIAS: { id: Engenharia; nome: string; curto: string; temPPC: boolean }[] = [
  { id: "computacao", nome: "Engenharia da Computação", curto: "Computação", temPPC: true },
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

/** Opções de disponibilidade, com os turnos livres de cada uma. */
export const DISPONIBILIDADES: {
  id: Disponibilidade;
  nome: string;
  desc: string;
  turnos: Turno[];
  /**
   * Máximo de disciplinas sugeridas por semestre. Não é regra da UFMA, e sim um teto prático:
   * a noite tem 4 horários por dia, 20 por semana, e uma disciplina de 60 h ocupa 4 deles (dois
   * horários em duas noites; laboratórios como Eletrônica Aplicada e Circuitos Digitais costumam
   * ocupar os quatro de uma noite só). Cinco disciplinas de 60 h enchem a
   * semana, e como as turmas têm dia e horário fixos, mais que isso quase nunca se encaixa,
   * mesmo quando disciplinas menores caberiam na conta de aulas (observação do autor no BICT).
   */
  maxDisciplinas?: number;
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
  {
    id: "noite",
    nome: "Só à noite",
    desc: "Trabalho o dia todo",
    turnos: ["noite"],
    maxDisciplinas: 5,
  },
];

/** UFMA: 26 CR por semestre; mais que isso só com pedido à secretaria, em casos específicos. */
export const LIMITE_CR_UFMA = 26;
/** Horários de 50 min por dia (Guia do Estudante UFMA), seg–sex. */
export const HORARIOS_POR_DIA: Record<Turno, number> = { manha: 6, tarde: 6, noite: 4 };
/** Dias de aula por semana (segunda a sexta). */
export const DIAS_LETIVOS = 5;
/** Aulas que cabem por semana em cada turno. */
export const CAPACIDADE_TURNO: Record<Turno, number> = {
  manha: HORARIOS_POR_DIA.manha * DIAS_LETIVOS,
  tarde: HORARIOS_POR_DIA.tarde * DIAS_LETIVOS,
  noite: HORARIOS_POR_DIA.noite * DIAS_LETIVOS,
};
/** Aulas semanais: carga horária / 15 semanas (fallback: créditos). */
export function aulasSemanais(d: { cargaHoraria?: number; creditos: number }): number {
  return d.cargaHoraria ? Math.ceil(d.cargaHoraria / 15) : d.creditos;
}

/** Todas as disciplinas do catálogo, de todos os percursos. */
export const DISCIPLINAS: Disciplina[] = CATALOGO_PPC;

/** Nome padrão de cada núcleo (rotulosGrupo adapta à engenharia escolhida). */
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

/** Período da disciplina na matriz do turno de matrícula (o noturno tem matriz própria). */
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

/** Categorias das barras de progresso da previsão de formatura. */
export type Categoria = "calculo" | "fisica" | "quimica" | "obrigatoria" | "optativa";
/** Nome de cada categoria de progresso. */
export const CATEGORIA_LABEL: Record<Categoria, string> = {
  calculo: "Cálculo",
  fisica: "Física",
  quimica: "Química",
  obrigatoria: "Demais da trilha",
  optativa: "Optativas",
};

/** Categoria de progresso de uma disciplina, pelo nome (cálculo, física, química…). */
export function categoria(d: Disciplina): Categoria {
  if (d.optativa) return "optativa";
  if (/Cálculo|Equações Diferenciais|Funções de Várias Variáveis/.test(d.nome)) return "calculo";
  if (/Física|Fenômenos Mecânicos|Oscilações, Ondas|Fenômenos Eletromagnéticos/.test(d.nome))
    return "fisica";
  if (/Química/i.test(d.nome)) return "quimica";
  return "obrigatoria";
}

/** Disciplina que, aprovada, preenche uma das vagas genéricas Optativa I, II e III. */
export function ehOpcaoDeOptativa(d: Disciplina): boolean {
  return (GRUPOS_OPTATIVA as readonly string[]).includes(d.grupo ?? "");
}

/** Soma a carga horária de uma lista de disciplinas (sem carga informada conta 0). */
export function somarHoras(ds: readonly Disciplina[]): number {
  return ds.reduce((a, d) => a + (d.cargaHoraria ?? 0), 0);
}

/** Situação que já conta como feita para bases e vagas: aprovada ou em curso. */
export function aprovadaOuCursando(situacao: string | undefined): boolean {
  return situacao === "aprovada" || situacao === "cursando";
}

/**
 * Currículo da engenharia escolhida: as disciplinas do BICT e as da engenharia, com as regras de
 * `REGRAS_ENGENHARIAS` (catálogo). Sem regra própria, vale a trilha formativa (`trilhaEm`).
 */
export function curriculo(eng: Engenharia): Disciplina[] {
  // Os dados não mudam durante o uso: monta o currículo de cada percurso uma vez só.
  const guardado = curriculosMontados.get(eng);
  if (guardado) return guardado;
  const montado = montarCurriculo(eng);
  curriculosMontados.set(eng, montado);
  return montado;
}

// Currículos já montados, por percurso.
const curriculosMontados = new Map<Engenharia, Disciplina[]>();

/** Aplica as regras do percurso ao catálogo (chamada por `curriculo`, que guarda o resultado). */
function montarCurriculo(eng: Engenharia): Disciplina[] {
  // Regras do percurso e, se houver, a lista de formativas exigidas.
  const r = REGRAS_ENGENHARIAS[eng];
  const exigidas = r?.formativasExigidas ? new Set(r.formativasExigidas) : null;
  // Entram: tudo do BICT, o que é da engenharia e, se a regra pedir, os núcleos tecnológicos.
  return DISCIPLINAS.filter(
    (d) =>
      d.engenharias === "bict" ||
      d.engenharias.includes(eng) ||
      (!!r?.tecnologicosComoEletivas && d.grupo === "tecnologico"),
  ).map((d0) => {
    let d = d0;
    // Formativas: obrigatórias se exigidas pelo percurso; senão, eletivas.
    // Sem lista de exigidas, vale a marcação da trilha formativa (trilhaEm).
    if (exigidas && d.grupo === "formativo") d = { ...d, optativa: !exigidas.has(d.codigo) };
    else if (!exigidas && d.optativa && d.trilhaEm?.includes(eng)) d = { ...d, optativa: false };
    if (r?.tecnologicosComoEletivas && d.grupo === "tecnologico") d = { ...d, optativa: true };
    // Ajustes do percurso (período, núcleo, obrigatoriedade) têm a palavra final.
    const ajuste = r?.ajustes?.[d.codigo];
    return ajuste ? { ...d, ...ajuste } : d;
  });
}

/** Carga eletiva exigida por núcleo. Eletivas só contam para o próprio núcleo. */
export interface ExigenciaEletiva {
  /** Núcleo das eletivas, ou "livre" para a livre escolha da formação generalista. */
  grupo: NonNullable<Disciplina["grupo"]> | "livre";
  horas: number;
  /** Só para "livre": núcleos cujas eletivas (além do mínimo de cada um) contam aqui. */
  aceita?: NonNullable<Disciplina["grupo"]>[];
}

/** Horas eletivas exigidas pelo percurso: as da regra própria ou a regra geral do BICT. */
export function exigenciasEletivas(eng: Engenharia): ExigenciaEletiva[] {
  const proprias = REGRAS_ENGENHARIAS[eng]?.exigencias;
  if (proprias) return proprias;
  // Núcleo formativo: mínimo de 330 h (PPC BICT p. 32), descontadas as formativas obrigatórias da engenharia.
  // Na Computação, as seis formativas obrigatórias já somam 330 h (núcleo comum de 1.530 h, PPC Computação p. 24).
  const formativasObrigatorias = somarHoras(
    curriculo(eng).filter((d) => d.grupo === "formativo" && !d.optativa),
  );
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
  // Horas de eletivas concluídas num núcleo.
  const feitasNo = (grupo: string) =>
    somarHoras(cur.filter((d) => d.optativa && d.grupo === grupo && concluidas.has(d.codigo)));
  // Para cada núcleo com mínimo: quanto falta e quanto passou do mínimo.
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
  return [...new Set([...d.preReq, ...basesObrigatorias(d.codigo)])];
}

/**
 * Comprimento da cadeia de bases que termina em `codigo` (a própria disciplina conta 1). Uma
 * disciplina em que `parar` é verdadeiro (ex.: já aprovada) encerra a cadeia e conta 0.
 * `memo` guarda os resultados; `visitando` evita laços.
 */
function comprimentoCadeia(
  codigo: string,
  bases: (c: string) => string[],
  parar: (c: string) => boolean,
  memo: Map<string, number>,
  visitando = new Set<string>(),
): number {
  if (parar(codigo) || visitando.has(codigo)) return 0;
  const guardado = memo.get(codigo);
  if (guardado !== undefined) return guardado;
  visitando.add(codigo);
  const v =
    1 +
    Math.max(0, ...bases(codigo).map((b) => comprimentoCadeia(b, bases, parar, memo, visitando)));
  visitando.delete(codigo);
  memo.set(codigo, v);
  return v;
}

/** Componentes sem turma regular (atividades registradas pela coordenação). */
function semTurma(d: Disciplina): boolean {
  return d.creditos === 0 && !d.exigeNorma;
}

/** Resultado da previsão de formatura. */
export interface Progresso {
  /** Andamento por categoria (cálculo, física, química, demais, optativas). */
  porCategoria: { categoria: Categoria; feitas: number; total: number; faltam: number }[];
  /** Componentes e créditos que ainda faltam. */
  faltamDisciplinas: number;
  faltamCreditos: number;
  /** Semestres estimados até concluir o percurso. */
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
  // As vagas Optativa I, II e III são obrigatórias na matriz, mas contam na barra de optativas.
  const vagas = obrig.filter((d) => d.vagaOptativa);
  // Obrigatórias: quantas feitas e quantas faltam em cada categoria.
  const ordem: Categoria[] = ["calculo", "fisica", "quimica", "obrigatoria"];
  const porCategoria: Progresso["porCategoria"] = ordem.map((c) => {
    const ds = obrig.filter((d) => !d.vagaOptativa && categoria(d) === c);
    const feitas = ds.filter((d) => aprovadas.has(d.codigo)).length;
    return { categoria: c, feitas, total: ds.length, faltam: ds.length - feitas };
  });
  // Eletivas: para cada exigência, conta as já feitas e estima quantas faltam, escolhendo as de
  // maior carga até cobrir as horas restantes (estimativa otimista do número de disciplinas).
  let faltamOpt = 0,
    faltaCredOpt = 0,
    optFeitas = 0;
  const horasFaltando = horasEletivasFaltando(eng, aprovadas);
  const contadas = new Set<string>();
  for (const exigencia of exigenciasEletivas(eng)) {
    const doNucleo = (g: Disciplina["grupo"]) =>
      exigencia.grupo === "livre" ? !!g && !!exigencia.aceita?.includes(g) : g === exigencia.grupo;
    // Optativas do 2º ciclo já são contadas pelas vagas que preenchem; aqui ficam as demais eletivas.
    const opts = cur.filter(
      (d) => d.optativa && doNucleo(d.grupo) && !(vagas.length && ehOpcaoDeOptativa(d)),
    );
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
  // Vagas Optativa I, II e III: preenchidas quando uma optativa do 2º ciclo é aprovada.
  const vagasFeitas = vagas.filter((d) => aprovadas.has(d.codigo)).length;
  porCategoria.push({
    categoria: "optativa",
    feitas: optFeitas + vagasFeitas,
    total: optFeitas + faltamOpt + vagas.length,
    faltam: faltamOpt + vagas.length - vagasFeitas,
  });

  // Obrigatórias pendentes e créditos que faltam no total.
  const pendObrig = obrig.filter((d) => !aprovadas.has(d.codigo));
  const faltamCreditos = pendObrig.reduce((a, d) => a + d.creditos, 0) + faltaCredOpt;
  // Profundidade da cadeia de bases aconselhadas pendentes (orienta a ordem; não bloqueia matrícula).
  // Só disciplinas do currículo ainda não aprovadas entram na cadeia.
  const porCodigo = new Map(cur.map((d) => [d.codigo, d]));
  const memo = new Map<string, number>();
  const prof = (c: string) =>
    comprimentoCadeia(
      c,
      (x) => basesDe(porCodigo.get(x)!),
      (x) => aprovadas.has(x) || !porCodigo.has(x),
      memo,
    );
  // Semestres: o maior entre a cadeia de bases e os créditos restantes divididos pela carga por semestre.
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

/** Dificuldade calculada de uma disciplina para o aluno. */
export interface Dificuldade {
  nivel: NivelDificuldade;
  /** Conta no limite de disciplinas pesadas do semestre. */
  pesada: boolean;
  /** Por que a disciplina recebeu esse nível (texto para o aluno). */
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

// Guarda as profundidades já calculadas (as bases não mudam durante o uso).
const memoProfundidade = new Map<string, number>();
/** Quantos níveis de bases aconselhadas há antes desta disciplina (0 = nenhuma base). */
export function profundidadeBase(codigo: string): number {
  // A cadeia inclui a própria disciplina; os níveis antes dela são um a menos.
  return comprimentoCadeia(codigo, basesObrigatorias, () => false, memoProfundidade) - 1;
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
  // Classificação revisada de dificuldade.ts; sem ela, pontua pelo conteúdo, carga e posição na cadeia.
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
  // Soma, por período da matriz, a carga obrigatória total e a já cumprida.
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

/** Tudo o que o motor precisa saber do aluno para sugerir a grade. */
export interface Perfil {
  /** Período informado pelo aluno; `null` = não informado (estimado pelo histórico). */
  periodo: number | null;
  /** Turno de matrícula no BICT (padrão: matutino). */
  turnoCurso?: TurnoCurso;
  /** Percurso escolhido. */
  engenharia: Engenharia;
  /** Turnos livres para estudar. */
  disponibilidade: Disponibilidade;
  /** Códigos das disciplinas aprovadas, em curso e reprovadas (situação atual). */
  aprovadas: string[];
  cursando?: string[];
  reprovadas: string[];
  /** Máximo de créditos no semestre. */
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

/** Uma disciplina sugerida para o próximo semestre. */
export interface Sugestao {
  disciplina: Disciplina;
  /** Turno em que foi encaixada. */
  turno: Turno;
  /** Pontuação usada para ordenar a fila (maior = mais urgente). */
  prioridade: number;
  /** Por que foi sugerida (texto para o aluno). */
  motivo: string;
  dificuldade: Dificuldade;
  /** Oferta conferida pelo aluno para o turno sugerido; ausente = ainda não conferida. */
  oferta?: OfertaTurno;
  /** O PPC prevê turma em outro turno: a oferta neste horário precisa ser conferida pelo aluno. */
  foraDoTurnoPrevisto?: boolean;
  /** Vaga genérica (ex.: Optativa I) que esta optativa do ramo escolhido vai preencher. */
  vaga?: string;
}

/** Resultado do motor: a grade sugerida e o que ficou de fora. */
export interface Resultado {
  /** Disciplinas sugeridas, em ordem de prioridade. */
  grade: Sugestao[];
  /** Pendentes que não entraram, com o motivo. */
  bloqueadas: { disciplina: Disciplina; motivo: string }[];
  /** Créditos somados da grade. */
  creditos: number;
  /** Aulas semanais ocupadas em cada turno. */
  aulasPorTurno: Record<Turno, number>;
  /** A grade passa do limite de créditos da UFMA (exige pedido à secretaria; o nome do campo é antigo). */
  precisaCoordenacao: boolean;
  /**
   * Âncora interna da prioridade: o período para o qual a sugestão é feita. Com o período informado
   * é o seguinte ao atual; sem ele, é uma referência pelo histórico que não é mostrada como número.
   */
  periodoReferencia: number;
  /** O período de referência foi estimado pelo histórico (o aluno não informou). */
  periodoEstimado: boolean;
  /** Período da sugestão (o seguinte ao atual); `null` quando o aluno não informou o período. */
  periodoAlvo: number | null;
  /** Quantas disciplinas pesadas a grade tem. */
  pesadas: number;
}

/** Nome de cada turno: `titulo` para rótulos ("Manhã") e `nome` para frases ("manhã"). */
export const TURNOS: Record<Turno, { titulo: string; nome: string }> = {
  manha: { titulo: "Manhã", nome: "manhã" },
  tarde: { titulo: "Tarde", nome: "tarde" },
  noite: { titulo: "Noite", nome: "noite" },
};

/** Turno natural do curso: o BICT matutino tem turmas de manhã; o noturno, à noite. */
const ORDEM_TURNOS: Record<TurnoCurso, Turno[]> = {
  matutino: ["manha", "tarde", "noite"],
  noturno: ["noite", "manha", "tarde"],
};

/** Nome do núcleo nas frases de motivo das eletivas. */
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
  // Preparação: turnos livres, conjuntos por situação, currículo e horas eletivas que faltam.
  // Disciplinas em curso contam como concluídas (não são sugeridas de novo).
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

  // 1ª etapa: monta a fila de candidatas, com prioridade e motivo, e registra as que ficam de fora.
  for (const original of cur) {
    if (concluidas.has(original.codigo)) continue;
    const d = substitutas.get(original.codigo) ?? original;
    const periodo = periodoDisciplina(d, turnoCurso);
    // Não sugere disciplinas a mais de um período à frente da referência.
    if (periodo > periodoRef + 1) continue;
    // Eletiva só entra se ainda faltar hora no núcleo dela (ou na livre escolha).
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
    // Turnos possíveis: livres para o aluno e não marcados como sem turma.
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
        motivo: `Sem turma nos seus horários livres (${livres.map((t) => TURNOS[t].nome).join(", ")}), conforme você marcou`,
      });
      continue;
    }
    // Prioridade: quantas disciplinas adiante dependem desta, mais o peso da situação (abaixo).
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
    // Base aconselhada pendente reduz a prioridade, sem impedir a sugestão.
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
    // Optativa do ramo no lugar de uma vaga genérica: o motivo cita a vaga.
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

  // 2ª etapa: ordena a fila (prioridade, depois período e nome) e encaixa uma a uma, respeitando
  // créditos, limite de pesadas, horas eletivas que faltam e aulas que cabem em cada turno.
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
  // Limite de disciplinas da disponibilidade escolhida (hoje só "Só à noite": 5).
  const maxDisciplinas =
    DISPONIBILIDADES.find((x) => x.id === p.disponibilidade)?.maxDisciplinas ?? Infinity;
  for (const c of candidatas) {
    const d = c.disciplina;
    if (grade.length >= maxDisciplinas) {
      // Só avisa das que são do período de referência ou atrasadas; adiantamentos saem em silêncio,
      // como acontece no limite de créditos.
      if (periodoDisciplina(d, turnoCurso) <= periodoRef)
        bloqueadas.push({
          disciplina: d,
          motivo: `Adiada: limite de ${maxDisciplinas} disciplinas no semestre para quem estuda só à noite`,
        });
      continue;
    }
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
    // Primeiro turno, na ordem de preferência, onde as aulas ainda cabem.
    const aulas = aulasSemanais(d);
    const turno = c.turnos.find((t) => aulasPorTurno[t] + aulas <= CAPACIDADE_TURNO[t]);
    if (!turno) continue;
    aulasPorTurno[turno] += aulas;
    if (nucleoEletiva)
      horasEletivas.set(
        nucleoEletiva,
        (horasEletivas.get(nucleoEletiva) ?? 0) - (d.cargaHoraria ?? 0),
      );
    // Avisa quando o turno escolhido não é o previsto no PPC e o aluno não confirmou a turma.
    let motivo = c.motivo;
    const ofertaTurno = p.oferta?.[d.codigo]?.[turno];
    const foraDoPrevisto = !d.turnos.includes(turno) && ofertaTurno !== "disponivel";
    if (foraDoPrevisto)
      motivo += ` · o PPC prevê turma de ${d.turnos.map((t) => TURNOS[t].nome).join(" ou ")}: confira se há turma de ${TURNOS[turno].nome}`;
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
  // Conta as optativas aprovadas e em curso e distribui pelas vagas ainda pendentes, em ordem.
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
