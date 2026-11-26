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
      <h3 className="mb-1 text-sm font-semibold">Lista completa do currículo</h3>
      <p className="mb-3 text-xs text-muted-foreground">
        Inclui as eletivas do BICT. A situação marcada aqui é a mesma da trilha.
      </p>
      <div className="mb-4 grid gap-3 sm:grid-cols-2">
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
      <p className="mb-3 text-xs text-muted-foreground">
        {filtradas.length} componentes · {aprovadas} aprovados
      </p>
      <div className="max-h-[560px] space-y-5 overflow-y-auto pr-1">
        {porPeriodo.map(([p, ds]) => (
          <div key={p}>
            <p className="sticky top-0 z-10 mb-2 flex flex-wrap items-center gap-2 bg-card/95 py-1 font-mono text-xs uppercase tracking-[0.15em] text-muted-foreground backdrop-blur">
              <span className="size-1.5 rounded-full bg-accent" />
              {p}º período
              <span className="font-sans normal-case tracking-normal">
                · {ds.length} {ds.length === 1 ? "componente" : "componentes"}
              </span>
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {ds.map((d) => {
                const st = status[d.codigo] ?? "pendente";
                return (
                  <div key={d.codigo} className={`min-w-0 rounded-lg border p-3 ${COR_STATUS[st]}`}>
                    <p className="break-words text-sm font-medium">{d.nome}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {periodoDisciplina(d, turnoCurso)}º sugerido · {d.cargaHoraria}h ·{" "}
                      {d.creditos} créditos ({d.creditosTeoricos}T + {d.creditosPraticos}P)
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {d.grupo ? GRUPO_LABEL[d.grupo] : ""} ·{" "}
                      {CATEGORIA_TRILHA_ROTULO[categoriaTrilha(d)]}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {d.fonte} · ID local {d.codigo}
                    </p>
                    {turnoCurso === "noturno" && d.notaTurno && (
                      <p className="mt-1 text-xs text-primary">{d.notaTurno}</p>
                    )}
                    {d.exigeNorma && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        Requisitos definidos pelo colegiado
                      </p>
                    )}
                    {(tentativas[d.codigo]?.length ?? 0) > 0 && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        {tentativas[d.codigo]!.length > 1
                          ? `${tentativas[d.codigo]!.length} tentativas: `
                          : "Histórico: "}
                        {descreverTentativas(tentativas[d.codigo]!)}
                      </p>
                    )}
                    <div className="mt-2">
                      <SeloPesada
                        dificuldade={avaliarDificuldade(d, { ajustes: ajustesDificuldade })}
                      />
                    </div>
                    <SeletorStatus
                      className="mt-3"
                      valor={st}
                      onChange={(s) => onAlterarStatus(d.codigo, s)}
                      rotulo={`Situação de ${d.nome} (${d.codigo})`}
                    />
                    {st !== "aprovada" && (
                      <SeletorDificuldade
                        className="mt-2"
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
      <p className="mt-4 text-xs text-muted-foreground">
        Créditos conforme as tabelas das matrizes. Há divergências com algumas ementas. IDs são
        locais, não códigos SIGAA. Períodos são sugestões; a oferta de turmas precisa ser
        confirmada.
      </p>
    </div>
  );
}
