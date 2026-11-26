import { useEffect, useMemo, useRef, useState } from "react";
import {
  calcularGrade,
  calcularProgresso,
  curriculo,
  DISPONIBILIDADES,
  ENGENHARIAS,
  LIMITE_CR_UFMA,
  periodoDisciplina,
  type AjusteDificuldade,
  type Disponibilidade,
  type Engenharia,
  type TurnoCurso,
} from "@/lib/grade";
import type { StatusDisciplina } from "@/components/TrilhaComputacao";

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
};

const STATUS_VALIDOS = new Set<StatusDisciplina>(["pendente", "aprovada", "cursando", "reprovada"]);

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
          : Number.isInteger(v.periodo) && v.periodo! >= 1 && v.periodo! <= 10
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

  useEffect(() => {
    const salvo = carregar();
    if (salvo) {
      setEstado(salvo);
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

  const {
    periodo,
    turnoCurso,
    engenharia,
    disp,
    maxCreditos,
    maxPesadas,
    ajustesDificuldade,
    status,
  } = estado;
  const cursadas = useMemo(() => curriculo(engenharia), [engenharia]);
  const comStatus = (s: StatusDisciplina) =>
    cursadas.filter((d) => status[d.codigo] === s).map((d) => d.codigo);
  const aprovadas = useMemo(() => comStatus("aprovada"), [cursadas, status]); // eslint-disable-line react-hooks/exhaustive-deps
  const cursando = useMemo(() => comStatus("cursando"), [cursadas, status]); // eslint-disable-line react-hooks/exhaustive-deps
  const reprovadas = useMemo(() => comStatus("reprovada"), [cursadas, status]); // eslint-disable-line react-hooks/exhaustive-deps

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
    ],
  );
  const progresso = useMemo(
    () => calcularProgresso(engenharia, aprovadas, maxCreditos),
    [engenharia, aprovadas, maxCreditos],
  );

  const set =
    <K extends keyof Salvo>(k: K) =>
    (v: Salvo[K]) =>
      setEstado((e) => ({ ...e, [k]: v }));

  return {
    ...estado,
    restaurado,
    cursadas,
    aprovadas,
    cursando,
    reprovadas,
    resultado,
    progresso,
    setPeriodo: set("periodo"),
    setTurnoCurso: set("turnoCurso"),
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
        return { ...e, ajustesDificuldade: ajustes };
      }),
    alterarStatus: (codigo: string, novo: StatusDisciplina) =>
      setEstado((e) => ({ ...e, status: { ...e.status, [codigo]: novo } })),
    aplicarStatus: (mudancas: Record<string, StatusDisciplina>) =>
      setEstado((e) => ({ ...e, status: { ...e.status, ...mudancas } })),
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
    limparHistorico: () => setEstado((e) => ({ ...e, status: {} })),
  };
}

export type Planejamento = ReturnType<typeof usePlanejamento>;
