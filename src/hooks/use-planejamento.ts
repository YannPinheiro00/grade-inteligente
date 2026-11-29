/**
 * Estado central do planejamento: escolhas do aluno, situação das disciplinas, histórico lido,
 * grade sugerida e previsão de formatura. Também salva e recupera tudo na aba do navegador.
 */
import { trilhaEspecializacao } from "@/lib/trilhas-especializacao";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  calcularGrade,
  calcularProgresso,
  curriculo,
  DISPONIBILIDADES,
  duracaoPercurso,
  preencherVagasOptativas,
  ENGENHARIAS,
  LIMITE_CR_UFMA,
  periodoDisciplina,
  type AjusteDificuldade,
  type Disponibilidade,
  type Engenharia,
  type OfertaTurno,
  type Turno,
  type TurnoCurso,
} from "@/lib/grade";
import type { StatusDisciplina } from "@/components/TrilhaFormativa";
import { SITUACAO_SIGAA_ROTULO, type SituacaoSigaa, type TentativaResumo } from "@/lib/historico";

/** Chave usada para guardar o planejamento no armazenamento da aba. */
const CHAVE = "degree-path-compass:planejamento:v1";

/** Tudo o que é salvo do planejamento. */
interface Salvo {
  /** `null` = o aluno preferiu não informar; o período é estimado pelo histórico. */
  periodo: number | null;
  /** Turno de matrícula no BICT (define os períodos da matriz). */
  turnoCurso: TurnoCurso;
  /** Percurso escolhido: uma engenharia ou só o BICT. */
  engenharia: Engenharia;
  /** Turnos em que o aluno pode estudar. */
  disp: Disponibilidade;
  /** Máximo de créditos por semestre. */
  maxCreditos: number;
  /** Máximo de disciplinas pesadas por semestre; `null` = sem limite. */
  maxPesadas: number | null;
  /** Dificuldades corrigidas pelo aluno, por disciplina. */
  ajustesDificuldade: Record<string, AjusteDificuldade>;
  /** Situação de cada disciplina (aprovada, cursando, reprovada, a confirmar…). */
  status: Record<string, StatusDisciplina>;
  /** Todas as tentativas lidas do histórico, por disciplina do catálogo. */
  tentativas: Record<string, TentativaResumo[]>;
  /** Observação da leitura do histórico por disciplina (ex.: por que ficou "a confirmar"). */
  observacoes: Record<string, string>;
  /** Oferta de turma conferida pelo aluno, por disciplina e turno. */
  oferta: Record<string, Partial<Record<Turno, OfertaTurno>>>;
  /** Ramo de aprofundamento para as Optativas I, II e III; `null` = nenhum (vagas genéricas). */
  especializacao: string | null;
}

// Valores aceitos ao ler a oferta salva.
const TURNOS_VALIDOS = new Set<string>(["manha", "tarde", "noite"]);

/** Lê a oferta de turmas salva, descartando turnos ou valores desconhecidos. */
function validarOferta(v: unknown): Salvo["oferta"] {
  const out: Salvo["oferta"] = {};
  if (!v || typeof v !== "object") return out;
  for (const [cod, porTurno] of Object.entries(v as Record<string, unknown>)) {
    if (!porTurno || typeof porTurno !== "object") continue;
    const ok = Object.entries(porTurno as Record<string, unknown>).filter(
      ([t, o]) => TURNOS_VALIDOS.has(t) && (o === "disponivel" || o === "indisponivel"),
    );
    if (ok.length) out[cod] = Object.fromEntries(ok) as Partial<Record<Turno, OfertaTurno>>;
  }
  return out;
}

/** Planejamento inicial: 1º período, matutino, Computação, horário integral, sem histórico. */
const PADRAO: Salvo = {
  periodo: 1,
  turnoCurso: "matutino",
  engenharia: "computacao",
  disp: "integral",
  maxCreditos: LIMITE_CR_UFMA,
  maxPesadas: 3,
  ajustesDificuldade: {},
  status: {},
  tentativas: {},
  observacoes: {},
  oferta: {},
  especializacao: null,
};

// Situações aceitas ao ler o planejamento salvo.
const STATUS_VALIDOS = new Set<StatusDisciplina>([
  "pendente",
  "aprovada",
  "cursando",
  "reprovada",
  "indeterminada",
]);

/** Lê as tentativas salvas do histórico, descartando registros malformados. */
function validarTentativas(v: unknown): Record<string, TentativaResumo[]> {
  const out: Record<string, TentativaResumo[]> = {};
  if (!v || typeof v !== "object") return out;
  for (const [k, lista] of Object.entries(v as Record<string, unknown>)) {
    if (!Array.isArray(lista)) continue;
    out[k] = lista
      .filter(
        (t): t is TentativaResumo =>
          !!t &&
          typeof t === "object" &&
          typeof t.situacao === "string" &&
          t.situacao in SITUACAO_SIGAA_ROTULO,
      )
      .map((t) => ({
        periodoLetivo: typeof t.periodoLetivo === "string" ? t.periodoLetivo : null,
        codigo: typeof t.codigo === "string" ? t.codigo : null,
        situacao: t.situacao as SituacaoSigaa,
        nota: typeof t.nota === "number" ? t.nota : null,
      }));
  }
  return out;
}

/** Lê o planejamento salvo, descartando qualquer valor que não seja reconhecido. */
function carregar(): Salvo | null {
  try {
    const bruto = window.sessionStorage.getItem(CHAVE);
    if (!bruto) return null;
    const v = JSON.parse(bruto) as Partial<Salvo>;
    const status: Record<string, StatusDisciplina> = {};
    for (const [k, s] of Object.entries(v.status ?? {})) if (STATUS_VALIDOS.has(s)) status[k] = s;
    return {
      periodo:
        v.periodo === null
          ? null
          : Number.isInteger(v.periodo) && v.periodo! >= 1 && v.periodo! <= 11
            ? v.periodo!
            : PADRAO.periodo,
      turnoCurso: v.turnoCurso === "noturno" ? "noturno" : "matutino",
      engenharia: ENGENHARIAS.some((e) => e.id === v.engenharia)
        ? v.engenharia!
        : PADRAO.engenharia,
      disp: DISPONIBILIDADES.some((d) => d.id === v.disp) ? v.disp! : PADRAO.disp,
      maxCreditos:
        typeof v.maxCreditos === "number" && v.maxCreditos >= 8 && v.maxCreditos <= 36
          ? v.maxCreditos
          : PADRAO.maxCreditos,
      maxPesadas:
        v.maxPesadas === null
          ? null
          : Number.isInteger(v.maxPesadas) && v.maxPesadas! >= 1 && v.maxPesadas! <= 6
            ? v.maxPesadas!
            : PADRAO.maxPesadas,
      ajustesDificuldade: Object.fromEntries(
        Object.entries((v.ajustesDificuldade ?? {}) as Record<string, string>)
          // Valores da versão anterior: "dificil" → pesada, "tranquila" → leve.
          .map(([c, a]) => [c, a === "dificil" ? "pesada" : a === "tranquila" ? "leve" : a])
          .filter(([, a]) => a === "leve" || a === "moderada" || a === "pesada"),
      ),
      status,
      tentativas: validarTentativas(v.tentativas),
      observacoes: Object.fromEntries(
        Object.entries((v.observacoes ?? {}) as Record<string, unknown>).filter(
          (x): x is [string, string] => typeof x[1] === "string",
        ),
      ),
      oferta: validarOferta(v.oferta),
      especializacao: trilhaEspecializacao(v.especializacao as string | null)?.id ?? null,
    };
  } catch {
    return null;
  }
}

/**
 * Estado do planejamento do aluno. Fica salvo só nesta aba (sessionStorage): recarregar a página
 * mantém tudo; fechar e abrir de novo começa do zero. Grade e previsão são sempre derivadas do estado.
 */
export function usePlanejamento() {
  const [estado, setEstado] = useState<Salvo>(PADRAO);
  // Só começa a salvar depois de ler o que já estava salvo, para não sobrescrever com o padrão.
  const carregou = useRef(false);
  /** O aluno clicou em algum período (inclusive "prefiro não informar") nesta visita ou em uma anterior. */
  const periodoEscolhido = useRef(false);

  useEffect(() => {
    // Versões anteriores guardavam o planejamento de forma permanente; apaga essa cópia antiga.
    try {
      window.localStorage.removeItem(CHAVE);
    } catch {
      // Sem acesso ao armazenamento: nada a apagar.
    }
    const salvo = carregar();
    if (salvo) {
      setEstado(salvo);
      periodoEscolhido.current = salvo.periodo !== PADRAO.periodo;
    }
    carregou.current = true;
  }, []);

  // Salva o estado a cada mudança.
  useEffect(() => {
    if (!carregou.current) return;
    try {
      window.sessionStorage.setItem(CHAVE, JSON.stringify(estado));
    } catch {
      // Armazenamento indisponível (modo privado etc.): o app segue funcionando sem salvar.
    }
  }, [estado]);

  const { periodo, turnoCurso, engenharia, disp, maxCreditos, maxPesadas, ajustesDificuldade } =
    estado;
  // Vagas Optativa I–III preenchidas pelas optativas do 2º ciclo já cursadas.
  const status = useMemo(
    () =>
      preencherVagasOptativas(estado.status, engenharia, {
        aprovada: "aprovada",
        cursando: "cursando",
        pendente: "pendente",
      }) as Record<string, StatusDisciplina>,
    [estado.status, engenharia],
  );
  // Currículo do percurso e listas de códigos por situação, usadas pelo motor de sugestão.
  const cursadas = useMemo(() => curriculo(engenharia), [engenharia]);
  const comStatus = (s: StatusDisciplina) =>
    cursadas.filter((d) => status[d.codigo] === s).map((d) => d.codigo);
  const aprovadas = useMemo(() => comStatus("aprovada"), [cursadas, status]); // eslint-disable-line react-hooks/exhaustive-deps
  const cursando = useMemo(() => comStatus("cursando"), [cursadas, status]); // eslint-disable-line react-hooks/exhaustive-deps
  const reprovadas = useMemo(() => comStatus("reprovada"), [cursadas, status]); // eslint-disable-line react-hooks/exhaustive-deps
  const indeterminadas = useMemo(() => comStatus("indeterminada"), [cursadas, status]); // eslint-disable-line react-hooks/exhaustive-deps
  // Disciplinas com alguma reprovação no histórico (sobem um nível de dificuldade).
  const reprovacoesAnteriores = useMemo(
    () =>
      Object.entries(estado.tentativas)
        .filter(([, ts]) => ts.some((t) => t.situacao.startsWith("reprovado")))
        .map(([c]) => c),
    [estado.tentativas],
  );

  // Ramo de aprofundamento escolhido (ou null).
  const ramo = trilhaEspecializacao(estado.especializacao);

  /** Nenhuma disciplina marcada nem histórico importado: ainda não há base para sugerir nada. */
  const semHistorico = useMemo(
    () =>
      Object.keys(estado.tentativas).length === 0 &&
      Object.values(estado.status).every((st) => st === "pendente"),
    [estado.status, estado.tentativas],
  );

  // Grade sugerida para o próximo semestre, recalculada a cada mudança.
  const resultado = useMemo(
    () =>
      calcularGrade({
        periodo,
        turnoCurso,
        engenharia,
        disponibilidade: disp,
        aprovadas,
        cursando,
        reprovadas,
        maxCreditos,
        maxPesadas,
        ajustesDificuldade,
        indeterminadas,
        reprovacoesAnteriores,
        oferta: estado.oferta,
        // O ramo só vale para Computação, onde existem as vagas de Optativa I, II e III.
        optativasPreferidas:
          engenharia === "computacao" && ramo
            ? { codigos: ramo.optativas, rotulo: ramo.nome }
            : undefined,
      }),
    [
      periodo,
      turnoCurso,
      engenharia,
      disp,
      aprovadas,
      cursando,
      reprovadas,
      maxCreditos,
      maxPesadas,
      ajustesDificuldade,
      indeterminadas,
      reprovacoesAnteriores,
      estado.oferta,
      ramo,
    ],
  );
  // Previsão de formatura e andamento por categoria.
  const progresso = useMemo(
    () => calcularProgresso(engenharia, aprovadas, maxCreditos),
    [engenharia, aprovadas, maxCreditos],
  );

  // Cria uma função que altera um único campo do estado.
  const set =
    <K extends keyof Salvo>(k: K) =>
    (v: Salvo[K]) =>
      setEstado((e) => ({ ...e, [k]: v }));

  // Valores e ações disponíveis para a página.
  return {
    ...estado,
    status,
    cursadas,
    aprovadas,
    cursando,
    reprovadas,
    indeterminadas,
    resultado,
    semHistorico,
    progresso,
    /** Muda o período atual; `null` = prefiro não informar. */
    setPeriodo: (v: number | null) => {
      periodoEscolhido.current = true;
      setEstado((e) => ({ ...e, periodo: v }));
    },
    /** Muda o turno de matrícula no BICT. */
    setTurnoCurso: (t: TurnoCurso) =>
      setEstado((e) => ({
        ...e,
        turnoCurso: t,
        // O matutino tem um semestre a menos na trilha: não deixa o período fora da matriz.
        periodo:
          e.periodo !== null && e.periodo > duracaoPercurso(e.engenharia, t)
            ? duracaoPercurso(e.engenharia, t)
            : e.periodo,
      })),
    /** Muda o percurso; só o BICT tem menos semestres, então o período é ajustado à matriz. */
    setEngenharia: (eng: Engenharia) =>
      setEstado((e) => {
        const max = duracaoPercurso(eng, e.turnoCurso);
        return {
          ...e,
          engenharia: eng,
          periodo: e.periodo !== null && e.periodo > max ? max : e.periodo,
        };
      }),
    // Disponibilidade, limite de créditos e limite de pesadas.
    setDisp: set("disp"),
    setMaxCreditos: set("maxCreditos"),
    setMaxPesadas: set("maxPesadas"),
    /** `null` volta para a estimativa automática. */
    ajustarDificuldade: (codigo: string, ajuste: AjusteDificuldade | null) =>
      setEstado((e) => {
        const ajustes = { ...e.ajustesDificuldade };
        if (ajuste) ajustes[codigo] = ajuste;
        else delete ajustes[codigo];
        return { ...e, ajustesDificuldade: ajustes };
      }),
    /** Muda a situação de uma disciplina. */
    alterarStatus: (codigo: string, novo: StatusDisciplina) =>
      setEstado((e) => {
        // Ao decidir a situação de uma disciplina "a confirmar", a observação da leitura sai.
        const observacoes = { ...e.observacoes };
        if (e.status[codigo] === "indeterminada" && novo !== "indeterminada")
          delete observacoes[codigo];
        return { ...e, status: { ...e.status, [codigo]: novo }, observacoes };
      }),
    /** Aplica várias situações de uma vez. */
    aplicarStatus: (mudancas: Record<string, StatusDisciplina>) =>
      setEstado((e) => ({ ...e, status: { ...e.status, ...mudancas } })),
    /** Aplica o histórico conferido: situações escolhidas e todas as tentativas lidas do arquivo. */
    aplicarHistorico: (
      mudancas: Record<string, StatusDisciplina>,
      tentativas: Record<string, TentativaResumo[]>,
      observacoes: Record<string, string> = {},
    ) =>
      setEstado((e) => ({
        ...e,
        // Sem período escolhido (ainda no padrão), passa a estimar pelo histórico importado.
        periodo: e.periodo === PADRAO.periodo && !periodoEscolhido.current ? null : e.periodo,
        status: { ...e.status, ...mudancas },
        tentativas: { ...e.tentativas, ...tentativas },
        observacoes: { ...e.observacoes, ...observacoes },
      })),
    /** Marca como aprovadas as obrigatórias de períodos anteriores ainda não marcadas; não mexe em reprovadas nem cursando. */
    marcarPeriodosAnteriores: () =>
      setEstado((e) => {
        const novo = { ...e.status };
        for (const d of cursadas) {
          const atual = novo[d.codigo] ?? "pendente";
          if (
            e.periodo !== null &&
            !d.optativa &&
            atual === "pendente" &&
            periodoDisciplina(d, e.turnoCurso) < e.periodo
          )
            novo[d.codigo] = "aprovada";
        }
        return { ...e, status: novo };
      }),
    /** Marca a oferta de turma de uma disciplina num turno; `null` volta para "não conferida". */
    marcarOferta: (codigo: string, turno: Turno, valor: OfertaTurno | null) =>
      setEstado((e) => {
        const daDisciplina = { ...e.oferta[codigo] };
        if (valor) daDisciplina[turno] = valor;
        else delete daDisciplina[turno];
        const oferta = { ...e.oferta };
        if (Object.keys(daDisciplina).length) oferta[codigo] = daDisciplina;
        else delete oferta[codigo];
        return { ...e, oferta };
      }),
    /** Esquece toda a oferta de turmas informada. */
    limparOferta: () => setEstado((e) => ({ ...e, oferta: {} })),
    /** Escolhe (ou tira, com `null`) o ramo de aprofundamento das Optativas I, II e III. */
    setEspecializacao: (id: string | null) =>
      setEstado((e) => ({ ...e, especializacao: trilhaEspecializacao(id)?.id ?? null })),
    /** Volta ao ponto zero (sem histórico e sem sugestões), mantendo só o turno do curso. */
    limparHistorico: () => {
      periodoEscolhido.current = false;
      setEstado((e) => ({ ...PADRAO, turnoCurso: e.turnoCurso }));
    },
  };
}

/** Tipo do objeto devolvido por usePlanejamento, usado pelos componentes. */
export type Planejamento = ReturnType<typeof usePlanejamento>;
