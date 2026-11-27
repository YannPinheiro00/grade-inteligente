import { useEffect, useMemo, useRef, useState } from "react";
import {
  calcularGrade,
  calcularProgresso,
  curriculo,
  DISPONIBILIDADES,
  DURACAO_TRILHA,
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
import type { StatusDisciplina } from "@/components/TrilhaComputacao";
import { SITUACAO_SIGAA_ROTULO, type SituacaoSigaa, type TentativaResumo } from "@/lib/historico";

const CHAVE = "degree-path-compass:planejamento:v1";

interface Salvo {
  /** `null` = o aluno preferiu não informar; o período é estimado pelo histórico. */
  periodo: number | null;
  turnoCurso: TurnoCurso;
  engenharia: Engenharia;
  disp: Disponibilidade;
  maxCreditos: number;
  /** Máximo de disciplinas pesadas por semestre; `null` = sem limite. */
  maxPesadas: number | null;
  ajustesDificuldade: Record<string, AjusteDificuldade>;
  status: Record<string, StatusDisciplina>;
  /** Todas as tentativas lidas do histórico, por disciplina do catálogo. */
  tentativas: Record<string, TentativaResumo[]>;
  /** Oferta de turma conferida pelo aluno, por disciplina e turno. */
  oferta: Record<string, Partial<Record<Turno, OfertaTurno>>>;
  /**
   * Verdadeiro depois de "Limpar tudo" ou da remoção do histórico: as sugestões ficam escondidas
   * até o aluno informar algo novo ou pedir a grade de novo.
   */
  sugestoesLimpas: boolean;
}

const TURNOS_VALIDOS = new Set<string>(["manha", "tarde", "noite"]);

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
  oferta: {},
  sugestoesLimpas: false,
};

const STATUS_VALIDOS = new Set<StatusDisciplina>([
  "pendente",
  "aprovada",
  "cursando",
  "reprovada",
  "indeterminada",
]);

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
    const bruto = window.localStorage.getItem(CHAVE);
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
        Object.entries(v.ajustesDificuldade ?? {}).filter(
          ([, a]) => a === "dificil" || a === "tranquila",
        ),
      ),
      status,
      tentativas: validarTentativas(v.tentativas),
      oferta: validarOferta(v.oferta),
      sugestoesLimpas: v.sugestoesLimpas === true,
    };
  } catch {
    return null;
  }
}

/** Estado do planejamento do aluno, salvo neste navegador. Grade e previsão são sempre derivadas do estado atual. */
export function usePlanejamento() {
  const [estado, setEstado] = useState<Salvo>(PADRAO);
  const [restaurado, setRestaurado] = useState(false);
  const carregou = useRef(false);
  /** O aluno clicou em algum período (inclusive "prefiro não informar") nesta visita ou em uma anterior. */
  const periodoEscolhido = useRef(false);

  useEffect(() => {
    const salvo = carregar();
    if (salvo) {
      setEstado(salvo);
      periodoEscolhido.current = salvo.periodo !== PADRAO.periodo;
      setRestaurado(Object.keys(salvo.status).length > 0);
    }
    carregou.current = true;
  }, []);

  useEffect(() => {
    if (!carregou.current) return;
    try {
      window.localStorage.setItem(CHAVE, JSON.stringify(estado));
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
  const cursadas = useMemo(() => curriculo(engenharia), [engenharia]);
  const comStatus = (s: StatusDisciplina) =>
    cursadas.filter((d) => status[d.codigo] === s).map((d) => d.codigo);
  const aprovadas = useMemo(() => comStatus("aprovada"), [cursadas, status]); // eslint-disable-line react-hooks/exhaustive-deps
  const cursando = useMemo(() => comStatus("cursando"), [cursadas, status]); // eslint-disable-line react-hooks/exhaustive-deps
  const reprovadas = useMemo(() => comStatus("reprovada"), [cursadas, status]); // eslint-disable-line react-hooks/exhaustive-deps
  const indeterminadas = useMemo(() => comStatus("indeterminada"), [cursadas, status]); // eslint-disable-line react-hooks/exhaustive-deps
  const reprovacoesAnteriores = useMemo(
    () =>
      Object.entries(estado.tentativas)
        .filter(([, ts]) => ts.some((t) => t.situacao.startsWith("reprovado")))
        .map(([c]) => c),
    [estado.tentativas],
  );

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
    ],
  );
  const progresso = useMemo(
    () => calcularProgresso(engenharia, aprovadas, maxCreditos),
    [engenharia, aprovadas, maxCreditos],
  );

  const set =
    <K extends keyof Salvo>(k: K) =>
    (v: Salvo[K]) =>
      setEstado((e) => ({ ...e, [k]: v, sugestoesLimpas: false }));

  return {
    ...estado,
    status,
    restaurado,
    cursadas,
    aprovadas,
    cursando,
    reprovadas,
    indeterminadas,
    resultado,
    progresso,
    setPeriodo: (v: number | null) => {
      periodoEscolhido.current = true;
      setEstado((e) => ({ ...e, periodo: v, sugestoesLimpas: false }));
    },
    setTurnoCurso: (t: TurnoCurso) =>
      setEstado((e) => ({
        ...e,
        sugestoesLimpas: false,
        turnoCurso: t,
        // O matutino tem um semestre a menos na trilha: não deixa o período fora da matriz.
        periodo:
          e.periodo !== null && e.periodo > DURACAO_TRILHA[t] ? DURACAO_TRILHA[t] : e.periodo,
      })),
    setEngenharia: set("engenharia"),
    setDisp: set("disp"),
    setMaxCreditos: set("maxCreditos"),
    setMaxPesadas: set("maxPesadas"),
    /** `null` volta para a estimativa automática. */
    ajustarDificuldade: (codigo: string, ajuste: AjusteDificuldade | null) =>
      setEstado((e) => {
        const ajustes = { ...e.ajustesDificuldade };
        if (ajuste) ajustes[codigo] = ajuste;
        else delete ajustes[codigo];
        return { ...e, ajustesDificuldade: ajustes, sugestoesLimpas: false };
      }),
    alterarStatus: (codigo: string, novo: StatusDisciplina) =>
      setEstado((e) => ({ ...e, status: { ...e.status, [codigo]: novo }, sugestoesLimpas: false })),
    aplicarStatus: (mudancas: Record<string, StatusDisciplina>) =>
      setEstado((e) => ({ ...e, status: { ...e.status, ...mudancas }, sugestoesLimpas: false })),
    /** Aplica o histórico conferido: situações escolhidas e todas as tentativas lidas do arquivo. */
    aplicarHistorico: (
      mudancas: Record<string, StatusDisciplina>,
      tentativas: Record<string, TentativaResumo[]>,
    ) =>
      setEstado((e) => ({
        ...e,
        // Sem período escolhido (ainda no padrão), passa a estimar pelo histórico importado.
        periodo: e.periodo === PADRAO.periodo && !periodoEscolhido.current ? null : e.periodo,
        status: { ...e.status, ...mudancas },
        tentativas: { ...e.tentativas, ...tentativas },
        sugestoesLimpas: false,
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
        return { ...e, status: novo, sugestoesLimpas: false };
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
    limparOferta: () => setEstado((e) => ({ ...e, oferta: {} })),
    /**
     * Apaga o histórico (situações, tentativas e marcações de oferta) e limpa as sugestões.
     * Período, turno, engenharia, disponibilidade e ajustes de dificuldade continuam.
     */
    limparHistorico: () => {
      setRestaurado(false);
      setEstado((e) => ({ ...e, status: {}, tentativas: {}, oferta: {}, sugestoesLimpas: true }));
    },
    /** Volta a mostrar as sugestões depois de uma limpeza. */
    mostrarSugestoes: () => setEstado((e) => ({ ...e, sugestoesLimpas: false })),
  };
}

export type Planejamento = ReturnType<typeof usePlanejamento>;
