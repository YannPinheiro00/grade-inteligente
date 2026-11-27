import type { ReactNode } from "react";
import { SeloPesada } from "./basicos";
import {
  CAPACIDADE_TURNO,
  LIMITE_CR_UFMA,
  type Resultado,
  type Sugestao,
  type Turno,
} from "@/lib/grade";

const TURNO_LABEL: Record<Turno, string> = { manha: "Manhã", tarde: "Tarde", noite: "Noite" };
const TURNO_CLASS: Record<Turno, string> = {
  manha: "bg-turno-manha text-accent-foreground",
  tarde: "bg-turno-tarde text-accent-foreground",
  noite: "bg-turno-noite text-primary-foreground",
};
const TURNOS: Turno[] = ["manha", "tarde", "noite"];

/** Grade recomendada. É derivada do estado atual, então nunca fica desatualizada em relação à trilha. */
export function ResultadoGrade({
  r,
  limpa = false,
  onMostrar,
  acoes,
  rodape,
}: {
  r: Resultado;
  /** Sugestões limpas pelo aluno ("Limpar tudo" ou histórico removido). */
  limpa?: boolean;
  onMostrar?: () => void;
  /** Controles extras em cada disciplina da grade (ex.: oferta de turma no turno). */
  acoes?: (s: Sugestao) => ReactNode;
  rodape?: ReactNode;
}) {
  if (limpa)
    return (
      <div className="space-y-3">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
          Grade recomendada
        </p>
        <div className="rounded-xl border border-dashed bg-card p-6 text-sm">
          <p className="font-semibold">Sugestões limpas</p>
          <p className="mt-1 text-muted-foreground">
            O histórico foi apagado. Importe um novo histórico, marque as disciplinas que já cursou
            ou gere a grade a partir de agora.
          </p>
          {onMostrar && (
            <button
              type="button"
              onClick={onMostrar}
              className="mt-3 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground hover:brightness-95"
            >
              Gerar sugestões
            </button>
          )}
        </div>
      </div>
    );
  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
          Grade recomendada
        </p>
        <p className="mb-2 text-sm text-muted-foreground">
          Atualiza sozinha quando você muda qualquer informação acima. Turnos previstos nos PPCs,
          não horários de turmas confirmados.
        </p>
        <h2 className="font-display text-3xl font-bold">
          {r.grade.length} disciplinas · {r.creditos} créditos
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {r.pesadas} {r.pesadas === 1 ? "pesada" : "pesadas"} · referência: {r.periodoReferencia}º
          período{r.periodoEstimado ? " (estimado pelo histórico)" : ""}
        </p>
        {r.precisaCoordenacao && (
          <p className="mt-2 text-sm text-destructive">
            Acima de {LIMITE_CR_UFMA} créditos: é preciso pedir créditos extras à coordenação.
          </p>
        )}
      </div>

      {r.grade.length === 0 ? (
        <p className="rounded-xl border bg-card p-6 text-muted-foreground">
          Nenhuma disciplina disponível para essa combinação. Confira o histórico marcado ou amplie
          sua disponibilidade.
        </p>
      ) : (
        <div className="grid gap-4 md:grid-cols-3">
          {TURNOS.map((t) => (
            <div key={t} className="rounded-xl border bg-card p-4 shadow-card">
              <span
                className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${TURNO_CLASS[t]}`}
              >
                {TURNO_LABEL[t]}{" "}
                <span className="text-xs font-normal opacity-75">
                  {r.aulasPorTurno[t]}/{CAPACIDADE_TURNO[t]} aulas
                </span>
              </span>
              <div className="mt-3 space-y-2">
                {r.grade
                  .filter((s) => s.turno === t)
                  .map((s) => (
                    <div key={s.disciplina.codigo} className="rounded-lg border bg-background p-3">
                      <div className="flex justify-between gap-2">
                        <span className="font-medium">{s.disciplina.nome}</span>
                        <span className="shrink-0 font-mono text-xs text-muted-foreground">
                          {s.disciplina.creditos} cr
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">{s.motivo}</p>
                      {s.dificuldade.pesada && (
                        <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                          <SeloPesada dificuldade={s.dificuldade} />
                          {s.dificuldade.motivos.join(" · ")}
                        </p>
                      )}
                      {acoes && <div className="mt-2">{acoes(s)}</div>}
                    </div>
                  ))}
                {!r.grade.some((s) => s.turno === t) && (
                  <p className="text-sm text-muted-foreground">Livre</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {rodape}

      {r.bloqueadas.length > 0 && (
        <details className="rounded-xl border bg-card p-6">
          <summary className="cursor-pointer font-display text-lg font-semibold">
            Ficaram de fora ({r.bloqueadas.length})
          </summary>
          <ul className="mt-3 divide-y text-sm">
            {r.bloqueadas.map((b) => (
              <li
                key={b.disciplina.codigo}
                className="flex flex-col gap-1 py-2 sm:flex-row sm:justify-between sm:gap-4"
              >
                <span>{b.disciplina.nome}</span>
                <span className="text-muted-foreground sm:text-right">{b.motivo}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
