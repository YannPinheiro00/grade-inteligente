import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import type { StatusDisciplina } from "@/components/TrilhaComputacao";
import {
  avaliarDificuldade,
  type AjusteDificuldade,
  type Dificuldade,
  type Disciplina,
  type OfertaTurno,
  type Sugestao,
  type Turno,
} from "@/lib/grade";

export function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <section className="min-w-0 rounded-xl border bg-card p-4 shadow-card sm:p-6">
      <div className="mb-4 flex items-center gap-3">
        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary font-mono text-xs text-primary-foreground">
          {n}
        </span>
        <h2 className="font-display text-xl font-semibold">{title}</h2>
      </div>
      {children}
    </section>
  );
}

export function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Button
      variant="outline"
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`h-auto flex-col items-start justify-start gap-0.5 whitespace-normal rounded-lg border px-4 py-2.5 text-left text-sm transition ${active ? "border-primary bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground" : "bg-background hover:border-primary/50"}`}
    >
      {children}
    </Button>
  );
}

export const STATUS_LABEL: Record<StatusDisciplina, string> = {
  pendente: "Não cursada",
  aprovada: "Aprovada",
  cursando: "Cursando",
  reprovada: "Reprovada",
  indeterminada: "A confirmar",
};

export const STATUS_ORDEM: StatusDisciplina[] = [
  "pendente",
  "aprovada",
  "cursando",
  "reprovada",
  "indeterminada",
];

export function SeletorStatus({
  valor,
  onChange,
  rotulo,
  className = "",
}: {
  valor: StatusDisciplina;
  onChange: (s: StatusDisciplina) => void;
  rotulo: string;
  className?: string;
}) {
  return (
    <select
      aria-label={rotulo}
      value={valor}
      onChange={(e) => onChange(e.target.value as StatusDisciplina)}
      className={`w-full rounded-md border bg-background px-2 py-2 text-xs text-foreground ${className}`}
    >
      {STATUS_ORDEM.map((s) => (
        <option key={s} value={s}>
          {STATUS_LABEL[s]}
        </option>
      ))}
    </select>
  );
}

/** Ajuste da dificuldade estimada: automática, difícil ou tranquila para o aluno. */
export function SeletorDificuldade({
  disciplina,
  ajustes,
  onChange,
  className = "",
}: {
  disciplina: Disciplina;
  ajustes: Record<string, AjusteDificuldade>;
  onChange: (codigo: string, ajuste: AjusteDificuldade | null) => void;
  className?: string;
}) {
  const auto = avaliarDificuldade(disciplina);
  const valor = ajustes[disciplina.codigo] ?? "auto";
  return (
    <select
      aria-label={`Dificuldade de ${disciplina.nome}`}
      value={valor}
      onChange={(e) =>
        onChange(
          disciplina.codigo,
          e.target.value === "auto" ? null : (e.target.value as AjusteDificuldade),
        )
      }
      className={`w-full rounded-md border bg-background px-2 py-2 text-xs text-foreground ${className}`}
    >
      <option value="auto">Dificuldade: automática ({auto.pesada ? "pesada" : "leve"})</option>
      <option value="dificil">Difícil para mim</option>
      <option value="tranquila">Tranquila para mim</option>
    </select>
  );
}

export function SeloPesada({ dificuldade }: { dificuldade: Dificuldade }) {
  if (!dificuldade.pesada) return null;
  return (
    <span
      className="inline-flex items-center rounded-full border border-destructive/40 bg-destructive/10 px-2 py-0.5 text-[11px] font-medium text-foreground"
      title={dificuldade.motivos.join("; ")}
    >
      Pesada
    </span>
  );
}

const TURNO_DA: Record<Turno, string> = { manha: "da manhã", tarde: "da tarde", noite: "da noite" };

/**
 * Lista suspensa para o aluno informar a oferta real de turmas nos horários em que ele pode estudar.
 * Não dá para saber antes da matrícula se haverá turma nesses horários, então a resposta é dele:
 * confirmar turma num dos turnos livres, dizer que não há turma no turno sugerido (tenta outro) ou
 * que não há em nenhum (a recomendação é refeita com outra disciplina).
 */
export function SeletorOferta({
  sugestao,
  turnosLivres,
  onChange,
  className = "",
}: {
  sugestao: Sugestao;
  /** Turnos em que o aluno disse que pode estudar. */
  turnosLivres: Turno[];
  onChange: (codigo: string, turno: Turno, valor: OfertaTurno | null) => void;
  className?: string;
}) {
  const { disciplina: d, turno, oferta } = sugestao;
  const livres = turnosLivres.length ? turnosLivres : [turno];
  const valor = oferta === "disponivel" ? `tem:${turno}` : "";
  const escolher = (v: string) => {
    if (!v) livres.forEach((t) => onChange(d.codigo, t, null));
    else if (v.startsWith("tem:")) onChange(d.codigo, v.slice(4) as Turno, "disponivel");
    else if (v === "sem-turno") onChange(d.codigo, turno, "indisponivel");
    else if (v === "sem-todos") livres.forEach((t) => onChange(d.codigo, t, "indisponivel"));
  };
  return (
    <label className={`block ${className}`}>
      <span className="sr-only">Oferta de turma de {d.nome} nos seus horários</span>
      <select
        value={valor}
        onChange={(e) => escolher(e.target.value)}
        className={`w-full rounded-md border px-2 py-1.5 text-xs text-foreground ${
          oferta === "disponivel" ? "border-success/50 bg-success/10" : "bg-background"
        }`}
      >
        <option value="">Turma: ainda não conferida (sugerida {TURNO_DA[turno]})</option>
        {livres.map((t) => (
          <option key={t} value={`tem:${t}`}>
            Tem turma {TURNO_DA[t]} ✓
          </option>
        ))}
        {livres.length > 1 && (
          <option value="sem-turno">Sem turma {TURNO_DA[turno]}: tentar outro horário meu</option>
        )}
        <option value="sem-todos">
          {livres.length > 1
            ? "Sem turma em nenhum dos meus horários: recomendar outra"
            : `Sem turma ${TURNO_DA[livres[0]!]}: recomendar outra`}
        </option>
      </select>
    </label>
  );
}

/** Disciplinas que o aluno marcou como sem turma, com opção de voltar a considerá-las. */
export function OfertasIndisponiveis({
  oferta,
  disciplinas,
  onChange,
  onLimpar,
}: {
  oferta: Record<string, Partial<Record<Turno, OfertaTurno>>>;
  disciplinas: Disciplina[];
  onChange: (codigo: string, turno: Turno, valor: OfertaTurno | null) => void;
  onLimpar: () => void;
}) {
  const nomes = new Map(disciplinas.map((d) => [d.codigo, d.nome]));
  const marcadas = Object.entries(oferta).flatMap(([codigo, porTurno]) =>
    (Object.entries(porTurno) as [Turno, OfertaTurno][])
      .filter(([, o]) => o === "indisponivel")
      .map(([turno]) => ({ codigo, turno })),
  );
  if (!marcadas.length) return null;
  return (
    <div className="mt-3 rounded-md border border-dashed p-2.5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-medium">
          Marcadas sem turma ({marcadas.length}): a recomendação foi refeita sem elas
        </p>
        <button
          type="button"
          onClick={onLimpar}
          className="text-muted-foreground underline underline-offset-2 hover:text-foreground"
        >
          Limpar marcações de oferta
        </button>
      </div>
      <ul className="mt-1.5 flex flex-wrap gap-1.5">
        {marcadas.map(({ codigo, turno }) => (
          <li
            key={`${codigo}-${turno}`}
            className="flex items-center gap-1.5 rounded-full border bg-muted/50 py-0.5 pl-2.5 pr-1"
          >
            <span>
              {nomes.get(codigo) ?? codigo} · {TURNO_DA[turno].replace(/^da /, "")}
            </span>
            <button
              type="button"
              onClick={() => onChange(codigo, turno, null)}
              aria-label={`Voltar a considerar ${nomes.get(codigo) ?? codigo} no turno ${TURNO_DA[turno]}`}
              className="rounded-full px-1.5 py-0.5 text-muted-foreground hover:bg-background hover:text-foreground"
            >
              Desfazer
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
