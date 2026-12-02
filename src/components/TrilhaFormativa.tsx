/**
 * Fluxograma da trilha formativa: as disciplinas obrigatórias do percurso em colunas por
 * período, agrupadas por núcleo, com setas das bases aconselhadas, a situação de cada uma
 * (aprovada, cursando, sugerida, a cursar, a confirmar), o painel de detalhes, a sugestão de
 * disciplinas e as opções de optativa e ramo de aprofundamento.
 */
import type { ReactNode } from "react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Check, CircleHelp, Clock, Info, Pause, Play, Star, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SeletorDificuldade, SeletorStatus } from "@/components/planejamento/basicos";
import { descreverTentativas, type TentativaResumo } from "@/lib/historico";
import {
  BASES_OPTATIVAS,
  TRILHAS_ESPECIALIZACAO,
  optativasDasVagas,
  trilhaEspecializacao,
} from "@/lib/trilhas-especializacao";
import {
  periodoDisciplina,
  type AjusteDificuldade,
  type Disciplina,
  type Sugestao,
  type TurnoCurso,
  aprovadaOuCursando,
  curtoDaEngenharia,
  ehOpcaoDeOptativa,
  somarHoras,
} from "@/lib/grade";
import {
  BASE_ACONSELHADA,
  CATEGORIA_TRILHA_COR,
  CATEGORIA_TRILHA_ROTULO,
  categoriaTrilha,
  contarLiberadas,
  faixaColuna,
  faltaBaseAconselhada,
  listarLigacoesTrilha,
  type LigacaoBase,
} from "@/lib/trilha-formativa";

/** "indeterminada": o histórico não permite concluir a situação (ex.: aprovação sem equivalência registrada). */
export type StatusDisciplina = "pendente" | "aprovada" | "cursando" | "reprovada" | "indeterminada";

interface Props {
  /** Currículo do percurso (obrigatórias viram cartões; optativas vão para o painel de opções). */
  disciplinas: Disciplina[];
  /** Turno de matrícula no BICT, que define a coluna de cada disciplina. */
  turnoCurso: TurnoCurso;
  /** Período atual do aluno (informado ou estimado). */
  periodoAtual: number;
  /** Nome do curso mostrado no título da trilha. */
  nomeEngenharia?: string | undefined;
  /** O período não foi informado: `periodoAtual` é a estimativa pelo histórico. */
  periodoEstimado?: boolean;
  /** Período para o qual a sugestão é feita (o seguinte ao atual); `null` se não informado. */
  periodoAlvo?: number | null;
  status: Record<string, StatusDisciplina>;
  /** Tentativas lidas do histórico, por disciplina. */
  tentativas?: Record<string, TentativaResumo[]>;
  /** Observações da leitura do histórico, por disciplina. */
  observacoes?: Record<string, string>;
  /** Ramo de aprofundamento escolhido para as Optativas I, II e III (`null` = nenhum). */
  especializacao?: string | null;
  onEscolherEspecializacao?: (id: string | null) => void;
  ajustesDificuldade: Record<string, AjusteDificuldade>;
  onAjustarDificuldade: (codigo: string, ajuste: AjusteDificuldade | null) => void;
  sugestoes: Sugestao[];
  onAlterarStatus: (codigo: string, novo: StatusDisciplina) => void;
  onMarcarAnteriores: () => void;
  onLimparTudo: () => void;
  /** Conteúdo exibido logo após a sugestão de disciplinas (ex.: lista completa do currículo). */
  depoisDaSugestao?: ReactNode;
  /** Controles extras em cada disciplina sugerida (ex.: oferta de turma no turno). */
  acoesSugestao?: (s: Sugestao) => ReactNode;
  /** Conteúdo no fim do quadro de sugestão. */
  rodapeSugestao?: ReactNode;
}

/** Uma seta já desenhada: caminho SVG e as disciplinas ligadas. */
interface LinhaSvg {
  id: string;
  d: string;
  de: string;
  para: string;
  tipo: LigacaoBase["tipo"];
}

/**
 * Situação como é mostrada: reprovada aparece como "a cursar" (sem destaque). Por dentro ela
 * continua reprovada, para a sugestão dar prioridade a refazer a disciplina.
 */
function visivel(st: StatusDisciplina | undefined): StatusDisciplina {
  return !st || st === "reprovada" ? "pendente" : st;
}

/** Botões de situação do painel de detalhes. */
const STATUS_BOTOES: { id: StatusDisciplina; nome: string }[] = [
  { id: "pendente", nome: "A cursar" },
  { id: "aprovada", nome: "Aprovada" },
  { id: "cursando", nome: "Cursando" },
  { id: "indeterminada", nome: "A confirmar" },
];

/** Largura mínima legível de cada período; abaixo disso o fluxograma inteiro é reduzido para caber. */
const LARGURA_MIN_COLUNA = 112;
// Espaço, em pixels, entre as colunas.
const ESPACO_COLUNAS = 10;

/** Diz se o aluno pediu ao sistema operacional menos animações (as setas param de se mover). */
function usePrefereMenosMovimento(): boolean {
  const [reduz, setReduz] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduz(mq.matches);
    const ouvir = () => setReduz(mq.matches);
    mq.addEventListener("change", ouvir);
    return () => mq.removeEventListener("change", ouvir);
  }, []);
  return reduz;
}

/** Tipo dos ícones do lucide-react. */
type Icone = typeof Check;

/** Ícone ao lado do rótulo de cada situação: o estado não depende só da cor (WCAG 1.4.1). */
const ICONE_ROTULO: Record<string, Icone | undefined> = {
  Aprovada: Check,
  Cursando: Clock,
  Sugerida: Star,
  "A confirmar": CircleHelp,
};

/** Legenda na ordem do percurso do aluno. */
const LEGENDA_STATUS: { rotulo: string; amostra: string; Icone?: Icone }[] = [
  { rotulo: "Aprovada", amostra: "bg-trilha-cursada text-trilha-cursada-foreground", Icone: Check },
  {
    rotulo: "Cursando",
    amostra: "border border-trilha-cursando bg-trilha-cursando/20 text-foreground",
    Icone: Clock,
  },
  {
    rotulo: "Sugerida",
    amostra: "border-2 border-trilha-sugerida bg-trilha-sugerida/15 text-trilha-sugerida",
    Icone: Star,
  },
  { rotulo: "A cursar", amostra: "border bg-card" },
  {
    rotulo: "A confirmar",
    amostra: "border border-dashed border-accent-foreground/60 bg-accent/30 text-accent-foreground",
    Icone: CircleHelp,
  },
];

/** Ordem das áreas da Tab. 08 do PPC de Transportes. */
const ORDEM_AREAS = ["Transportes", "Governança e Gestão", "Ciências Humanas"];

/** Componente do fluxograma completo. */
export function TrilhaFormativa({
  disciplinas,
  turnoCurso,
  periodoAtual,
  nomeEngenharia = "Engenharia da Computação",
  periodoEstimado = false,
  periodoAlvo = null,
  status,
  tentativas = {},
  observacoes = {},
  especializacao = null,
  onEscolherEspecializacao,
  ajustesDificuldade,
  onAjustarDificuldade,
  sugestoes,
  onAlterarStatus,
  onMarcarAnteriores,
  onLimparTudo,
  depoisDaSugestao,
  acoesSugestao,
  rodapeSugestao,
}: Props) {
  // Disciplina sob o mouse, clicada e destacada pela animação; controles da animação e das setas.
  const [hover, setHover] = useState<string | null>(null);
  const [selecionado, setSelecionado] = useState<string | null>(null);
  const [animado, setAnimado] = useState<string | null>(null);
  const menosMovimento = usePrefereMenosMovimento();
  const [animando, setAnimando] = useState(false);
  const [mostrarTodas, setMostrarTodas] = useState(true);
  const [linhas, setLinhas] = useState<LinhaSvg[]>([]);
  const [dim, setDim] = useState({ w: 0, h: 0 });

  // Referências ao conteúdo, à moldura e a cada cartão, para medir posições e desenhar as setas.
  const containerRef = useRef<HTMLDivElement>(null);
  const molduraRef = useRef<HTMLDivElement>(null);
  const [escala, setEscala] = useState(1);
  const [alturaConteudo, setAlturaConteudo] = useState(0);
  const cardRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  // Obrigatórias viram cartões; optativas aparecem no painel de opções.
  const obrigatorias = useMemo(() => disciplinas.filter((d) => !d.optativa), [disciplinas]);
  const optativas = useMemo(() => disciplinas.filter(ehOpcaoDeOptativa), [disciplinas]);
  // Disciplina em foco: a da animação ou, sem ela, a clicada ou sob o mouse.
  const ativo = animando ? animado : (selecionado ?? hover);
  const porCodigo = useMemo(() => new Map(disciplinas.map((d) => [d.codigo, d])), [disciplinas]);
  // Quantas vagas Optativa I, II e III já estão preenchidas.
  const vagasOptativas = useMemo(() => {
    const vagas = disciplinas.filter((d) => d.vagaOptativa);
    const preenchidas = vagas.filter((d) => aprovadaOuCursando(status[d.codigo])).length;
    return { total: vagas.length, preenchidas };
  }, [disciplinas, status]);
  // Inclui a vaga genérica (ex.: Optativa I) quando a sugestão é a optativa do ramo escolhido.
  const sugeridasSet = useMemo(
    () =>
      new Set(
        sugestoes.flatMap((s) => (s.vaga ? [s.disciplina.codigo, s.vaga] : [s.disciplina.codigo])),
      ),
    [sugestoes],
  );
  const curto = curtoDaEngenharia(nomeEngenharia);
  const ehComputacao = curto === "Computação";
  const generalista = curto === "BICT generalista";
  // Sem 2º ciclo na trilha: formação generalista ou engenharia sem PPC cadastrado.
  const soBict = !disciplinas.some((d) => d.grupo === "especifico" && !d.optativa);
  // Ramos de aprofundamento existem só na Computação.
  const ramo = ehComputacao ? trilhaEspecializacao(especializacao) : null;
  // Nome de uma disciplina pelo código (ou o próprio código, se não estiver no currículo).
  const nomeDe = (c: string) => porCodigo.get(c)?.nome ?? c;
  // Com um ramo escolhido, os cards Optativa I, II e III mostram a optativa do ramo.
  const vagaParaOptativa = useMemo(
    () =>
      optativasDasVagas(
        ramo,
        disciplinas.filter((d) => d.vagaOptativa).map((d) => d.codigo),
        status,
      ),
    [ramo, disciplinas, status],
  );
  const exibida = (d: Disciplina) => {
    const co = vagaParaOptativa.get(d.codigo);
    return co ? { codigo: co, nome: nomeDe(co), vaga: d.nome } : { codigo: d.codigo, nome: d.nome };
  };
  // Opções de optativa: as do ramo primeiro; sem ramo, pela ordem das áreas do PPC.
  const optativasOrdenadas = useMemo(
    () =>
      ramo
        ? [
            ...ramo.optativas.flatMap((c) => optativas.filter((d) => d.codigo === c)),
            ...optativas.filter((d) => !ramo.optativas.includes(d.codigo)),
          ]
        : [...optativas].sort(
            (a, b) =>
              ORDEM_AREAS.indexOf(a.areaOptativa ?? "") - ORDEM_AREAS.indexOf(b.areaOptativa ?? ""),
          ),
    [optativas, ramo],
  );
  // Aprovadas ou em curso, para saber se falta alguma base.
  const concluidasOuCursando = useMemo(() => {
    const set = new Set<string>();
    for (const [cod, st] of Object.entries(status)) {
      if (aprovadaOuCursando(st)) set.add(cod);
    }
    return set;
  }, [status]);

  // A legenda mostra só as categorias que aparecem na trilha.
  const categoriasPresentes = useMemo(
    () => new Set(obrigatorias.map(categoriaTrilha)),
    [obrigatorias],
  );
  // Colunas do fluxograma: uma por período, com a faixa (núcleo) e as horas de aula.
  const colunas = useMemo(() => {
    const mapa = new Map<number, Disciplina[]>();
    for (const d of obrigatorias) {
      const p = periodoDisciplina(d, turnoCurso);
      const lista = mapa.get(p) ?? [];
      lista.push(d);
      mapa.set(p, lista);
    }
    return [...mapa.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([p, ds]) => ({
        periodo: p,
        faixa: ((f) =>
          // Fora da Computação, 5º e 6º períodos formam uma só faixa: BICT + Núcleo Tecnológico.
          f === "tecnologico" && curtoDaEngenharia(nomeEngenharia) !== "Computação" ? "misto" : f)(
          faixaColuna(ds),
        ),
        // Só disciplinas com aula; TCC, estágio e atividades complementares não ocupam horário.
        horas: somarHoras(ds.filter((d) => d.creditos > 0)),
        disciplinas: ds,
      }));
  }, [obrigatorias, turnoCurso, nomeEngenharia]);

  // Setas de base entre as disciplinas do fluxograma.
  const ligacoes = useMemo(
    () => listarLigacoesTrilha(obrigatorias, turnoCurso),
    [obrigatorias, turnoCurso],
  );

  // Alvos elegíveis para a animação automática (disciplinas do 2º período em diante com pré-requisitos aconselhados)
  const alvosAnimacao = useMemo(() => {
    const comBase = obrigatorias.filter(
      (d) => periodoDisciplina(d, turnoCurso) >= 2 && (BASE_ACONSELHADA[d.codigo]?.length ?? 0) > 0,
    );
    const priorizados = comBase.filter(
      (d) => sugeridasSet.has(d.codigo) || periodoDisciplina(d, turnoCurso) >= periodoAtual,
    );
    return (priorizados.length > 0 ? priorizados : comBase).map((d) => d.codigo);
  }, [obrigatorias, turnoCurso, sugeridasSet, periodoAtual]);

  // Animação: a cada 2,2 s, passa o foco para a próxima disciplina com bases.
  useEffect(() => {
    if (!animando || alvosAnimacao.length === 0) return;
    let idx = 0;
    const focar = (cod: string | null) => {
      setAnimado(cod);
    };
    focar(alvosAnimacao[0] ?? null);
    const id = window.setInterval(() => {
      idx = (idx + 1) % alvosAnimacao.length;
      focar(alvosAnimacao[idx] ?? null);
    }, 2200);
    return () => window.clearInterval(id);
  }, [animando, alvosAnimacao]);

  // Mede a posição de cada cartão e desenha as setas como curvas SVG; refaz ao redimensionar.
  useLayoutEffect(() => {
    const medir = () => {
      const root = containerRef.current;
      if (!root) return;
      const rr = root.getBoundingClientRect();
      const novas: LinhaSvg[] = [];
      for (const l of ligacoes) {
        const elDe = cardRefs.current.get(l.de);
        const elPara = cardRefs.current.get(l.para);
        if (!elDe || !elPara) continue;
        const r1 = elDe.getBoundingClientRect();
        const r2 = elPara.getBoundingClientRect();
        // Posições medidas na tela são divididas pela escala: o SVG fica dentro do conteúdo reduzido.
        const daEsquerda = r1.left <= r2.left;
        const x1 = ((daEsquerda ? r1.right : r1.left) - rr.left) / escala;
        const y1 = (r1.top + r1.height / 2 - rr.top) / escala;
        const x2 = ((daEsquerda ? r2.left : r2.right) - rr.left) / escala;
        const y2 = (r2.top + r2.height / 2 - rr.top) / escala;
        const dx = Math.max(14, Math.abs(x2 - x1) * 0.45) * (daEsquerda ? 1 : -1);
        const d = `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
        novas.push({
          id: `${l.de}-${l.para}`,
          d,
          de: l.de,
          para: l.para,
          tipo: l.tipo,
        });
      }
      setDim({ w: root.offsetWidth, h: root.offsetHeight });
      setLinhas(novas);
    };
    medir();
    const ro = new ResizeObserver(medir);
    if (containerRef.current) ro.observe(containerRef.current);
    window.addEventListener("resize", medir);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", medir);
    };
  }, [ligacoes, colunas, escala]);

  // Todos os períodos lado a lado. Se a tela for estreita, o conjunto é reduzido (sem rolagem lateral).
  const larguraNatural =
    colunas.length * LARGURA_MIN_COLUNA + Math.max(0, colunas.length - 1) * ESPACO_COLUNAS;
  useLayoutEffect(() => {
    const ajustar = () => {
      const largura = molduraRef.current?.clientWidth ?? 0;
      if (!largura) return;
      setEscala(Math.min(1, largura / larguraNatural));
      setAlturaConteudo(containerRef.current?.offsetHeight ?? 0);
    };
    ajustar();
    const ro = new ResizeObserver(ajustar);
    if (molduraRef.current) ro.observe(molduraRef.current);
    if (containerRef.current) ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, [larguraNatural]);

  // Bases e disciplinas liberadas pela disciplina em foco (para destacar no fluxograma).
  const basesDoAtivo = useMemo(
    () => new Set(ligacoes.filter((l) => l.para === ativo).map((l) => l.de)),
    [ligacoes, ativo],
  );
  const liberadasDoAtivo = useMemo(
    () => new Set(ligacoes.filter((l) => l.de === ativo).map((l) => l.para)),
    [ligacoes, ativo],
  );
  const discAtiva = ativo ? porCodigo.get(ativo) : null;
  // Faixas (núcleos) contínuas, para o rótulo ocupar todas as colunas do núcleo.
  const faixas = useMemo(() => {
    const out: { faixa: (typeof colunas)[number]["faixa"]; inicio: number; colunas: number }[] = [];
    colunas.forEach((c, i) => {
      const ultima = out.at(-1);
      if (ultima && ultima.faixa === c.faixa) ultima.colunas++;
      else out.push({ faixa: c.faixa, inicio: i, colunas: 1 });
    });
    return out;
  }, [colunas]);
  // Texto de cada faixa de núcleo no topo das colunas.
  const faixaLabel = {
    comum: "Núcleo comum (BICT)",
    tecnologico: `Núcleo Tecnológico (subnúcleo ${curtoDaEngenharia(nomeEngenharia)})`,
    misto:
      curtoDaEngenharia(nomeEngenharia) === "Computação"
        ? "BICT + Núcleo Tecnológico"
        : `BICT + Núcleo Tecnológico (subnúcleo ${curtoDaEngenharia(nomeEngenharia)})`,
    especifico: "Núcleo específico (2º ciclo)",
  };

  return (
    <div className="mb-6 min-w-0 rounded-xl border bg-background p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-primary">
            Trilha visual · {generalista ? "BICT, formação generalista" : nomeEngenharia} (UFMA)
          </p>
          <h3 className="mt-1 font-display text-lg font-semibold">
            Fluxo de disciplinas cursadas, a cursar e recomendações
          </h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Toque numa disciplina para ver a base aconselhada e marcar a situação. Use a animação
            para percorrer as bases do 2º período em diante.
          </p>
          {soBict && (
            <p className="mt-1.5 max-w-2xl rounded-md bg-muted px-2.5 py-1.5 text-xs">
              {generalista
                ? "Formação generalista: a trilha traz o núcleo comum e as quatro formativas que o PPC do BICT indica como obrigatórias para as engenharias de dois ciclos (Ciência e Tecnologia dos Materiais, Mecânica dos Fluidos, Mecânica dos Sólidos e Eletricidade Aplicada). As formativas à escolha, a opção limitada e a livre escolha ficam no painel do passo 3 e na lista abaixo."
                : `Sem PPC do 2º ciclo de ${curto}: a trilha cobre só o BICT, com o núcleo comum e as quatro formativas que o PPC do BICT indica como obrigatórias para as engenharias de dois ciclos (Ciência e Tecnologia dos Materiais, Mecânica dos Fluidos, Mecânica dos Sólidos e Eletricidade Aplicada).`}
            </p>
          )}
        </div>
        {/* Botões: animação das bases, marcar períodos anteriores e limpar tudo. */}
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant={animando ? "default" : "outline"}
            onClick={() => setAnimando((a) => !a)}
            className="gap-1.5"
          >
            {animando ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
            {animando ? "Parar animação" : "Animar bases aconselhadas (2º+)"}
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={onMarcarAnteriores}>
            Marcar períodos anteriores
          </Button>
          <Button type="button" size="sm" variant="ghost" onClick={onLimparTudo}>
            Limpar tudo
          </Button>
        </div>
      </div>

      {/* Legenda: situações, tipos de seta e categorias da trilha formativa. */}
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 border-y py-2.5 text-xs text-muted-foreground">
        {LEGENDA_STATUS.map((l) => (
          <span key={l.rotulo} className="inline-flex items-center gap-1.5">
            <span className={`grid size-3.5 place-items-center rounded-sm ${l.amostra}`}>
              {l.Icone && <l.Icone className="size-2.5" aria-hidden="true" />}
            </span>
            {l.rotulo}
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-4 bg-trilha-base" /> Base (PPC ou trilha formativa)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-4 border-t-2 border-dashed border-primary" /> Sugestão
          complementar
        </span>
        <span className="flex w-full flex-wrap items-center gap-x-3 gap-y-1.5">
          <span className="font-medium text-foreground">Trilha formativa:</span>
          {(
            [
              "obrigatoria-bict",
              "obrigatoria-engenharias",
              "engenharia-no-bict",
              "segundo-ciclo",
              "atividade",
            ] as const
          )
            .filter((c) => categoriasPresentes.has(c))
            .map((c) => (
              <span key={c} className="inline-flex items-center gap-1.5">
                <span
                  className="h-1.5 w-4 rounded-full"
                  style={{ background: CATEGORIA_TRILHA_COR[c] }}
                />
                {CATEGORIA_TRILHA_ROTULO[c]}
              </span>
            ))}
        </span>
        <label className="ml-auto inline-flex cursor-pointer items-center gap-1.5 font-medium text-foreground">
          <input
            type="checkbox"
            checked={mostrarTodas}
            onChange={(e) => setMostrarTodas(e.target.checked)}
            className="accent-primary"
          />
          Mostrar todas as ligações
        </label>
      </div>

      {/* Painel de detalhes da disciplina em foco: bases, situação, histórico e dificuldade. */}
      {discAtiva ? (
        <div
          className="mt-3 rounded-lg border border-primary/25 bg-primary/5 px-3 py-2.5 text-xs animate-rise"
          aria-live="polite"
        >
          <div className="flex flex-wrap items-center gap-2">
            <Info className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
            <span className="font-semibold text-foreground">
              {exibida(discAtiva).nome}
              {exibida(discAtiva).vaga ? ` · ${exibida(discAtiva).vaga} do ramo` : ""} (
              {periodoDisciplina(discAtiva, turnoCurso)}º período ·{" "}
              {CATEGORIA_TRILHA_ROTULO[categoriaTrilha(discAtiva)].toLowerCase()}):
            </span>
            {basesDoAtivo.size > 0 ? (
              <span>
                Base aconselhada:{" "}
                <strong>
                  {[...basesDoAtivo].map((c) => porCodigo.get(c)?.nome ?? c).join(", ")}
                </strong>
              </span>
            ) : (
              <span>Sem base aconselhada cadastrada</span>
            )}
            {liberadasDoAtivo.size > 0 && (
              <span className="text-muted-foreground">
                · Base de {liberadasDoAtivo.size}{" "}
                {liberadasDoAtivo.size === 1 ? "disciplina" : "disciplinas"} adiante
              </span>
            )}
            {selecionado === discAtiva.codigo && !animando && (
              <button
                type="button"
                onClick={() => setSelecionado(null)}
                className="ml-auto rounded p-1 hover:bg-background/60"
                aria-label="Fechar detalhes"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>
          {observacoes[discAtiva.codigo] && (
            <p
              className={`mt-2 flex gap-1.5 ${status[discAtiva.codigo] === "indeterminada" ? "rounded-md border border-dashed border-accent-foreground/60 bg-accent/25 px-2 py-1.5 text-foreground" : "text-muted-foreground"}`}
            >
              {status[discAtiva.codigo] === "indeterminada" && (
                <CircleHelp className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
              )}
              <span>
                <span className="font-medium text-foreground">
                  {status[discAtiva.codigo] === "indeterminada"
                    ? "A confirmar: "
                    : "Observação do histórico: "}
                </span>
                {observacoes[discAtiva.codigo]}
              </span>
            </p>
          )}
          {(tentativas[discAtiva.codigo]?.length ?? 0) > 0 && (
            <p className="mt-2 text-muted-foreground">
              <span className="font-medium text-foreground">
                {tentativas[discAtiva.codigo]!.length}{" "}
                {tentativas[discAtiva.codigo]!.length === 1 ? "registro" : "registros"} no
                histórico:
              </span>{" "}
              {descreverTentativas(tentativas[discAtiva.codigo]!)}
            </p>
          )}
          {selecionado === discAtiva.codigo && !animando && (
            <div
              className="mt-2.5 flex flex-wrap items-center gap-1.5"
              role="group"
              aria-label={`Situação de ${discAtiva.nome}`}
            >
              <span className="mr-1 text-muted-foreground">Situação:</span>
              {STATUS_BOTOES.map((b) => {
                const atual = visivel(status[discAtiva.codigo]) === b.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    aria-pressed={atual}
                    // Já selecionada (inclui reprovada mostrada como "a cursar"): não muda nada.
                    onClick={() => !atual && onAlterarStatus(discAtiva.codigo, b.id)}
                    className={`rounded-md border px-2.5 py-1.5 font-medium transition ${atual ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-primary/50"}`}
                  >
                    {b.nome}
                  </button>
                );
              })}
              <SeletorDificuldade
                className="mt-1 w-auto sm:ml-auto"
                disciplina={discAtiva}
                ajustes={ajustesDificuldade}
                onChange={onAjustarDificuldade}
              />
            </div>
          )}
        </div>
      ) : (
        <p className="mt-3 text-xs text-muted-foreground">
          Toque ou clique numa disciplina para ver a base aconselhada e marcar a situação.
        </p>
      )}

      {/* Aviso de que o fluxograma foi reduzido para caber na tela. */}
      {escala < 0.999 && (
        <p className="mt-3 text-xs text-muted-foreground">
          Fluxograma reduzido para caber inteiro na tela ({Math.round(escala * 100)}%). Toque numa
          disciplina para ver os detalhes.
        </p>
      )}
      <div
        ref={molduraRef}
        className="mt-3 w-full overflow-hidden"
        style={escala < 0.999 ? { height: alturaConteudo * escala } : undefined}
      >
        <div
          ref={containerRef}
          lang="pt-BR"
          className="relative grid origin-top-left"
          style={{
            gap: ESPACO_COLUNAS,
            gridTemplateColumns: `repeat(${colunas.length}, minmax(0, 1fr))`,
            width: escala < 0.999 ? larguraNatural : "100%",
            transform: escala < 0.999 ? `scale(${escala})` : undefined,
          }}
          aria-label="Fluxograma de disciplinas por período"
        >
          {/* Camada SVG com as setas, desenhada por baixo dos cartões. */}
          {dim.w > 0 && (
            <svg
              width={dim.w}
              height={dim.h}
              className="pointer-events-none absolute inset-0 z-10 overflow-visible"
              aria-hidden="true"
            >
              {linhas.map((l) => {
                const ehEntrada = ativo === l.para;
                const ehSaida = ativo === l.de;
                const emFoco = ehEntrada || ehSaida;
                if (!emFoco && !mostrarTodas) return null;
                const cor = ehEntrada
                  ? "var(--trilha-base)"
                  : ehSaida
                    ? "var(--trilha-cursada)"
                    : "var(--border)";
                return (
                  <g key={l.id}>
                    <path
                      d={l.d}
                      fill="none"
                      stroke={cor}
                      strokeWidth={emFoco ? 2.4 : 1.15}
                      strokeOpacity={emFoco ? 0.95 : ativo ? 0.14 : 0.45}
                      // O tipo de linha não muda com o foco: contínua para base do PPC ou da
                      // trilha formativa, tracejada para sugestão complementar (como na legenda).
                      strokeDasharray={l.tipo === "complementar" ? "5 4" : undefined}
                      className={emFoco ? "animate-trilha-flow" : undefined}
                    />
                    {ehEntrada && !menosMovimento && (
                      <circle r="3.5" fill="var(--trilha-base)">
                        <animateMotion dur="1.35s" repeatCount="indefinite" path={l.d} />
                      </circle>
                    )}
                  </g>
                );
              })}
            </svg>
          )}

          {/* Rótulos das faixas de núcleo, acima das colunas. */}
          {faixas.map((f) => (
            <div
              key={`${f.faixa}-${f.inicio}`}
              className="z-20 min-w-0"
              style={{ gridColumn: `${f.inicio + 1} / span ${f.colunas}`, gridRow: 1 }}
            >
              <span
                className="flex h-full items-end text-balance leading-tight border-b border-primary/30 pb-0.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-primary"
                title={faixaLabel[f.faixa]}
              >
                {faixaLabel[f.faixa]}
              </span>
            </div>
          ))}

          {/* Uma coluna por período, com o cabeçalho (período e horas) e os cartões. */}
          {colunas.map((col, idx) => {
            return (
              <div
                key={col.periodo}
                className="relative z-20 flex min-w-0 flex-col"
                style={{ gridColumn: idx + 1, gridRow: 2 }}
              >
                <div
                  className={`mb-1.5 flex items-center justify-between gap-1 whitespace-nowrap rounded-md px-1.5 py-1 text-[11px] font-semibold xl:px-2 xl:text-xs ${col.periodo === periodoAtual ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"}`}
                >
                  <span>{col.periodo}º período</span>
                  <span
                    className="font-mono opacity-80"
                    title="Carga das disciplinas com aula (sem TCC, estágio e atividades complementares)"
                  >
                    {col.horas > 0 ? `${col.horas} h` : "atividades"}
                  </span>
                </div>
                <div className="space-y-2">
                  {col.disciplinas.map((d) => {
                    const st = visivel(status[d.codigo]);
                    const sugerida =
                      (st === "pendente" || st === "indeterminada") && sugeridasSet.has(d.codigo);
                    const semBase =
                      st === "pendente" &&
                      !sugerida &&
                      faltaBaseAconselhada(d.codigo, concluidasOuCursando);
                    const ehAtivo = ativo === d.codigo;
                    const ehBase = basesDoAtivo.has(d.codigo);
                    const ehLiberada = liberadasDoAtivo.has(d.codigo);
                    const esmaecido = ativo !== null && !ehAtivo && !ehBase && !ehLiberada;

                    const estiloBase =
                      st === "aprovada"
                        ? "border-trilha-cursada bg-trilha-cursada text-trilha-cursada-foreground"
                        : st === "cursando"
                          ? "border-trilha-cursando bg-card text-foreground shadow-[inset_0_0_0_999px_color-mix(in_oklab,var(--trilha-cursando)_14%,transparent)]"
                          : st === "indeterminada"
                            ? "border-dashed border-accent-foreground/60 bg-accent/25 text-foreground"
                            : sugerida
                              ? "border-trilha-sugerida bg-card text-foreground shadow-[inset_0_0_0_1px_var(--trilha-sugerida),inset_0_0_0_999px_color-mix(in_oklab,var(--trilha-sugerida)_9%,transparent)]"
                              : "border-border bg-card text-foreground hover:border-primary/50";

                    const rotulo =
                      st === "aprovada"
                        ? "Aprovada"
                        : st === "cursando"
                          ? "Cursando"
                          : st === "indeterminada"
                            ? "A confirmar"
                            : sugerida
                              ? "Sugerida"
                              : semBase
                                ? "Falta base"
                                : "A cursar";

                    const IconeRotulo = ICONE_ROTULO[rotulo];

                    return (
                      <button
                        key={d.codigo}
                        ref={(el) => {
                          if (el) cardRefs.current.set(d.codigo, el);
                          else cardRefs.current.delete(d.codigo);
                        }}
                        type="button"
                        aria-pressed={selecionado === d.codigo}
                        aria-label={`${exibida(d).nome}, ${periodoDisciplina(d, turnoCurso)}º período, ${CATEGORIA_TRILHA_ROTULO[categoriaTrilha(d)]}, ${rotulo}`}
                        onMouseEnter={() => setHover(d.codigo)}
                        onMouseLeave={() => setHover(null)}
                        onClick={() => {
                          setAnimando(false);
                          setSelecionado((s) => (s === d.codigo ? null : d.codigo));
                        }}
                        className={`relative w-full min-w-0 overflow-hidden rounded-lg border p-2 pt-3 text-left transition ${estiloBase} ${ehBase ? "ring-2 ring-trilha-base animate-trilha-pulse" : ehAtivo ? "ring-2 ring-primary" : ehLiberada ? "ring-1 ring-trilha-cursada" : ""} ${esmaecido ? "opacity-40" : "opacity-100"}`}
                      >
                        <span
                          className="absolute inset-x-0 top-0 h-1"
                          style={{ background: CATEGORIA_TRILHA_COR[categoriaTrilha(d)] }}
                          aria-hidden="true"
                        />
                        <div className="flex items-center justify-between gap-1 font-mono text-[11px] leading-none opacity-75">
                          <span className="truncate" title={exibida(d).vaga}>
                            {exibida(d).codigo}
                          </span>
                          <span className="shrink-0">{d.cargaHoraria}h</span>
                        </div>
                        <p className="mt-1 hyphens-auto break-words text-xs font-semibold leading-snug">
                          {exibida(d).nome}
                        </p>
                        <div className="mt-1.5 flex items-center justify-between gap-1 text-[11px] leading-none opacity-90">
                          <span
                            className={`inline-flex min-w-0 items-center gap-1 ${sugerida ? "font-semibold text-trilha-sugerida" : ""}`}
                          >
                            {IconeRotulo && (
                              <IconeRotulo className="size-3 shrink-0" aria-hidden="true" />
                            )}
                            <span className="truncate">{rotulo}</span>
                          </span>
                          {ehBase && (
                            <span className="font-mono font-semibold text-trilha-base">Base</span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Sugestão de disciplinas para o próximo semestre. */}
      {(sugestoes.length > 0 || rodapeSugestao) && (
        <div className="mt-4 rounded-lg border bg-card p-3.5">
          <p className="font-mono text-xs uppercase tracking-[0.15em] text-trilha-sugerida">
            Sugestão para {periodoAlvo ? `o ${periodoAlvo}º período` : "o próximo semestre"} ·{" "}
            {sugestoes.reduce((a, s) => a + (s.disciplina.cargaHoraria ?? 0), 0)} h
          </p>
          <ol className="mt-2.5 grid gap-2 sm:grid-cols-2">
            {sugestoes.map((s, i) => {
              const libera = contarLiberadas(s.disciplina.codigo, ligacoes);
              return (
                <li
                  key={s.disciplina.codigo}
                  className="flex items-start gap-2.5 rounded-md border bg-background p-2.5 text-xs"
                >
                  <span className="grid size-5 shrink-0 place-items-center rounded-full bg-trilha-sugerida font-mono text-[11px] font-bold text-primary-foreground">
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-foreground">{s.disciplina.nome}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {s.disciplina.codigo} · {s.disciplina.cargaHoraria}h · {s.motivo}
                      {libera > 0 && !s.motivo.includes("base de")
                        ? ` · Base de ${libera} adiante`
                        : ""}
                    </p>
                    {acoesSugestao && <div className="mt-1.5">{acoesSugestao(s)}</div>}
                  </div>
                </li>
              );
            })}
          </ol>
          {rodapeSugestao}
        </div>
      )}

      {/* Conteúdo extra da página (lista completa de disciplinas). */}
      {depoisDaSugestao}

      {/* Opções para as vagas Optativa I, II e III, com o seletor de ramo (Computação). */}
      {optativas.length > 0 && (
        <div className="mt-4 border-t pt-4">
          <p className="text-sm font-semibold">
            Opções para Optativa I, II e III
            <span className="font-normal text-muted-foreground">
              {" "}
              · {vagasOptativas.preenchidas} de {vagasOptativas.total} vagas preenchidas
            </span>
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {curto === "Transportes"
              ? "Optativas sugeridas pelo PPC de Transportes (Tab. 08), por área de concentração. O PPC não informa carga horária: cada uma conta 60 h, a carga de uma vaga. A oferta depende de professores, e o PPC aceita optativas de outros cursos."
              : curto === "Aeroespacial"
                ? "Optativas sugeridas pelo PPC da Aeroespacial (Tab. 06), com a carga indicada no PPC. A coordenação indica as ofertadas a cada semestre, e o PPC aceita optativas de outras engenharias ou da pós-graduação, com aprovação do colegiado."
                : "Optativas do PPC de Computação."}{" "}
            Cada optativa aprovada ou em curso preenche uma das vagas genéricas Optativa I, II e
            III.{" "}
            {!ehComputacao
              ? ""
              : ramo
                ? "As 3 optativas do ramo escolhido no passo 2.1 aparecem primeiro e são sugeridas no lugar das vagas genéricas."
                : "Escolha um ramo de aprofundamento no passo 2.1 para receber sugestões específicas."}
          </p>
          {onEscolherEspecializacao && (
            <div className="mt-3">
              <p className="text-xs font-medium">Ramo de aprofundamento (opcional)</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {[{ id: null, nome: "Nenhum" }, ...TRILHAS_ESPECIALIZACAO].map((t) => {
                  const ativo = (t.id ?? null) === (ramo?.id ?? null);
                  return (
                    <button
                      key={t.id ?? "nenhum"}
                      type="button"
                      aria-pressed={ativo}
                      onClick={() => onEscolherEspecializacao(t.id)}
                      className={`rounded-full border px-3 py-1 text-xs font-medium transition ${ativo ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-primary/50"}`}
                    >
                      {t.nome}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          {ramo && (
            <div className="mt-3 rounded-lg border border-primary/30 bg-primary/5 p-3 text-xs animate-rise">
              <p className="font-semibold text-foreground">
                {ramo.nome}
                <span className="font-normal text-muted-foreground">
                  {" "}
                  · Grupo da Pesquisa Salarial de Programadores 2026 (Código Fonte TV): {ramo.area}
                </span>
              </p>
              <p className="mt-1 text-muted-foreground">{ramo.justificativa}</p>
              <ol className="mt-2.5 grid gap-2 md:grid-cols-3">
                {ramo.optativas.map((c, i) => {
                  const b = BASES_OPTATIVAS[c];
                  return (
                    <li key={c} className="rounded-md border bg-card p-2">
                      <p className="font-mono text-[11px] text-muted-foreground">
                        Optativa {["I", "II", "III"][i]} · {c} · 60h
                      </p>
                      <p className="mt-0.5 font-medium text-foreground">{nomeDe(c)}</p>
                      {b && (
                        <p className="mt-1 text-[11px] text-muted-foreground">
                          <span className="font-medium text-foreground">Base no PPC:</span>{" "}
                          {b.ppc.length ? b.ppc.map(nomeDe).join(", ") : "não informada"}
                          <br />
                          <span className="font-medium text-foreground">Recomendadas:</span>{" "}
                          {b.recomendadas.map(nomeDe).join(", ")}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ol>
            </div>
          )}
          <div className="mt-3 grid gap-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {optativasOrdenadas.map((d) => {
              const st = visivel(status[d.codigo]);
              const posRamo = ramo?.optativas.indexOf(d.codigo) ?? -1;
              const sugeridaOpt = st === "pendente" && sugeridasSet.has(d.codigo);
              const semBase =
                st === "pendente" && faltaBaseAconselhada(d.codigo, concluidasOuCursando);
              const estilo =
                st === "aprovada"
                  ? "border-trilha-cursada bg-trilha-cursada/15"
                  : st === "cursando"
                    ? "border-trilha-cursando bg-trilha-cursando/15"
                    : sugeridaOpt
                      ? "border-trilha-sugerida bg-trilha-sugerida/10"
                      : posRamo >= 0
                        ? "border-primary/50 bg-card"
                        : "bg-card";
              return (
                <div key={d.codigo} className={`rounded-lg border p-2.5 ${estilo}`}>
                  <div className="flex justify-between font-mono text-[11px] opacity-80">
                    <span>{d.codigo}</span>
                    <span>{d.cargaHoraria}h</span>
                  </div>
                  <p className="mt-1 text-xs font-medium leading-snug">{d.nome}</p>
                  {d.areaOptativa && (
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      Área: {d.areaOptativa}
                    </p>
                  )}
                  {posRamo >= 0 && (
                    <p className="mt-1 text-[11px] font-medium text-primary">
                      Optativa {["I", "II", "III"][posRamo]} do ramo
                      {sugeridaOpt && (
                        <span className="ml-1 inline-flex items-center gap-0.5 text-trilha-sugerida">
                          <Star className="size-3" aria-hidden="true" /> Sugerida
                        </span>
                      )}
                    </p>
                  )}
                  {semBase && (
                    <p className="mt-1 text-[11px] text-muted-foreground">Falta base aconselhada</p>
                  )}
                  <SeletorStatus
                    className="mt-2 py-1.5"
                    valor={st}
                    onChange={(s) => onAlterarStatus(d.codigo, s)}
                    rotulo={`Situação de ${d.nome} (${d.codigo})`}
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
