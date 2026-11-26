import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import type { StatusDisciplina } from "@/components/TrilhaComputacao";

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
};

export const STATUS_ORDEM: StatusDisciplina[] = ["pendente", "aprovada", "cursando", "reprovada"];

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
