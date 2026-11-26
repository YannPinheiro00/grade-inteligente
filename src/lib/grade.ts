import { CATALOGO_PPC } from "./catalogo-ppc";

export type Turno = "manha" | "tarde" | "noite";
export type TurnoCurso = "matutino" | "noturno";
export type Disponibilidade = "integral" | "manha-tarde" | "noite" | "trabalha-manha" | "trabalha-tarde";
export type Engenharia = "civil" | "computacao" | "eletrica" | "mecanica" | "producao";

export interface Disciplina {
  codigo: string;
  nome: string;
  periodo: number;
  creditos: number;
  preReq: string[];
  turnos: Turno[];
  engenharias: Engenharia[] | "bict";
  optativa?: boolean;
  grupo?: "comum" | "formativo" | "generalista" | "tecnologico" | "especifico" | "optativa-computacao";
  cargaHoraria?: number;
  creditosTeoricos?: number;
  creditosPraticos?: number;
  periodoNoturno?: number;
  fonte?: string;
  notaTurno?: string;
  exigeNorma?: boolean;
}

/** Duração regular prevista para o BICT por turno de matrícula. */
export const DURACAO_BICT: Record<TurnoCurso, number> = { matutino: 6, noturno: 7 };

export const ENGENHARIAS: { id: Engenharia; nome: string }[] = [
  { id: "computacao", nome: "Engenharia de Computação" },
  { id: "civil", nome: "Engenharia Civil" },
  { id: "eletrica", nome: "Engenharia Elétrica" },
  { id: "mecanica", nome: "Engenharia Mecânica" },
  { id: "producao", nome: "Engenharia de Produção" },
];

export const DISPONIBILIDADES: { id: Disponibilidade; nome: string; desc: string; turnos: Turno[] }[] = [
  { id: "integral", nome: "Dia todo", desc: "Manhã, tarde e noite", turnos: ["manha", "tarde", "noite"] },
  { id: "manha-tarde", nome: "Diurno", desc: "Manhã e tarde", turnos: ["manha", "tarde"] },
  { id: "trabalha-manha", nome: "Trabalho de manhã", desc: "Tarde e noite livres", turnos: ["tarde", "noite"] },
  { id: "trabalha-tarde", nome: "Trabalho à tarde", desc: "Manhã e noite livres", turnos: ["manha", "noite"] },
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
  tecnologico: "BICT · Tecnológico de Computação",
  especifico: "Computação · Núcleo específico",
  "optativa-computacao": "Computação · Optativas",
};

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
  calculo: "Cálculo", fisica: "Física", quimica: "Química", obrigatoria: "Outras obrigatórias", optativa: "Optativas",
};

export function categoria(d: Disciplina): Categoria {
  if (d.optativa) return "optativa";
  if (/Cálculo|Equações Diferenciais|Funções de Várias Variáveis/.test(d.nome)) return "calculo";
  if (/Física|Fenômenos Mecânicos|Oscilações, Ondas|Fenômenos Eletromagnéticos/.test(d.nome)) return "fisica";
  if (/Química/i.test(d.nome)) return "quimica";
  return "obrigatoria";
}

export function curriculo(eng: Engenharia): Disciplina[] {
  return DISCIPLINAS.filter((d) => d.engenharias === "bict" || d.engenharias.includes(eng));
}

export interface Progresso {
  porCategoria: { categoria: Categoria; feitas: number; total: number; faltam: number }[];
  faltamDisciplinas: number;
  faltamCreditos: number;
  semestres: number;
}

/**
 * Estima a formatura: optativas contam por créditos exigidos; semestres = maior entre
 * créditos restantes / carga por semestre e a cadeia de pré-requisitos restante.
 */
export function calcularProgresso(eng: Engenharia, aprovadasLista: string[], maxCreditos: number): Progresso {
  const aprovadas = new Set(aprovadasLista);
  const cur = curriculo(eng);
  const obrig = cur.filter((d) => !d.optativa);
  const ordem: Categoria[] = ["calculo", "fisica", "quimica", "obrigatoria"];
  const porCategoria: Progresso["porCategoria"] = ordem.map((c) => {
    const ds = obrig.filter((d) => categoria(d) === c);
    const feitas = ds.filter((d) => aprovadas.has(d.codigo)).length;
    return { categoria: c, feitas, total: ds.length, faltam: ds.length - feitas };
  });
  // Electives satisfy their own nucleus; BICT choices do not count as second-cycle electives.
  const exigencias = [
    { grupo: "formativo", horas: 90 }, // 330h minimum minus 240h of mandatory engineering formation.
    { grupo: eng === "computacao" ? "optativa-computacao" : "generalista", horas: eng === "computacao" ? 180 : 720 },
  ];
  let faltamOpt = 0, faltaCredOpt = 0, optFeitas = 0;
  for (const exigencia of exigencias) {
    const opts = cur.filter((d) => d.optativa && d.grupo === exigencia.grupo);
    const feitas = opts.filter((d) => aprovadas.has(d.codigo));
    optFeitas += feitas.length;
    let horasRestantes = Math.max(0, exigencia.horas - feitas.reduce((a, d) => a + (d.cargaHoraria ?? 0), 0));
    for (const d of opts.filter((d) => !aprovadas.has(d.codigo)).sort((a, b) => (b.cargaHoraria ?? 0) - (a.cargaHoraria ?? 0))) {
      if (horasRestantes <= 0) break;
      horasRestantes -= d.cargaHoraria ?? 0;
      faltaCredOpt += d.creditos;
      faltamOpt++;
    }
  }
  porCategoria.push({ categoria: "optativa", feitas: optFeitas, total: optFeitas + faltamOpt, faltam: faltamOpt });

  const pendObrig = obrig.filter((d) => !aprovadas.has(d.codigo));
  const faltamCreditos = pendObrig.reduce((a, d) => a + d.creditos, 0) + faltaCredOpt;
  // profundidade da cadeia de pré-requisitos pendentes
  const memo = new Map<string, number>();
  const prof = (c: string): number => {
    if (aprovadas.has(c)) return 0;
    const cached = memo.get(c);
    if (cached !== undefined) return cached;
    const d = DISCIPLINAS.find((x) => x.codigo === c);
    const v = 1 + Math.max(0, ...(d?.preReq ?? []).map(prof));
    memo.set(c, v);
    return v;
  };
  const cadeia = Math.max(0, ...pendObrig.map((d) => prof(d.codigo)));
  const semestres = faltamCreditos === 0 ? 0 : Math.max(cadeia, Math.ceil(faltamCreditos / Math.max(1, maxCreditos)));
  const faltamDisciplinas = porCategoria.reduce((a, c) => a + c.faltam, 0);
  return { porCategoria, faltamDisciplinas, faltamCreditos, semestres };
}

export interface Perfil {
  periodo: number;
  turnoCurso?: TurnoCurso;
  engenharia: Engenharia;
  disponibilidade: Disponibilidade;
  aprovadas: string[];
  cursando?: string[];
  reprovadas: string[];
  maxCreditos: number;
}

export interface Sugestao {
  disciplina: Disciplina;
  turno: Turno;
  prioridade: number;
  motivo: string;
}

export interface Resultado {
  grade: Sugestao[];
  bloqueadas: { disciplina: Disciplina; motivo: string }[];
  creditos: number;
  aulasPorTurno: Record<Turno, number>;
  precisaCoordenacao: boolean;
}

/** Calcula a grade recomendada: reprovadas primeiro, depois atrasadas, depois do período, respeitando pré-requisitos, turnos e limite de créditos. */
export function calcularGrade(p: Perfil): Resultado {
  const turnoCurso: TurnoCurso = p.turnoCurso ?? "matutino";
  const turnosLivres = DISPONIBILIDADES.find((d) => d.id === p.disponibilidade)?.turnos ?? [];
  const aprovadas = new Set([...p.aprovadas, ...(p.cursando ?? [])]);
  const reprovadas = new Set(p.reprovadas);
  const candidatas: Sugestao[] = [];
  const bloqueadas: Resultado["bloqueadas"] = [];

  for (const d of DISCIPLINAS) {
    if (aprovadas.has(d.codigo)) continue;
    if (d.engenharias !== "bict" && !d.engenharias.includes(p.engenharia)) continue;
    const periodo = periodoDisciplina(d, turnoCurso);
    if (periodo > p.periodo + 1 && !d.optativa) continue;
    if (d.exigeNorma) {
      bloqueadas.push({ disciplina: d, motivo: "Requisitos dependem de normas específicas do colegiado" });
      continue;
    }
    const faltando = d.preReq.filter((r) => !aprovadas.has(r));
    if (faltando.length) {
      if (periodo <= p.periodo + 1) bloqueadas.push({ disciplina: d, motivo: `Falta pré-requisito: ${faltando.join(", ")}` });
      continue;
    }
    const turno = d.turnos.find((t) => turnosLivres.includes(t));
    if (!turno) {
      bloqueadas.push({ disciplina: d, motivo: "Sem turma no seu horário disponível" });
      continue;
    }
    // quantas disciplinas esta destrava
    const destrava = DISCIPLINAS.filter((x) => x.preReq.includes(d.codigo)).length;
    let prioridade = destrava * 5;
    let motivo: string;
    if (reprovadas.has(d.codigo)) { prioridade += 100; motivo = "Reprovada — refazer o quanto antes"; }
    else if (periodo < p.periodo) { prioridade += 60; motivo = `Atrasada (${periodo}º período)`; }
    else if (periodo === p.periodo) { prioridade += 40; motivo = "Do seu período atual"; }
    else { prioridade += 10; motivo = "Adiantamento do próximo período"; }
    if (destrava > 0) motivo += ` · destrava ${destrava}`;
    candidatas.push({ disciplina: d, turno, prioridade, motivo });
  }

  candidatas.sort((a, b) => b.prioridade - a.prioridade);
  const grade: Sugestao[] = [];
  let creditos = 0;
  const aulasPorTurno: Record<Turno, number> = { manha: 0, tarde: 0, noite: 0 };
  for (const c of candidatas) {
    if (creditos + c.disciplina.creditos > p.maxCreditos) continue;
    const aulas = aulasSemanais(c.disciplina);
    const turno = c.disciplina.turnos.find((t) => turnosLivres.includes(t) && aulasPorTurno[t] + aulas <= CAPACIDADE_TURNO[t]);
    if (!turno) continue;
    aulasPorTurno[turno] += aulas;
    grade.push({ ...c, turno });
    creditos += c.disciplina.creditos;
  }
  return { grade, bloqueadas, creditos, aulasPorTurno, precisaCoordenacao: creditos > LIMITE_CR_UFMA };
}
