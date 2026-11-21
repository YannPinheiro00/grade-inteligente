export type Turno = "manha" | "tarde" | "noite";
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
}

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

export const DISCIPLINAS: Disciplina[] = [
  { codigo: "BICT101", nome: "Cálculo I", periodo: 1, creditos: 6, preReq: [], turnos: ["manha", "noite"], engenharias: "bict" },
  { codigo: "BICT102", nome: "Geometria Analítica", periodo: 1, creditos: 4, preReq: [], turnos: ["manha", "tarde"], engenharias: "bict" },
  { codigo: "BICT103", nome: "Introdução à Programação", periodo: 1, creditos: 4, preReq: [], turnos: ["tarde", "noite"], engenharias: "bict" },
  { codigo: "BICT104", nome: "Química Geral", periodo: 1, creditos: 4, preReq: [], turnos: ["manha"], engenharias: "bict" },
  { codigo: "BICT201", nome: "Cálculo II", periodo: 2, creditos: 6, preReq: ["BICT101"], turnos: ["manha", "noite"], engenharias: "bict" },
  { codigo: "BICT202", nome: "Álgebra Linear", periodo: 2, creditos: 4, preReq: ["BICT102"], turnos: ["tarde", "noite"], engenharias: "bict" },
  { codigo: "BICT203", nome: "Física I", periodo: 2, creditos: 6, preReq: ["BICT101"], turnos: ["manha", "tarde"], engenharias: "bict" },
  { codigo: "BICT204", nome: "Estrutura de Dados", periodo: 2, creditos: 4, preReq: ["BICT103"], turnos: ["tarde"], engenharias: "bict" },
  { codigo: "BICT305", nome: "Química Tecnológica", periodo: 3, creditos: 4, preReq: ["BICT104"], turnos: ["manha", "noite"], engenharias: "bict" },
  { codigo: "BICT301", nome: "Cálculo III", periodo: 3, creditos: 4, preReq: ["BICT201"], turnos: ["manha", "noite"], engenharias: "bict" },
  { codigo: "BICT302", nome: "Física II", periodo: 3, creditos: 6, preReq: ["BICT203"], turnos: ["manha", "noite"], engenharias: "bict" },
  { codigo: "BICT303", nome: "Probabilidade e Estatística", periodo: 3, creditos: 4, preReq: ["BICT201"], turnos: ["tarde", "noite"], engenharias: "bict" },
  { codigo: "BICT304", nome: "Desenho Técnico", periodo: 3, creditos: 4, preReq: [], turnos: ["tarde"], engenharias: "bict" },
  { codigo: "BICT401", nome: "Equações Diferenciais", periodo: 4, creditos: 4, preReq: ["BICT301"], turnos: ["manha", "noite"], engenharias: "bict" },
  { codigo: "BICT402", nome: "Física III", periodo: 4, creditos: 6, preReq: ["BICT302"], turnos: ["tarde", "noite"], engenharias: "bict" },
  { codigo: "BICT403", nome: "Métodos Numéricos", periodo: 4, creditos: 4, preReq: ["BICT202", "BICT103"], turnos: ["tarde"], engenharias: "bict" },
  { codigo: "ECP501", nome: "Arquitetura de Computadores", periodo: 5, creditos: 4, preReq: ["BICT204"], turnos: ["manha", "noite"], engenharias: ["computacao"] },
  { codigo: "ECP502", nome: "Sistemas Digitais", periodo: 5, creditos: 4, preReq: ["BICT402"], turnos: ["tarde"], engenharias: ["computacao", "eletrica"] },
  { codigo: "ECP503", nome: "Banco de Dados", periodo: 5, creditos: 4, preReq: ["BICT204"], turnos: ["noite"], engenharias: ["computacao", "producao"] },
  { codigo: "ECV501", nome: "Resistência dos Materiais", periodo: 5, creditos: 6, preReq: ["BICT302"], turnos: ["manha", "tarde"], engenharias: ["civil", "mecanica"] },
  { codigo: "ECV502", nome: "Topografia", periodo: 5, creditos: 4, preReq: ["BICT304"], turnos: ["manha"], engenharias: ["civil"] },
  { codigo: "EEL501", nome: "Circuitos Elétricos I", periodo: 5, creditos: 6, preReq: ["BICT402", "BICT401"], turnos: ["manha", "noite"], engenharias: ["eletrica", "computacao"] },
  { codigo: "EME501", nome: "Termodinâmica", periodo: 5, creditos: 4, preReq: ["BICT302"], turnos: ["tarde", "noite"], engenharias: ["mecanica", "producao"] },
  { codigo: "EPR501", nome: "Pesquisa Operacional", periodo: 5, creditos: 4, preReq: ["BICT303", "BICT202"], turnos: ["noite"], engenharias: ["producao", "computacao"] },
  { codigo: "EPR502", nome: "Gestão da Produção", periodo: 5, creditos: 4, preReq: [], turnos: ["tarde", "noite"], engenharias: ["producao"] },
  { codigo: "OPT01", nome: "Empreendedorismo", periodo: 3, creditos: 2, preReq: [], turnos: ["noite"], engenharias: "bict", optativa: true },
  { codigo: "OPT02", nome: "Inglês Instrumental", periodo: 2, creditos: 2, preReq: [], turnos: ["tarde", "noite"], engenharias: "bict", optativa: true },
  { codigo: "OPT03", nome: "Ciência de Dados", periodo: 4, creditos: 4, preReq: ["BICT303"], turnos: ["noite"], engenharias: "bict", optativa: true },
  { codigo: "OPT04", nome: "Ética e Sociedade", periodo: 1, creditos: 2, preReq: [], turnos: ["manha", "noite"], engenharias: "bict", optativa: true },
];

/** Créditos de optativas exigidos para formar. */
export const CREDITOS_OPTATIVOS_EXIGIDOS = 6;

export type Categoria = "calculo" | "fisica" | "quimica" | "obrigatoria" | "optativa";
export const CATEGORIA_LABEL: Record<Categoria, string> = {
  calculo: "Cálculo", fisica: "Física", quimica: "Química", obrigatoria: "Outras obrigatórias", optativa: "Optativas",
};

export function categoria(d: Disciplina): Categoria {
  if (d.optativa) return "optativa";
  if (/Cálculo|Equações Diferenciais/.test(d.nome)) return "calculo";
  if (/Física/.test(d.nome)) return "fisica";
  if (/Química/.test(d.nome)) return "quimica";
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
  const opts = cur.filter((d) => d.optativa);
  const credOpt = opts.filter((d) => aprovadas.has(d.codigo)).reduce((a, d) => a + d.creditos, 0);
  const faltaCredOpt = Math.max(0, CREDITOS_OPTATIVOS_EXIGIDOS - credOpt);
  const optFeitas = opts.filter((d) => aprovadas.has(d.codigo)).length;
  // menor número de optativas que cobre os créditos que faltam
  const restantesOpt = opts.filter((d) => !aprovadas.has(d.codigo)).sort((a, b) => b.creditos - a.creditos);
  let faltamOpt = 0, acc = 0;
  for (const d of restantesOpt) { if (acc >= faltaCredOpt) break; acc += d.creditos; faltamOpt++; }
  porCategoria.push({ categoria: "optativa", feitas: optFeitas, total: optFeitas + faltamOpt, faltam: faltamOpt });

  const pendObrig = obrig.filter((d) => !aprovadas.has(d.codigo));
  const faltamCreditos = pendObrig.reduce((a, d) => a + d.creditos, 0) + faltaCredOpt;
  // profundidade da cadeia de pré-requisitos pendentes
  const memo = new Map<string, number>();
  const prof = (c: string): number => {
    if (aprovadas.has(c)) return 0;
    if (memo.has(c)) return memo.get(c)!;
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
  engenharia: Engenharia;
  disponibilidade: Disponibilidade;
  aprovadas: string[];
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
}

/** Calcula a grade recomendada: reprovadas primeiro, depois atrasadas, depois do período, respeitando pré-requisitos, turnos e limite de créditos. */
export function calcularGrade(p: Perfil): Resultado {
  const turnosLivres = DISPONIBILIDADES.find((d) => d.id === p.disponibilidade)!.turnos;
  const aprovadas = new Set(p.aprovadas);
  const reprovadas = new Set(p.reprovadas);
  const candidatas: Sugestao[] = [];
  const bloqueadas: Resultado["bloqueadas"] = [];

  for (const d of DISCIPLINAS) {
    if (aprovadas.has(d.codigo)) continue;
    if (d.engenharias !== "bict" && !d.engenharias.includes(p.engenharia)) continue;
    if (d.periodo > p.periodo + 1) continue;
    const faltando = d.preReq.filter((r) => !aprovadas.has(r));
    if (faltando.length) {
      if (d.periodo <= p.periodo + 1) bloqueadas.push({ disciplina: d, motivo: `Falta pré-requisito: ${faltando.join(", ")}` });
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
    else if (d.periodo < p.periodo) { prioridade += 60; motivo = `Atrasada (${d.periodo}º período)`; }
    else if (d.periodo === p.periodo) { prioridade += 40; motivo = "Do seu período atual"; }
    else { prioridade += 10; motivo = "Adiantamento do próximo período"; }
    if (destrava > 0) motivo += ` · destrava ${destrava}`;
    candidatas.push({ disciplina: d, turno, prioridade, motivo });
  }

  candidatas.sort((a, b) => b.prioridade - a.prioridade);
  const grade: Sugestao[] = [];
  let creditos = 0;
  for (const c of candidatas) {
    if (creditos + c.disciplina.creditos > p.maxCreditos) continue;
    grade.push(c);
    creditos += c.disciplina.creditos;
  }
  return { grade, bloqueadas, creditos };
}
