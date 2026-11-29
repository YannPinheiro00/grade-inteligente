import { exigenciasEletivas, horasEletivasFaltando, type Disciplina } from "@/lib/grade";

type Status = string | undefined;

/**
 * Andamento da formação generalista (só concluir o BICT), pelas cargas do PPC BICT 2017
 * (p. 32–34 e 45–46): núcleo comum, formativo, opção limitada, livre escolha, AAC e TCC.
 */
export function RequisitosGeneralista({
  disciplinas,
  status,
}: {
  disciplinas: Disciplina[];
  status: Record<string, Status>;
}) {
  const aprovadas = new Set(
    disciplinas.filter((d) => status[d.codigo] === "aprovada").map((d) => d.codigo),
  );
  const horas = (ds: Disciplina[]) => ds.reduce((a, d) => a + (d.cargaHoraria ?? 0), 0);
  const feitas = (ds: Disciplina[]) => horas(ds.filter((d) => aprovadas.has(d.codigo)));
  const obrig = (f: (d: Disciplina) => boolean) => disciplinas.filter((d) => !d.optativa && f(d));
  const atividade = (c: string) => obrig((d) => d.codigo === c);
  const comum = obrig((d) => d.grupo === "comum" && d.codigo !== "BC024" && d.codigo !== "BC025");
  const formativasComuns = obrig((d) => d.grupo === "formativo");
  const faltam = horasEletivasFaltando("bict", aprovadas);
  const exig = (g: string) => exigenciasEletivas("bict").find((e) => e.grupo === g)?.horas ?? 0;
  const eletiva = (g: string) => ({ total: exig(g), feitas: exig(g) - (faltam.get(g) ?? 0) });

  const linhas = [
    { nome: "Núcleo comum (obrigatórias)", total: horas(comum), feitas: feitas(comum) },
    {
      nome: "Formativas comuns às engenharias",
      total: horas(formativasComuns),
      feitas: feitas(formativasComuns),
    },
    { nome: "Formativo (formativas à escolha)", ...eletiva("formativo") },
    { nome: "Generalista: opção limitada", ...eletiva("generalista") },
    { nome: "Generalista: livre escolha", ...eletiva("livre") },
    {
      nome: "Atividades complementares",
      total: horas(atividade("BC025")),
      feitas: feitas(atividade("BC025")),
    },
    { nome: "TCC", total: horas(atividade("BC024")), feitas: feitas(atividade("BC024")) },
  ];
  const total = linhas.reduce((a, l) => a + l.total, 0);
  const cumpridas = linhas.reduce((a, l) => a + Math.min(l.feitas, l.total), 0);

  return (
    <div className="mb-6 rounded-lg border bg-card p-4 text-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-semibold">Formação generalista: só concluir o BICT</p>
        <p className="font-mono text-xs text-muted-foreground">
          {cumpridas} de {total} h
        </p>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        Pelo PPC do BICT, quem não segue para o 2º ciclo cumpre o núcleo comum, 330 h de formativo
        (aqui, as três formativas comuns às engenharias e mais 150 h à escolha) e 720 h no Núcleo
        Generalista: no mínimo 180 h de opção limitada e 540 h de livre escolha (eletivas do BICT e
        disciplinas do núcleo tecnológico), além de AAC e TCC.
      </p>
      <ul className="mt-3 space-y-2">
        {linhas.map((l) => {
          const pct = l.total ? Math.min(100, Math.round((l.feitas / l.total) * 100)) : 100;
          return (
            <li key={l.nome}>
              <div className="flex justify-between gap-2 text-xs">
                <span>{l.nome}</span>
                <span className="font-mono text-muted-foreground">
                  {Math.min(l.feitas, l.total)}/{l.total} h
                </span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                <div
                  className="h-full rounded-full bg-trilha-cursada"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
