/**
 * Grade recomendada para o próximo semestre: disciplinas sugeridas agrupadas por turno, avisos de
 * créditos e a lista das que ficaram de fora, com o motivo.
 */
import type { ReactNode } from "react";
import { SeloDificuldade } from "./basicos";
import {
  CAPACIDADE_TURNO,
  LIMITE_CR_UFMA,
  TURNOS,
  type Resultado,
  type Sugestao,
  type Turno,
} from "@/lib/grade";

// Cores e ordem de exibição dos turnos (os nomes vêm de TURNOS, em grade.ts).
const TURNO_CLASS: Record<Turno, string> = {
  manha: "bg-turno-manha text-accent-foreground",
  tarde: "bg-turno-tarde text-accent-foreground",
  noite: "bg-turno-noite text-primary-foreground",
};
const ORDEM_TURNOS: Turno[] = ["manha", "tarde", "noite"];

/** Grade recomendada. É derivada do estado atual, então nunca fica desatualizada em relação à trilha. */
export function ResultadoGrade({
  r,
  semHistorico = false,
  acoes,
  rodape,
}: {
  r: Resultado;
  /** Sem histórico importado nem disciplina marcada: nada é sugerido. */
  semHistorico?: boolean;
  /** Controles extras em cada disciplina da grade (ex.: oferta de turma no turno). */
  acoes?: (s: Sugestao) => ReactNode;
  /** Conteúdo exibido abaixo das colunas de turno (ex.: aviso sobre a oferta). */
  rodape?: ReactNode;
}) {
  // Sem histórico: mostra só a orientação para começar.
  if (semHistorico)
    return (
      <div className="space-y-3">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
          Grade recomendada
        </p>
        <div className="rounded-xl border border-dashed bg-card p-6 text-sm">
          <p className="font-semibold">Nenhuma disciplina sugerida ainda</p>
          <p className="mt-1 text-muted-foreground">
            Importe seu histórico do SIGAA no passo 3 ou marque no fluxograma as disciplinas que já
            cursou ou está cursando. As sugestões aparecem a partir daí.
          </p>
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
          {r.pesadas} {r.pesadas === 1 ? "pesada" : "pesadas"} ·{" "}
          {r.periodoAlvo ? `para o ${r.periodoAlvo}º período` : "para o próximo semestre"}
        </p>
        {r.grade.length > 0 && (
          <p className="mt-2 rounded-md border bg-muted/50 px-3 py-2 text-sm">
            As sugestões ficam só nos horários que você marcou. A oferta de turmas só é conhecida na
            matrícula: em cada disciplina, informe se há turma no seu horário. Se não houver, a
            recomendação é refeita.
            {r.grade.some((s) => s.foraDoTurnoPrevisto) &&
              " As marcadas com aviso têm turma prevista em outro turno no PPC."}
          </p>
        )}
        {/* Mais créditos que o limite da UFMA exige pedido à secretaria, concedido em casos específicos. */}
        {r.precisaCoordenacao && (
          <p className="mt-2 text-sm text-destructive">
            Acima de {LIMITE_CR_UFMA} créditos: créditos extras só com pedido à secretaria,
            concedidos em casos específicos.
          </p>
        )}
      </div>

      {/* Uma coluna por turno, com as disciplinas sugeridas e quantas aulas ocupam do turno. */}
      {r.grade.length === 0 ? (
        <p className="rounded-xl border bg-card p-6 text-muted-foreground">
          Nenhuma disciplina disponível para essa combinação. Confira o histórico marcado ou amplie
          sua disponibilidade.
        </p>
      ) : (
        <div className="grid gap-4 md:grid-cols-3">
          {ORDEM_TURNOS.map((t) => (
            <div key={t} className="rounded-xl border bg-card p-4 shadow-card">
              <span
                className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${TURNO_CLASS[t]}`}
              >
                {TURNOS[t].titulo}{" "}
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
                      {s.dificuldade.nivel !== "leve" && (
                        <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                          <SeloDificuldade dificuldade={s.dificuldade} />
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

      {/* Disciplinas pendentes que não entraram na grade, com o motivo de cada uma. */}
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
