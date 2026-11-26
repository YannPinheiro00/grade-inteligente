import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { Disciplina } from "@/lib/grade";
import type { ItemHistorico } from "@/lib/historico";
import type { StatusDisciplina } from "@/components/TrilhaComputacao";
import { STATUS_LABEL } from "./basicos";

interface Props {
  disciplinas: Disciplina[];
  status: Record<string, StatusDisciplina>;
  onAplicar: (mudancas: Record<string, StatusDisciplina>) => void;
}

interface Linha extends ItemHistorico {
  marcada: boolean;
  escolha: StatusDisciplina;
}

/** Anexo do histórico: lê o arquivo no navegador e mostra uma pré-visualização antes de marcar qualquer coisa. */
export function ImportarHistorico({ disciplinas, status, onAplicar }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [arquivo, setArquivo] = useState<{ nome: string; tamanho: number } | null>(null);
  const [lendo, setLendo] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [linhas, setLinhas] = useState<Linha[]>([]);
  const [aplicadas, setAplicadas] = useState<number | null>(null);
  const porCodigo = new Map(disciplinas.map((d) => [d.codigo, d]));

  const aoSelecionar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setArquivo({ nome: f.name, tamanho: f.size });
    setErro(null);
    setLinhas([]);
    setAplicadas(null);
    setLendo(true);
    try {
      const { extrairTexto, lerHistorico } = await import("@/lib/historico");
      const { texto } = await extrairTexto(f);
      setLinhas(
        lerHistorico(texto, disciplinas).map((i) => {
          const atual = status[i.codigo] ?? "pendente";
          return { ...i, escolha: i.situacao, marcada: atual === "pendente" };
        }),
      );
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Não foi possível ler este arquivo.");
    } finally {
      setLendo(false);
      e.target.value = "";
    }
  };

  const remover = () => {
    setArquivo(null);
    setLinhas([]);
    setErro(null);
    setLendo(false);
    setAplicadas(null);
  };

  const editar = (codigo: string, patch: Partial<Linha>) =>
    setLinhas((ls) => ls.map((l) => (l.codigo === codigo ? { ...l, ...patch } : l)));

  const aplicar = () => {
    const mudancas: Record<string, StatusDisciplina> = {};
    for (const l of linhas) if (l.marcada) mudancas[l.codigo] = l.escolha;
    onAplicar(mudancas);
    setAplicadas(Object.keys(mudancas).length);
    setLinhas((ls) => ls.map((l) => ({ ...l, marcada: false })));
  };

  const selecionadas = linhas.filter((l) => l.marcada).length;
  const semSituacao = linhas.filter((l) => !l.situacaoLida).length;

  return (
    <div className="mb-4 rounded-lg border border-dashed p-4">
      <p className="text-sm font-medium">Anexe seu histórico escolar</p>
      <p className="mt-1 text-xs text-muted-foreground">
        PDF ou arquivo de texto. O arquivo é lido só neste navegador; nada é enviado para nenhum
        servidor.
      </p>
      <input
        ref={fileRef}
        type="file"
        accept=".pdf,.txt,.csv,application/pdf,text/plain,text/csv"
        className="sr-only"
        onChange={aoSelecionar}
      />
      {!arquivo ? (
        <Button
          type="button"
          variant="outline"
          className="mt-3"
          onClick={() => fileRef.current?.click()}
        >
          Selecionar arquivo
        </Button>
      ) : (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <span className="min-w-0 break-all font-mono text-xs">
            {arquivo.nome} · {(arquivo.tamanho / 1024).toFixed(0)} KB
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => fileRef.current?.click()}
          >
            Trocar
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={remover}>
            Remover
          </Button>
        </div>
      )}
      {lendo && (
        <p className="mt-2 text-xs text-muted-foreground" role="status">
          Lendo o arquivo…
        </p>
      )}
      {erro && (
        <p className="mt-2 text-xs text-destructive" role="alert">
          {erro}
        </p>
      )}
      {!lendo && !erro && arquivo && linhas.length === 0 && aplicadas === null && (
        <p className="mt-2 text-xs text-muted-foreground">
          Nenhuma disciplina do catálogo foi reconhecida no arquivo. Você pode marcar tudo
          manualmente abaixo.
        </p>
      )}
      {aplicadas !== null && (
        <p className="mt-2 text-xs text-trilha-cursada" role="status">
          {aplicadas} {aplicadas === 1 ? "disciplina atualizada" : "disciplinas atualizadas"}.
          Confira na trilha e na lista abaixo.
        </p>
      )}
      {!lendo && linhas.length > 0 && (
        <div className="mt-3 rounded-md border bg-background p-3">
          <p className="text-xs font-medium">
            {linhas.length} disciplinas do catálogo encontradas no arquivo. Confira a situação antes
            de aplicar.
          </p>
          {semSituacao > 0 && (
            <p className="mt-1 text-xs text-muted-foreground">
              {semSituacao} sem situação legível no arquivo: vieram como "Aprovada", ajuste se
              preciso.
            </p>
          )}
          <ul className="mt-3 max-h-72 divide-y overflow-y-auto rounded-md border">
            {linhas.map((l) => {
              const d = porCodigo.get(l.codigo);
              const atual = status[l.codigo] ?? "pendente";
              return (
                <li key={l.codigo} className="flex flex-wrap items-center gap-2 px-3 py-2 text-xs">
                  <input
                    type="checkbox"
                    checked={l.marcada}
                    onChange={(e) => editar(l.codigo, { marcada: e.target.checked })}
                    aria-label={`Aplicar ${d?.nome ?? l.codigo}`}
                    className="size-4 accent-primary"
                  />
                  <span className="min-w-0 flex-1 basis-40 font-medium">
                    {d?.nome ?? l.codigo}
                    {!l.situacaoLida && (
                      <span className="ml-1 font-normal text-muted-foreground">
                        (situação não lida)
                      </span>
                    )}
                    {atual !== "pendente" && (
                      <span className="ml-1 font-normal text-muted-foreground">
                        · hoje: {STATUS_LABEL[atual]}
                      </span>
                    )}
                  </span>
                  <select
                    aria-label={`Situação de ${d?.nome ?? l.codigo} no histórico`}
                    value={l.escolha}
                    onChange={(e) =>
                      editar(l.codigo, {
                        escolha: e.target.value as StatusDisciplina,
                        marcada: true,
                      })
                    }
                    className="rounded-md border bg-background px-2 py-1.5"
                  >
                    <option value="aprovada">Aprovada</option>
                    <option value="cursando">Cursando</option>
                    <option value="reprovada">Reprovada</option>
                  </select>
                </li>
              );
            })}
          </ul>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button type="button" size="sm" disabled={selecionadas === 0} onClick={aplicar}>
              Aplicar {selecionadas} {selecionadas === 1 ? "selecionada" : "selecionadas"}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setLinhas((ls) => ls.map((l) => ({ ...l, marcada: true })))}
            >
              Selecionar todas
            </Button>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Por padrão, só vêm selecionadas as disciplinas que você ainda não marcou.
          </p>
        </div>
      )}
    </div>
  );
}
