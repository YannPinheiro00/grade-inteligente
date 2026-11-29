/**
 * Leitura do histórico escolar do SIGAA (UFMA).
 *
 * Etapas: (1) extrai o conteúdo do arquivo anexado (PDF, texto ou CSV), sempre no navegador;
 * (2) lê a tabela de componentes, os pendentes e as equivalências; (3) liga cada tentativa a uma
 * disciplina do catálogo (por código, nome ou equivalência oficial); (4) consolida todas as
 * tentativas de cada disciplina numa única situação, marcando "a confirmar" quando há dúvida.
 */
import { EQUIVALENCIAS } from "./catalogo-ppc";
import type { Disciplina } from "./grade";

/** Texto extraído de um arquivo anexado pelo usuário. */
export interface TextoExtraido {
  texto: string;
  paginas: number;
}

/** Minúsculas, sem acentos e sem pontuação: serve para comparar nomes de disciplinas. */
export function normalizar(v: string): string {
  return v
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Trecho de texto de um PDF com posição: página, x da esquerda, y de cima para baixo, largura. */
export interface ItemPdf {
  p: number;
  x: number;
  y: number;
  w: number;
  s: string;
}

/** Conteúdo extraído do arquivo: trechos com posição (PDF), texto corrido e número de páginas. */
export interface ConteudoArquivo {
  /** Presente para PDFs: permite ler a tabela do SIGAA pela posição das colunas. */
  itens: ItemPdf[] | null;
  texto: string;
  paginas: number;
}

/**
 * Lê o arquivo anexado no navegador. PDF usa pdfjs (carregado só aqui) e preserva a posição de cada trecho;
 * texto e CSV são lidos direto. Imagens não têm OCR, então avisamos em vez de fingir que lemos.
 */
export async function extrairConteudo(file: File): Promise<ConteudoArquivo> {
  const nome = file.name.toLowerCase();
  if (nome.endsWith(".txt") || nome.endsWith(".csv") || file.type.startsWith("text/")) {
    return { itens: null, texto: await file.text(), paginas: 1 };
  }
  if (file.type === "application/pdf" || nome.endsWith(".pdf")) {
    const pdfjs = await import("pdfjs-dist");
    const workerUrl = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url")).default;
    pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
    const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
    const itens: ItemPdf[] = [];
    for (let p = 1; p <= doc.numPages; p++) {
      const pagina = await doc.getPage(p);
      const altura = pagina.getViewport({ scale: 1 }).height;
      for (const it of (await pagina.getTextContent()).items) {
        if (!("str" in it) || !it.str.trim()) continue;
        itens.push({ p, x: it.transform[4], y: altura - it.transform[5], w: it.width, s: it.str });
      }
    }
    return { itens, texto: linhasDoPdf(itens).join("\n"), paginas: doc.numPages };
  }
  throw new Error("Não dá para ler este tipo de arquivo. Envie um PDF ou um arquivo de texto.");
}

// ---------------------------------------------------------------------------------------------
// Leitura do histórico SIGAA/UFMA
// ---------------------------------------------------------------------------------------------

/** Situação de uma tentativa, como registrada no SIGAA. */
export type SituacaoSigaa =
  | "aprovado"
  | "cumpriu"
  | "dispensado"
  | "aproveitado"
  | "incorporado"
  | "reprovado"
  | "reprovado_nota"
  | "reprovado_falta"
  | "reprovado_media_falta"
  | "matriculado"
  | "cancelado"
  | "trancado"
  | "desconhecida";

/** Nome de cada situação do SIGAA, para a tela. */
export const SITUACAO_SIGAA_ROTULO: Record<SituacaoSigaa, string> = {
  aprovado: "Aprovado",
  cumpriu: "Cumpriu",
  dispensado: "Dispensado",
  aproveitado: "Aproveitamento",
  incorporado: "Incorporado",
  reprovado: "Reprovado",
  reprovado_nota: "Reprovado por nota",
  reprovado_falta: "Reprovado por falta",
  reprovado_media_falta: "Reprovado por média e falta",
  matriculado: "Matriculado",
  cancelado: "Cancelado",
  trancado: "Trancado",
  desconhecida: "Situação não reconhecida",
};

/** Uma linha da tabela do histórico: uma tentativa de cursar um componente num período letivo. */
export interface Tentativa {
  periodoLetivo: string | null;
  /** Código SIGAA; `null` quando o arquivo não traz código (texto colado). */
  codigo: string | null;
  nome: string;
  cargaHoraria: number | null;
  nota: number | null;
  situacao: SituacaoSigaa;
  situacaoTexto: string;
  /** Marcador da legenda do SIGAA (*, e, &, #, @, §). */
  simbolo?: string | undefined;
}

/** Componente obrigatório que o SIGAA lista como pendente (e se o aluno está matriculado nele). */
export interface PendenteSigaa {
  codigo: string;
  nome: string;
  cargaHoraria: number;
  matriculado: boolean;
}

/** Equivalência registrada no SIGAA: o componente cumprido e os componentes usados para cumpri-lo. */
export interface EquivalenciaSigaa {
  cumpriu: string;
  nome: string;
  via: { codigo: string; nome: string }[];
}

/** Dados do curso no cabeçalho do histórico. */
export interface CabecalhoSigaa {
  curso?: string | undefined;
  curriculo?: string | undefined;
  status?: string | undefined;
  periodoLetivoAtual?: string | undefined;
}

/** Tudo o que foi lido do arquivo, antes de ligar ao catálogo. */
export interface HistoricoLido {
  origem: "sigaa-pdf" | "texto";
  cabecalho: CabecalhoSigaa;
  tentativas: Tentativa[];
  pendentes: PendenteSigaa[];
  equivalencias: EquivalenciaSigaa[];
  avisos: string[];
}

// Todas as formas (por extenso e siglas) em que o SIGAA escreve a situação de um componente.
const RE_SITUACAO =
  /REPROVADO POR M[ÉE]DIA E POR FALTAS?|REPROVADO POR NOTA E FALTAS?|REPROVADO POR FALTAS?|REPROVADO POR NOTA|REPROVADO|REPMF|REPNF|REPF|REPN|\bREP\b|APROVADO POR NOTA|APROVADO|APRN|\bAPR\b|CUMPRIU|\bCUMP\b|DISPENSADO|\bDISP\b|APROVEITAMENTO EXTRAORDIN[ÁA]RIO|APROVEITAMENTO DE ESTUDOS?|APROVEITAMENTO|APROVEITADO|APROV\.? ?ESTUDOS?|\bAPROV\b|\bAPRV\b|INCORPORADO|INCORP|TRANCADO|TRANC|CANCELADO|\bCANC\b|MATRICULADO|\bMATR\b|EM CURSO|--/g;

/** Converte o texto da situação (palavra inteira ou sigla da legenda do SIGAA) no tipo usado pelo app. */
export function classificarSituacao(texto: string): SituacaoSigaa {
  const t = texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().replace(/\s+/g, " ").trim();
  if (/^REPROVADO POR MEDIA E POR FALTA|^REPMF|^REPROVADO POR NOTA E FALTA|^REPNF/.test(t))
    return "reprovado_media_falta";
  if (/^REPROVADO POR FALTA|^REPF/.test(t)) return "reprovado_falta";
  if (/^REPROVADO POR NOTA|^REPN/.test(t)) return "reprovado_nota";
  if (/^REPROVADO|^REP\b/.test(t)) return "reprovado";
  if (/^APROVADO|^APRN|^APR\b/.test(t)) return "aprovado";
  if (/^CUMPRIU|^CUMP\b/.test(t)) return "cumpriu";
  if (/^DISPENSADO|^DISP\b/.test(t)) return "dispensado";
  // Aproveitamento de estudos (inclusive de outro curso ou instituição) e aproveitamento extraordinário.
  if (/^APROVEITA|^APROV\.? ?ESTUDO|^APROV\b|^APRV\b|EXTRAORDIN/.test(t)) return "aproveitado";
  if (/^INCORP/.test(t)) return "incorporado";
  if (/^MATRICULADO|^MATR\b|^EM CURSO/.test(t)) return "matriculado";
  if (/^CANCELADO|^CANC\b/.test(t)) return "cancelado";
  if (/^TRANC/.test(t)) return "trancado";
  return "desconhecida";
}

// Titulação do docente entre parênteses, que aparece na linha e não faz parte do nome.
const TITULACAO = /\((DOUTORADO|MESTRADO|ESPECIALIZA\w*|GRADUA\w*)\)/;
// Início de uma linha da tabela: código SIGAA (4 letras + 4 dígitos) ou ENADE.
const ANCORA = /^([A-Z]{4}\d{4}|ENADE)(.*)$/;
// Símbolos da legenda do SIGAA que podem acompanhar a linha.
const SIMBOLOS = new Set(["*", "e", "&", "#", "@", "§"]);

/** Uma linha do PDF reconstruída: página, altura e os trechos que a compõem. */
interface Linha {
  p: number;
  y: number;
  itens: ItemPdf[];
  texto: string;
}

/** Agrupa trechos do PDF que estão na mesma altura (com tolerância) e os ordena da esquerda para a direita. */
function agruparLinhas(itens: ItemPdf[], tolerancia = 2): Linha[] {
  const linhas: Linha[] = [];
  for (const it of [...itens].sort((a, b) => a.p - b.p || a.y - b.y || a.x - b.x)) {
    const l = linhas.find((x) => x.p === it.p && Math.abs(x.y - it.y) <= tolerancia);
    if (l) l.itens.push(it);
    else linhas.push({ p: it.p, y: it.y, itens: [it], texto: "" });
  }
  for (const l of linhas) {
    l.itens.sort((a, b) => a.x - b.x);
    l.texto = l.itens
      .map((i) => i.s.trim())
      .join(" ")
      .replace(/\s+/g, " ");
  }
  return linhas.sort((a, b) => a.p - b.p || a.y - b.y);
}

/** Texto do PDF reconstruído linha a linha (pela posição), para as seções que não são tabela. */
export function linhasDoPdf(itens: ItemPdf[]): string[] {
  return agruparLinhas(itens).map((l) => l.texto);
}

/** Converte "7,5" ou "60" em número; devolve null se não for número. */
function numero(v: string | undefined): number | null {
  if (!v) return null;
  const n = Number(v.replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

/** Seções que o SIGAA imprime depois da tabela: pendentes, equivalências e dados do curso. */
function lerSecoes(
  linhas: string[],
): Pick<HistoricoLido, "cabecalho" | "pendentes" | "equivalencias"> {
  const texto = linhas.join("\n");
  const cabecalho: CabecalhoSigaa = {};
  // Primeiro grupo capturado pela expressão, sem espaços nas pontas.
  const campo = (re: RegExp) => texto.match(re)?.[1]?.trim();
  cabecalho.curso = campo(/Curso:\s+(.+)/);
  cabecalho.curriculo = campo(/Currículo:\s+(\S+ - \S+)/);
  cabecalho.status = campo(/Status:\s+(\S+)/);
  cabecalho.periodoLetivoAtual = campo(/Período Letivo Atual:\s+(\d+)/);

  const pendentes = new Map<string, PendenteSigaa>();
  let naSecao = false;
  for (const l of linhas) {
    if (/Componentes Curriculares Obrigatórios Pendentes/.test(l)) naSecao = true;
    else if (/^Legenda:|^Equivalências:|^Observações:/.test(l)) naSecao = false;
    if (!naSecao) continue;
    const m = l.match(/^([A-Z]{4}\d{4}|ENADE)\s+(?:(M|ME)\s+)?(.+?)\s+(\d+)\s?h$/);
    if (m && m[1] !== "ENADE") {
      pendentes.set(m[1]!, {
        codigo: m[1]!,
        nome: m[3]!.trim(),
        cargaHoraria: Number(m[4]),
        matriculado: !!m[2],
      });
    }
  }

  const equivalencias: EquivalenciaSigaa[] = [];
  const inicioEq = texto.indexOf("Equivalências:");
  if (inicioEq >= 0) {
    const trecho = texto
      .slice(inicioEq)
      .split(/\nAtenção|\nPara verificar/)[0]!
      .replace(/\n(?!Cumpriu)/g, " ");
    for (const m of trecho.matchAll(
      /Cumpriu ([A-Z]{4}\d{4}) - (.+?) \((\d+)h\) através de (.+)/g,
    )) {
      const via = [...m[4]!.matchAll(/([A-Z]{4}\d{4}) - (.+?) \((\d+)h\)/g)].map((v) => ({
        codigo: v[1]!,
        nome: v[2]!.trim(),
      }));
      equivalencias.push({ cumpriu: m[1]!, nome: m[2]!.trim(), via });
    }
  }
  return { cabecalho, pendentes: [...pendentes.values()], equivalencias };
}

/**
 * Lê a tabela "Componentes Curriculares Cursados/Cursando" do PDF do SIGAA pela posição das colunas.
 * Cada linha da tabela é ancorada no código do componente; a situação é lida em ordem na sua coluna,
 * o que resolve situações quebradas em duas linhas ("REPROVADO" / "POR FALTAS").
 */
export function lerHistoricoSigaa(itens: ItemPdf[]): HistoricoLido {
  const tentativas: Tentativa[] = [];
  const avisos: string[] = [];
  const paginas = [...new Set(itens.map((i) => i.p))].sort((a, b) => a - b);
  for (const p of paginas) {
    // Localiza a tabela na página e a posição (x) das colunas CH, Nota e Situação pelo cabeçalho.
    const doc = itens.filter((i) => i.p === p);
    const ini = doc.find((i) => i.s.startsWith("Componentes Curriculares Cursados"));
    if (!ini) continue;
    const hdr = doc.find((i) => i.s.trim() === "Situação" && i.y > ini.y);
    const xCh = doc.find((i) => i.s.trim() === "CH" && hdr && Math.abs(i.y - hdr.y) < 6)?.x;
    const xNota = doc.find((i) => i.s.trim() === "Nota" && hdr && Math.abs(i.y - hdr.y) < 6)?.x;
    if (!hdr || xCh === undefined || xNota === undefined) {
      avisos.push(`Página ${p}: cabeçalho da tabela não reconhecido.`);
      continue;
    }
    const xSit = hdr.x - 12;
    // A tabela termina na legenda (ou no aviso de verificação) do rodapé.
    const fim = Math.min(
      ...doc
        .filter((i) => i.y > hdr.y && /^(Legenda:|Para verificar)/.test(i.s.trim()))
        .map((i) => i.y),
      Infinity,
    );
    const corpo = doc.filter((i) => i.y > hdr.y + 4 && i.y < fim - 1);
    // Cada componente começa numa linha com o código na coluna de códigos.
    const ancoras = corpo
      .filter((i) => ANCORA.test(i.s.trim()) && i.x > 75 && i.x < 125)
      .sort((a, b) => a.y - b.y);
    // Lê todas as situações da coluna em sequência; se a contagem bater com a de componentes,
    // a k-ésima situação pertence ao k-ésimo componente.
    const fluxo = agruparLinhas(corpo.filter((i) => i.x >= xSit))
      .map((l) => l.texto)
      .join(" ");
    const situacoes = [...fluxo.matchAll(RE_SITUACAO)].map((m) => m[0]);
    const emOrdem = situacoes.length === ancoras.length;
    if (!emOrdem)
      avisos.push(
        `Página ${p}: ${situacoes.length} situações para ${ancoras.length} componentes; usei a leitura por linha.`,
      );
    // Períodos letivos (ex.: 2024.1), na coluna da esquerda.
    const anos = corpo.filter((i) => /^\d{4}\.\d$/.test(i.s.trim()) && i.x < 70);
    // Para cada componente: a faixa vertical entre o anterior e o seguinte forma a sua linha.
    ancoras.forEach((a, k) => {
      const [, codigo, resto] = a.s.trim().match(ANCORA)!;
      if (codigo === "ENADE") return;
      const lo = k ? (ancoras[k - 1]!.y + a.y) / 2 : hdr.y + 4;
      const hi = k + 1 < ancoras.length ? (a.y + ancoras[k + 1]!.y) / 2 : fim;
      const linha = corpo.filter((i) => i.y >= lo && i.y < hi);
      // Nome: colunas entre o código e a CH, sem a lista de docentes e suas titulações.
      const nome = agruparLinhas(linha.filter((i) => i.x >= 120 && i.x < xCh - 5))
        .map((l) => l.texto.split("Docente(s):")[0]!.trim())
        .filter((t) => t && !TITULACAO.test(t))
        .join(" ");
      const situacaoTexto = emOrdem
        ? situacoes[k]!
        : agruparLinhas(linha.filter((i) => i.x >= xSit))
            .map((l) => l.texto)
            .join(" ");
      // Período letivo mais próximo na vertical (até 20 unidades de distância).
      const ano = anos.length
        ? anos.reduce((m, i) => (Math.abs(i.y - a.y) < Math.abs(m.y - a.y) ? i : m))
        : null;
      tentativas.push({
        periodoLetivo: ano && Math.abs(ano.y - a.y) < 20 ? ano.s.trim() : null,
        codigo: codigo!,
        nome: `${resto ?? ""} ${nome}`.replace(/\s+/g, " ").trim(),
        cargaHoraria: numero(
          linha.find((i) => i.x >= xCh - 5 && i.x < xCh + 15 && /^\d+$/.test(i.s.trim()))?.s.trim(),
        ),
        nota: numero(
          linha
            .find((i) => i.x >= xNota - 10 && i.x < xSit && /^\d+[.,]\d+$/.test(i.s.trim()))
            ?.s.trim(),
        ),
        situacao: situacaoTexto === "--" ? "desconhecida" : classificarSituacao(situacaoTexto),
        situacaoTexto,
        simbolo: linha
          .find((i) => SIMBOLOS.has(i.s.trim()) && i.x > 60 && i.x < a.x && Math.abs(i.y - a.y) < 8)
          ?.s.trim(),
      });
    });
  }
  // Depois da tabela: cabeçalho do curso, pendentes e equivalências.
  const secoes = lerSecoes(linhasDoPdf(itens));
  return { origem: "sigaa-pdf", ...secoes, tentativas, avisos };
}

/**
 * Leitura de reserva para texto (arquivo .txt/.csv ou PDF sem a tabela do SIGAA): uma tentativa por linha
 * que tenha código SIGAA ou nome inteiro do catálogo. Sem situação reconhecível, a tentativa fica "desconhecida".
 */
export function lerHistoricoTexto(texto: string, disciplinas: Disciplina[]): HistoricoLido {
  const linhas = texto
    .replace(/(\p{L})-\s*\n\s*(\p{L})/gu, "$1$2")
    .split(/\r?\n/)
    .map((l) => l.trim());
  const nomes = disciplinas
    .flatMap((d) => [d.nome, ...(d.nomesAlternativos ?? [])])
    .sort((a, b) => b.length - a.length);
  const tentativas: Tentativa[] = [];
  let secaoFinal = false;
  for (const l of linhas) {
    if (/Componentes Curriculares Obrigatórios Pendentes|^Equivalências:/.test(l))
      secaoFinal = true;
    if (secaoFinal || !l) continue;
    const sit = [...l.toUpperCase().matchAll(RE_SITUACAO)]
      .map((m) => m[0])
      .filter((s) => s !== "--");
    const cod = l.match(/(?<![A-Z])([A-Z]{4}\d{4})(?!\d)/);
    const periodoLetivo = l.match(/\b(\d{4}\.\d)\b/)?.[1] ?? null;
    let nome = "";
    if (cod) {
      nome = l
        .slice((cod.index ?? 0) + cod[0].length)
        .split(/\s\d/)[0]!
        .trim();
    } else {
      const alvo = ` ${normalizar(l)} `;
      nome = nomes.find((n) => alvo.includes(` ${normalizar(n)} `)) ?? "";
    }
    if (!cod && !nome) continue;
    const situacaoTexto = sit.at(-1) ?? "";
    tentativas.push({
      periodoLetivo,
      codigo: cod?.[1] ?? null,
      nome,
      cargaHoraria: null,
      nota: null,
      situacao: situacaoTexto ? classificarSituacao(situacaoTexto) : "desconhecida",
      situacaoTexto,
    });
  }
  return { origem: "texto", ...lerSecoes(linhas), tentativas, avisos: [] };
}

/** Lê o conteúdo extraído: tabela posicional do SIGAA quando houver; senão, leitura por linhas. */
export function lerHistorico(conteudo: ConteudoArquivo, disciplinas: Disciplina[]): HistoricoLido {
  if (conteudo.itens?.some((i) => i.s.startsWith("Componentes Curriculares Cursados"))) {
    const h = lerHistoricoSigaa(conteudo.itens);
    if (h.tentativas.length) return h;
  }
  const h = lerHistoricoTexto(conteudo.texto, disciplinas);
  if (conteudo.itens)
    h.avisos.push("Não encontrei a tabela padrão do SIGAA; li o arquivo linha a linha.");
  return h;
}

// ---------------------------------------------------------------------------------------------
// Identificação no catálogo e consolidação das tentativas
// ---------------------------------------------------------------------------------------------

/** Situação consolidada de uma disciplina, considerando todas as tentativas. */
export type SituacaoConsolidada =
  "aprovada" | "em_andamento" | "reprovada" | "pendente" | "indeterminada";

/** Como a tentativa foi ligada à disciplina: código SIGAA, nome (ou nome alternativo) e equivalência oficial. */
export type Evidencia = "codigo" | "nome" | "equivalencia";

/** Tentativa já ligada a uma disciplina do catálogo, com as evidências da ligação. */
export interface TentativaIdentificada extends Tentativa {
  evidencias: Evidencia[];
}

/** Uma disciplina do catálogo encontrada no histórico, com a situação consolidada e o motivo de dúvida. */
export interface DisciplinaNoHistorico {
  codigo: string;
  situacao: SituacaoConsolidada;
  tentativas: TentativaIdentificada[];
  motivo?: string | undefined;
  /** O próprio SIGAA lista a disciplina entre os obrigatórios pendentes. */
  pendenteNoSigaa: boolean;
}

/** Resultado final da leitura, entregue à conferência do passo 3. */
export interface ResultadoHistorico {
  origem: HistoricoLido["origem"];
  cabecalho: CabecalhoSigaa;
  disciplinas: DisciplinaNoHistorico[];
  /** Tentativas que não correspondem a nenhuma disciplina do catálogo (ex.: componentes de outros cursos). */
  foraDoCatalogo: Tentativa[];
  avisos: string[];
}

// Situações que cumprem a disciplina.
const APROVACAO: SituacaoSigaa[] = [
  "aprovado",
  "cumpriu",
  "dispensado",
  "aproveitado",
  "incorporado",
];
/**
 * Aproveitamento concedido pela coordenação (comum em mudança de curso): vale como aprovação mesmo
 * quando o componente de origem tem outro código, porque a própria universidade já fez a equivalência.
 */
const APROVEITAMENTO: SituacaoSigaa[] = ["aproveitado", "incorporado", "dispensado"];
// Situações de reprovação (por nota, por falta ou ambas).
const REPROVACAO: SituacaoSigaa[] = [
  "reprovado",
  "reprovado_nota",
  "reprovado_falta",
  "reprovado_media_falta",
];

/** Nome comparável: sem acentos, sem sufixos de departamento "(CT)" e sem o subtítulo das ofertas de Tópicos. */
export function nomeComparavel(nome: string): string {
  return normalizar(
    nome
      .replace(/\((CT|EE|CP|EQ|EC)\)/gi, " ")
      .replace(/^(TÓPICOS EM ENGENHARIA DA COMPUTAÇÃO I{1,2})\s+-\s+.*$/i, "$1"),
  );
}

/** Acrescenta um valor à lista de uma chave do mapa, sem repetir. */
function adicionar<K, V>(m: Map<K, V[]>, k: K, v: V) {
  const atual = m.get(k) ?? [];
  if (!atual.includes(v)) m.set(k, [...atual, v]);
}

/**
 * Relaciona cada tentativa com o catálogo por três verificações independentes (código SIGAA, nome e
 * equivalência) e consolida a situação de cada disciplina:
 * aprovada (há aprovação confirmada em qualquer tentativa) › em andamento (matrícula ativa) › reprovada
 * (só reprovações) › pendente. Fica "indeterminada" quando a única aprovação vem de componente com outro
 * código e sem equivalência registrada, quando a situação não é reconhecida, ou quando o SIGAA lista a
 * disciplina como pendente apesar de uma aprovação encontrada. Nenhuma aprovação é presumida.
 */
export function consolidarHistorico(
  h: HistoricoLido,
  disciplinas: Disciplina[],
): ResultadoHistorico {
  // Índices de busca: código SIGAA e nome → disciplina do catálogo; e o mesmo para as equivalências.
  const noCatalogo = new Set(disciplinas.map((d) => d.codigo));
  const porCodigo = new Map<string, string[]>();
  const porNome = new Map<string, string[]>();
  const eqPorCodigo = new Map<string, string[]>();
  const eqPorNome = new Map<string, string[]>();
  const comCodigo = new Set<string>();
  for (const d of disciplinas) {
    for (const c of d.codigosSigaa ?? []) {
      adicionar(porCodigo, c, d.codigo);
      comCodigo.add(d.codigo);
    }
    for (const n of [d.nome, ...(d.nomesAlternativos ?? [])])
      adicionar(porNome, nomeComparavel(n), d.codigo);
  }
  for (const e of EQUIVALENCIAS) {
    const cumpre = e.cumpre.filter((c) => noCatalogo.has(c));
    for (const c of e.codigosSigaa ?? []) cumpre.forEach((x) => adicionar(eqPorCodigo, c, x));
    for (const n of e.nomes ?? [])
      cumpre.forEach((x) => adicionar(eqPorNome, nomeComparavel(n), x));
  }
  // Equivalências registradas no próprio histórico: código cursado -> disciplinas que ele integraliza.
  const eqHistorico = new Map<string, string[]>();
  for (const e of h.equivalencias) {
    const alvos = [
      ...(porCodigo.get(e.cumpriu) ?? []),
      ...(eqPorCodigo.get(e.cumpriu) ?? []),
      ...(porNome.get(nomeComparavel(e.nome)) ?? []),
      ...(eqPorNome.get(nomeComparavel(e.nome)) ?? []),
    ];
    for (const v of e.via) {
      if (porCodigo.has(v.codigo)) continue; // já é o código oficial de uma disciplina do catálogo
      alvos.forEach((a) => adicionar(eqHistorico, v.codigo, a));
    }
  }

  // Liga cada tentativa às disciplinas do catálogo, anotando por quais evidências foi ligada.
  const porDisciplina = new Map<string, TentativaIdentificada[]>();
  const foraDoCatalogo: Tentativa[] = [];
  for (const t of h.tentativas) {
    const ev = new Map<string, Set<Evidencia>>();
    const marcar = (codigos: string[] | undefined, e: Evidencia) =>
      codigos?.forEach((c) => ev.set(c, (ev.get(c) ?? new Set()).add(e)));
    const n = nomeComparavel(t.nome);
    if (t.codigo) {
      marcar(porCodigo.get(t.codigo), "codigo");
      marcar(eqPorCodigo.get(t.codigo), "equivalencia");
      marcar(eqHistorico.get(t.codigo), "equivalencia");
    }
    marcar(eqPorNome.get(n), "equivalencia");
    // Nome igual não vale quando o código já pertence a outro componente (ex.: atividades do BICT x da engenharia).
    const dono = t.codigo ? porCodigo.get(t.codigo) : undefined;
    marcar(
      porNome.get(n)?.filter((c) => !dono || dono.includes(c)),
      "nome",
    );
    if (!ev.size) {
      foraDoCatalogo.push(t);
      continue;
    }
    for (const [c, e] of ev) adicionar(porDisciplina, c, { ...t, evidencias: [...e] });
  }

  // Disciplinas que o próprio SIGAA lista como pendentes.
  const pendentesSigaa = new Map<string, PendenteSigaa>();
  for (const p of h.pendentes) {
    for (const c of [...(porCodigo.get(p.codigo) ?? []), ...(eqPorCodigo.get(p.codigo) ?? [])])
      pendentesSigaa.set(c, p);
  }

  // Consolida a situação de cada disciplina, da regra mais forte para a mais fraca.
  const resultado: DisciplinaNoHistorico[] = [];
  for (const d of disciplinas) {
    const ts = (porDisciplina.get(d.codigo) ?? []).sort((a, b) =>
      (a.periodoLetivo ?? "").localeCompare(b.periodoLetivo ?? ""),
    );
    const pend = pendentesSigaa.get(d.codigo);
    if (!ts.length && !pend) continue;
    // Tentativa confirmada: ligada por código ou equivalência (ou sem código para comparar).
    // Ligada só pelo nome, a tentativa precisa de mais cuidado.
    const confirmada = (t: TentativaIdentificada) =>
      t.evidencias.includes("codigo") ||
      t.evidencias.includes("equivalencia") ||
      t.codigo === null ||
      !comCodigo.has(d.codigo);
    const conf = ts.filter(confirmada);
    const soNome = ts.filter((t) => !confirmada(t));
    const tem = (lista: TentativaIdentificada[], s: SituacaoSigaa[]) =>
      lista.some((t) => s.includes(t.situacao));
    let situacao: SituacaoConsolidada;
    let motivo: string | undefined;
    if (tem(conf, APROVACAO)) situacao = "aprovada";
    else if (tem(conf, ["matriculado"])) situacao = "em_andamento";
    else if (tem(soNome, APROVEITAMENTO)) {
      situacao = "aprovada";
      motivo =
        "Aproveitamento de estudos registrado no SIGAA (componente de origem com outro código).";
    } else if (tem(soNome, [...APROVACAO, "matriculado"])) {
      situacao = "indeterminada";
      motivo =
        "Aprovação ou matrícula em componente de outro código, sem equivalência registrada no histórico.";
    } else if (tem(conf, ["desconhecida"])) {
      situacao = "indeterminada";
      motivo = "O arquivo cita a disciplina, mas a situação não foi reconhecida.";
    } else if (tem(conf, REPROVACAO)) situacao = "reprovada";
    else situacao = "pendente";
    // O que o SIGAA diz sobre pendência e matrícula ajusta o resultado.
    if (pend && situacao === "aprovada") {
      situacao = "indeterminada";
      motivo = "Há aprovação no histórico, mas o SIGAA ainda lista a disciplina como pendente.";
    } else if (pend?.matriculado && situacao !== "em_andamento") {
      situacao = "em_andamento";
      motivo = "O SIGAA indica matrícula ativa nesta disciplina.";
    }
    resultado.push({ codigo: d.codigo, situacao, tentativas: ts, motivo, pendenteNoSigaa: !!pend });
  }
  // Quem já está matriculado numa engenharia concluiu o BICT: o TCC e as atividades complementares
  // do BICT contam como cumpridos, mesmo que o histórico da engenharia não os liste.
  if (matriculadoNaEngenharia(h.cabecalho)) {
    for (const codigo of CONCLUSAO_BICT) {
      if (!noCatalogo.has(codigo)) continue;
      const motivo =
        "Aluno já matriculado na engenharia: o BICT foi concluído, então este componente conta como cumprido.";
      const existente = resultado.find((r) => r.codigo === codigo);
      if (existente) {
        if (existente.situacao !== "aprovada")
          Object.assign(existente, { situacao: "aprovada", motivo, pendenteNoSigaa: false });
      } else
        resultado.push({
          codigo,
          situacao: "aprovada",
          tentativas: [],
          motivo,
          pendenteNoSigaa: false,
        });
    }
  }
  return {
    origem: h.origem,
    cabecalho: h.cabecalho,
    disciplinas: resultado,
    foraDoCatalogo,
    avisos: h.avisos,
  };
}

/** TCC e Atividades Acadêmicas Complementares do BICT. */
const CONCLUSAO_BICT = ["BC024", "BC025"];

/** O cabeçalho do SIGAA indica um curso de engenharia (2º ciclo), e não o BICT. */
export function matriculadoNaEngenharia(c: CabecalhoSigaa): boolean {
  return /\bENGENHARIA\b/i.test(c.curso ?? "");
}

/** Disciplinas do catálogo citadas no texto com situação conhecida (atalho para texto simples). */
export function casarHistorico(texto: string, disciplinas: Disciplina[]): string[] {
  return consolidarHistorico(lerHistoricoTexto(texto, disciplinas), disciplinas)
    .disciplinas.filter((d) => d.tentativas.length)
    .map((d) => d.codigo);
}

/** Tentativa guardada no planejamento (sem nome nem dados do arquivo). */
export interface TentativaResumo {
  periodoLetivo: string | null;
  codigo: string | null;
  situacao: SituacaoSigaa;
  nota: number | null;
}

/** Versão curta da tentativa, guardada no planejamento. */
export function resumirTentativa(t: Tentativa): TentativaResumo {
  return { periodoLetivo: t.periodoLetivo, codigo: t.codigo, situacao: t.situacao, nota: t.nota };
}

/** "2020.1 Reprovado → 2024.2 Aprovado" (cancelamentos aparecem, mas não contam como resultado). */
export function descreverTentativas(ts: TentativaResumo[]): string {
  return ts
    .map((t) => `${t.periodoLetivo ?? "s/ período"} ${SITUACAO_SIGAA_ROTULO[t.situacao]}`)
    .join(" → ");
}

/** Nome de cada situação consolidada, para a conferência. */
export const SITUACAO_CONSOLIDADA_ROTULO: Record<SituacaoConsolidada, string> = {
  aprovada: "Aprovada",
  em_andamento: "Em andamento",
  reprovada: "Reprovada",
  pendente: "Pendente",
  indeterminada: "A confirmar",
};
