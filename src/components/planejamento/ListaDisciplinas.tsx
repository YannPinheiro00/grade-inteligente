import { useMemo, useState } from "react";
import {
  avaliarDificuldade,
  GRUPO_LABEL,
  ordenarPorPeriodo,
  periodoDisciplina,
  type AjusteDificuldade,
  type Disciplina,
  type TurnoCurso,
} from "@/lib/grade";
import { descreverTentativas, normalizar, type TentativaResumo } from "@/lib/historico";
import type { StatusDisciplina } from "@/components/TrilhaComputacao";
import { CATEGORIA_TRILHA_ROTULO, categoriaTrilha } from "@/lib/trilha-computacao";
import { SeletorDificuldade, SeletorStatus, SeloPesada } from "./basicos";

interface Props {
  disciplinas: Disciplina[];
  turnoCurso: TurnoCurso;
  status: Record<string, StatusDisciplina>;
  tentativas?: Record<string, TentativaResumo[]>;
  onAlterarStatus: (codigo: string, novo: StatusDisciplina) => void;
  ajustesDificuldade: Record<string, AjusteDificuldade>;
  onAjustarDificuldade: (codigo: string, ajuste: AjusteDificuldade | null) => void;
}

const COR_STATUS: Record<StatusDisciplina, string> = {
  aprovada: "border-success/40 bg-success/10",
  cursando: "border-trilha-cursando/50 bg-trilha-cursando/10",
  reprovada: "border-destructive/40 bg-destructive/10",
  pendente: "bg-background",
  indeterminada: "border-dashed border-accent-foreground/50 bg-accent/20",
};

/** Lista completa do currículo (inclui as eletivas do BICT), com busca e filtro por núcleo. */
export function ListaDisciplinas({
  disciplinas,
  turnoCurso,
  status,
  tentativas = {},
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
  const porPeriodo = useMemo(() => {
    const grupos = new Map<number, Disciplina[]>();
    for (const d of ordenarPorPeriodo(filtradas, turnoCurso)) {
      const p = periodoDisciplina(d, turnoCurso);
      grupos.set(p, [...(grupos.get(p) ?? []), d]);
    }
    return [...grupos.entries()].sort((a, b) => a[0] - b[0]);
  }, [filtradas, turnoCurso]);
  const aprovadas = disciplinas.filter((d) => status[d.codigo] === "aprovada").length;

  return (
    <div>
      <p className="text-sm font-semibold">
        Lista completa do currículo
        <span className="font-normal text-muted-foreground">
          {" "}
          · {filtradas.length} componentes · {aprovadas} aprovados
        </span>
      </p>
      <p className="mt-0.5 text-xs text-muted-foreground">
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
          {Object.entries(GRUPO_LABEL)
            .filter(([id]) => disciplinas.some((d) => d.grupo === id))
            .map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
        </select>
      </div>
      <div className="mt-4 space-y-4">
        {porPeriodo.map(([p, ds]) => (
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
                    <p className="mt-1 break-words text-xs font-medium leading-snug">{d.nome}</p>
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
                    {tents.length > 0 && (
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        {tents.length > 1 ? `${tents.length} tentativas: ` : "Histórico: "}
                        {descreverTentativas(tents)}
                      </p>
                    )}
                    <div className="mt-1.5 empty:hidden">
                      <SeloPesada
                        dificuldade={avaliarDificuldade(d, { ajustes: ajustesDificuldade })}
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
        {porPeriodo.length === 0 && (
          <p className="py-4 text-sm text-muted-foreground">Nenhuma disciplina encontrada.</p>
        )}
      </div>
      <p className="mt-3 text-xs text-muted-foreground">
        Créditos conforme as tabelas das matrizes. Há divergências com algumas ementas. IDs são
        locais, não códigos SIGAA. Períodos são sugestões; a oferta de turmas precisa ser
        confirmada.
      </p>
    </div>
  );
}
