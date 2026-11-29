import { useEffect, useMemo, useState, type ReactNode } from "react";
import { ChevronDown, CircleHelp } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  avaliarDificuldade,
  rotulosGrupo,
  ordenarPorPeriodo,
  periodoDisciplina,
  type AjusteDificuldade,
  type Disciplina,
  type TurnoCurso,
} from "@/lib/grade";
import { descreverTentativas, normalizar, type TentativaResumo } from "@/lib/historico";
import type { StatusDisciplina } from "@/components/TrilhaComputacao";
import { CATEGORIA_TRILHA_ROTULO, categoriaTrilha } from "@/lib/trilha-computacao";
import { SeletorDificuldade, SeletorStatus, SeloDificuldade } from "./basicos";

interface Props {
  disciplinas: Disciplina[];
  /** Nome do curso do 2º ciclo, para a sublista da engenharia. */
  nomeEngenharia?: string | undefined;
  turnoCurso: TurnoCurso;
  status: Record<string, StatusDisciplina>;
  tentativas?: Record<string, TentativaResumo[]>;
  /** Observações da leitura do histórico, por disciplina. */
  observacoes?: Record<string, string>;
  onAlterarStatus: (codigo: string, novo: StatusDisciplina) => void;
  ajustesDificuldade: Record<string, AjusteDificuldade>;
  onAjustarDificuldade: (codigo: string, ajuste: AjusteDificuldade | null) => void;
}

const COR_STATUS: Record<StatusDisciplina, string> = {
  aprovada: "border-success/40 bg-success/10",
  cursando: "border-trilha-cursando/50 bg-trilha-cursando/10",
  reprovada: "bg-card", // aparece como "a cursar"; a sugestão continua priorizando
  pendente: "bg-background",
  indeterminada: "border-dashed border-accent-foreground/50 bg-accent/20",
};

/** Núcleos que pertencem à própria engenharia; o restante é do BICT. */
const GRUPOS_ENGENHARIA = new Set<Disciplina["grupo"]>([
  "especifico",
  "optativa-computacao",
  "optativa-transportes",
  "optativa-aeroespacial",
]);

type Secao = "bict" | "engenharia";

function Seta({ aberto, className = "" }: { aberto: boolean; className?: string }) {
  return (
    <ChevronDown
      aria-hidden
      className={`size-4 shrink-0 transition-transform duration-200 ${aberto ? "rotate-180" : ""} ${className}`}
    />
  );
}

function Sublista({
  titulo,
  resumo,
  aberto,
  onAbrir,
  children,
}: {
  titulo: string;
  resumo: string;
  aberto: boolean;
  onAbrir: (v: boolean) => void;
  children: ReactNode;
}) {
  return (
    <Collapsible open={aberto} onOpenChange={onAbrir} className="rounded-lg border bg-card">
      <CollapsibleTrigger className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <span className="min-w-0">
          <span className="block text-sm font-semibold">{titulo}</span>
          <span className="block text-xs text-muted-foreground">{resumo}</span>
        </span>
        <Seta aberto={aberto} className="text-muted-foreground" />
      </CollapsibleTrigger>
      <CollapsibleContent className="border-t px-3 pb-3 pt-3">{children}</CollapsibleContent>
    </Collapsible>
  );
}

/**
 * Lista completa do currículo em listas suspensas: a lista principal se divide nas
 * sublistas do BICT e da Engenharia da Computação, cada uma recolhível.
 */
export function ListaDisciplinas({
  disciplinas,
  nomeEngenharia = "Engenharia da Computação",
  turnoCurso,
  status,
  tentativas = {},
  observacoes = {},
  onAlterarStatus,
  ajustesDificuldade,
  onAjustarDificuldade,
}: Props) {
  const [busca, setBusca] = useState("");
  const [nucleo, setNucleo] = useState("todos");
  const filtradas = useMemo(
    () =>
      disciplinas.filter(
        (d) =>
          (nucleo === "todos" || d.grupo === nucleo) &&
          normalizar(`${d.nome} ${d.codigo}`).includes(normalizar(busca)),
      ),
    [disciplinas, nucleo, busca],
  );
  const secoes = useMemo(() => {
    const agrupar = (ds: Disciplina[]) => {
      const grupos = new Map<number, Disciplina[]>();
      for (const d of ordenarPorPeriodo(ds, turnoCurso)) {
        const p = periodoDisciplina(d, turnoCurso);
        grupos.set(p, [...(grupos.get(p) ?? []), d]);
      }
      return [...grupos.entries()].sort((a, b) => a[0] - b[0]);
    };
    const bict = filtradas.filter((d) => !GRUPOS_ENGENHARIA.has(d.grupo));
    const eng = filtradas.filter((d) => GRUPOS_ENGENHARIA.has(d.grupo));
    return [
      {
        id: "bict" as Secao,
        titulo: "Disciplinas do BICT",
        lista: bict,
        porPeriodo: agrupar(bict),
      },
      {
        id: "engenharia" as Secao,
        titulo: `Disciplinas da ${nomeEngenharia}`,
        lista: eng,
        porPeriodo: agrupar(eng),
      },
    ];
  }, [filtradas, turnoCurso, nomeEngenharia]);
  const [listaAberta, setListaAberta] = useState(false);
  const [abertas, setAbertas] = useState<Record<Secao, boolean>>({ bict: true, engenharia: true });
  // Ao buscar, abre as listas para mostrar o que foi encontrado.
  useEffect(() => {
    if (busca.trim()) {
      setListaAberta(true);
      setAbertas({ bict: true, engenharia: true });
    }
  }, [busca]);
  const aprovadas = disciplinas.filter((d) => status[d.codigo] === "aprovada").length;

  return (
    <Collapsible open={listaAberta} onOpenChange={setListaAberta} className="rounded-xl border">
      <CollapsibleTrigger className="flex w-full items-center justify-between gap-3 rounded-xl px-4 py-3 text-left hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <span className="min-w-0">
          <span className="block text-sm font-semibold">Lista completa de disciplinas</span>
          <span className="block text-xs text-muted-foreground">
            {disciplinas.length} componentes · {aprovadas} aprovados ·{" "}
            {listaAberta ? "clique para minimizar" : "clique para expandir"}
          </span>
        </span>
        <Seta aberto={listaAberta} />
      </CollapsibleTrigger>
      <CollapsibleContent className="border-t px-4 pb-4 pt-3">
        <p className="text-xs text-muted-foreground">
          Inclui as eletivas e optativas do BICT. A situação marcada aqui é a mesma do fluxograma.
        </p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <input
            aria-label="Buscar disciplina"
            type="search"
            placeholder="Buscar disciplina"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            className="min-w-0 rounded-md border bg-background px-3 py-2 text-sm"
          />
          <select
            aria-label="Filtrar núcleo"
            value={nucleo}
            onChange={(e) => setNucleo(e.target.value)}
            className="min-w-0 rounded-md border bg-background px-3 py-2 text-sm"
          >
            <option value="todos">Todos os núcleos</option>
            {Object.entries(rotulosGrupo(nomeEngenharia))
              .filter(([id]) => disciplinas.some((d) => d.grupo === id))
              .map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
          </select>
        </div>
        <div className="mt-4 space-y-3">
          {secoes
            .filter((sec) => sec.lista.length > 0)
            .map((sec) => (
              <Sublista
                key={sec.id}
                titulo={sec.titulo}
                resumo={`${sec.lista.length} ${sec.lista.length === 1 ? "componente" : "componentes"} · ${
                  sec.lista.filter((d) => status[d.codigo] === "aprovada").length
                } aprovados`}
                aberto={abertas[sec.id]}
                onAbrir={(v) => setAbertas((a) => ({ ...a, [sec.id]: v }))}
              >
                <div className="space-y-4">
                  {sec.porPeriodo.map(([p, ds]) => (
                    <div key={p}>
                      <p className="mb-2 flex flex-wrap items-center gap-2 font-mono text-xs uppercase tracking-[0.15em] text-muted-foreground">
                        <span className="size-1.5 rounded-full bg-accent" />
                        {p}º período
                        <span className="font-sans normal-case tracking-normal">
                          · {ds.length} {ds.length === 1 ? "componente" : "componentes"}
                        </span>
                      </p>
                      <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                        {ds.map((d) => {
                          const st = status[d.codigo] ?? "pendente";
                          const tents = tentativas[d.codigo] ?? [];
                          return (
                            <div
                              key={d.codigo}
                              className={`min-w-0 rounded-lg border p-2.5 ${COR_STATUS[st]}`}
                              title={`${d.fonte ?? ""} · ID local ${d.codigo}`}
                            >
                              <div className="flex justify-between font-mono text-[11px] opacity-80">
                                <span>{d.codigo}</span>
                                <span>
                                  {d.cargaHoraria}h · {d.creditos} cr
                                </span>
                              </div>
                              <p className="mt-1 break-words text-xs font-medium leading-snug">
                                {d.nome}
                              </p>
                              <p className="mt-1 text-[11px] text-muted-foreground">
                                {CATEGORIA_TRILHA_ROTULO[categoriaTrilha(d)]}
                              </p>
                              {turnoCurso === "noturno" && d.notaTurno && (
                                <p className="mt-1 text-[11px] text-primary">{d.notaTurno}</p>
                              )}
                              {d.exigeNorma && (
                                <p className="mt-1 text-[11px] text-muted-foreground">
                                  Requisitos definidos pelo colegiado
                                </p>
                              )}
                              {st === "indeterminada" && (
                                <p className="mt-1 flex gap-1 text-[11px] text-foreground">
                                  <CircleHelp
                                    className="mt-px size-3 shrink-0"
                                    aria-hidden="true"
                                  />
                                  <span>
                                    <span className="font-medium">A confirmar</span>
                                    {observacoes[d.codigo] ? `: ${observacoes[d.codigo]}` : ""}
                                  </span>
                                </p>
                              )}
                              {tents.length > 0 && (
                                <p className="mt-1 text-[11px] text-muted-foreground">
                                  {tents.length > 1
                                    ? `${tents.length} tentativas: `
                                    : "Histórico: "}
                                  {descreverTentativas(tents)}
                                </p>
                              )}
                              <div className="mt-1.5 empty:hidden">
                                <SeloDificuldade
                                  dificuldade={avaliarDificuldade(d, {
                                    ajustes: ajustesDificuldade,
                                  })}
                                />
                              </div>
                              <SeletorStatus
                                className="mt-2 py-1.5"
                                valor={st}
                                onChange={(s) => onAlterarStatus(d.codigo, s)}
                                rotulo={`Situação de ${d.nome} (${d.codigo})`}
                              />
                              {st !== "aprovada" && (
                                <SeletorDificuldade
                                  className="mt-1.5 py-1.5"
                                  disciplina={d}
                                  ajustes={ajustesDificuldade}
                                  onChange={onAjustarDificuldade}
                                />
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </Sublista>
            ))}
          {filtradas.length === 0 && (
            <p className="py-4 text-sm text-muted-foreground">Nenhuma disciplina encontrada.</p>
          )}
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          Créditos conforme as tabelas das matrizes. Há divergências com algumas ementas. IDs são
          locais, não códigos SIGAA. Períodos são sugestões; a oferta de turmas precisa ser
          confirmada.
        </p>
      </CollapsibleContent>
    </Collapsible>
  );
}
