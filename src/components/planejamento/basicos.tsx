import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import type { StatusDisciplina } from "@/components/TrilhaComputacao";
import {
  avaliarDificuldade,
  type AjusteDificuldade,
  type Dificuldade,
  type Disciplina,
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
