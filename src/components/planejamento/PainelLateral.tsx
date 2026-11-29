import { Button } from "@/components/ui/button";
import {
  CATEGORIA_LABEL,
  DISPONIBILIDADES,
  DURACAO_BICT,
  ENGENHARIAS,
  type Progresso,
  type TurnoCurso,
} from "@/lib/grade";
import type { Planejamento } from "@/hooks/use-planejamento";
import { trilhaEspecializacao } from "@/lib/trilhas-especializacao";

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted-foreground">{k}</dt>
      <dd className="text-right font-medium">{v}</dd>
    </div>
  );
}

export function PrevisaoFormatura({
  progresso,
  turnoCurso,
  maxCreditos,
}: {
  progresso: Progresso;
  turnoCurso: TurnoCurso;
  maxCreditos: number;
}) {
  return (
    <div className="mb-6 rounded-xl bg-hero p-6 text-primary-foreground shadow-card">
      <p className="font-mono text-xs uppercase tracking-[0.2em] text-accent">
        Previsão de formatura
      </p>
      <p className="mt-2 font-display text-4xl font-bold">
        {progresso.semestres === 0
          ? "Componentes concluídos"
          : `${progresso.semestres} semestre${progresso.semestres > 1 ? "s" : ""}`}
      </p>
      <p className="mt-1 text-sm text-primary-foreground/80">
        ≈ {(progresso.semestres / 2).toLocaleString("pt-BR")} ano(s) · {progresso.faltamDisciplinas}{" "}
        componentes · {progresso.faltamCreditos} créditos restantes
      </p>
      <p className="mt-2 rounded-md bg-primary-foreground/10 px-2.5 py-1.5 text-xs text-primary-foreground/90">
        BICT {turnoCurso}: duração regular prevista de {DURACAO_BICT[turnoCurso]} semestres (não
        inclui o 2º ciclo nem garante prazo individual).
      </p>
      <ul className="mt-5 space-y-3">
        {progresso.porCategoria.map((c) => (
          <li key={c.categoria}>
            <div className="flex justify-between text-sm">
              <span>{CATEGORIA_LABEL[c.categoria]}</span>
              <span className="font-mono">faltam {c.faltam}</span>
            </div>
            <div
              className="mt-1 h-1.5 overflow-hidden rounded-full bg-primary-foreground/20"
              role="progressbar"
              aria-label={CATEGORIA_LABEL[c.categoria]}
              aria-valuemin={0}
              aria-valuemax={c.total}
              aria-valuenow={c.feitas}
            >
              <div
                className="h-full rounded-full bg-accent transition-all"
                style={{ width: `${c.total ? (c.feitas / c.total) * 100 : 100}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs text-primary-foreground/70">
        Estimativa com {maxCreditos} créditos por semestre e a sequência das bases aconselhadas do
        PPC. TCC, estágio e atividades complementares contam como pendências. Não certifica
        formatura: faltam validar equivalências, oferta de turmas e exigências complementares do
        BICT.
      </p>
    </div>
  );
}

export function Resumo({ plano, onGerar }: { plano: Planejamento; onGerar: () => void }) {
  return (
    <div className="rounded-xl border bg-card p-6 shadow-card">
      <h3 className="font-display text-lg font-semibold">Resumo</h3>
      <dl className="mt-4 space-y-2 text-sm">
        <Row
          k="Período"
          v={
            plano.periodo === null
              ? "Não informado"
              : `${plano.periodo}º (sugestão para o ${plano.periodo + 1}º)`
          }
        />
        <Row
          k="Turno BICT"
          v={`${plano.turnoCurso === "matutino" ? "Matutino" : "Noturno"} (${DURACAO_BICT[plano.turnoCurso]} sem.)`}
        />
        <Row k="Engenharia" v={ENGENHARIAS.find((e) => e.id === plano.engenharia)?.curto ?? ""} />
        {plano.engenharia === "computacao" && (
          <Row
            k="Ramo"
            v={trilhaEspecializacao(plano.especializacao)?.nome ?? "Nenhum (optativas genéricas)"}
          />
        )}
        <Row k="Horário" v={DISPONIBILIDADES.find((d) => d.id === plano.disp)?.nome ?? ""} />
        <Row k="Reprovações" v={String(plano.reprovadas.length)} />
        <Row k="Créditos máx." v={String(plano.maxCreditos)} />
        <Row
          k="Pesadas"
          v={
            plano.maxPesadas === null
              ? `${plano.resultado.pesadas} (sem limite)`
              : `${plano.resultado.pesadas} de até ${plano.maxPesadas}`
          }
        />
      </dl>
      <BotaoGerar onClick={onGerar} className="mt-6 hidden lg:flex" />
    </div>
  );
}

export function BotaoGerar({
  onClick,
  className = "",
}: {
  onClick: () => void;
  className?: string;
}) {
  return (
    <Button
      type="button"
      onClick={onClick}
      className={`w-full rounded-lg bg-accent px-4 py-3 font-semibold text-accent-foreground transition hover:bg-accent hover:brightness-95 ${className}`}
    >
      Ver minha grade
    </Button>
  );
}
