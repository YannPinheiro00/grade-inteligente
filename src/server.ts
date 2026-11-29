/**
 * Ponto de entrada do servidor (SSR).
 *
 * Recebe cada requisição HTTP, repassa ao TanStack Start e, se a renderização no servidor
 * falhar, devolve a página de erro amigável em vez de um JSON genérico. Arquivo da base do
 * Lovable: só os comentários foram traduzidos.
 */
// Instala a captura de erros antes de tudo, para registrar falhas de qualquer camada.
import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";

/** Forma mínima do manipulador gerado pelo TanStack Start. */
type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

// Guarda a importação do manipulador para carregá-lo uma única vez.
let serverEntryPromise: Promise<ServerEntry> | undefined;

/** Carrega (sob demanda e só uma vez) o manipulador de requisições do TanStack Start. */
async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// O h3 transforma exceções dentro do manipulador numa resposta 500 comum, com corpo
// {"unhandled":true,"message":"HTTPError"}; um try/catch sozinho nunca as vê.
// Esta função detecta esse caso, registra o erro original e troca a resposta pela página de erro.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

/** Diz se o corpo da resposta é o JSON genérico que o h3 gera ao engolir uma exceção. */
function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

// A hospedagem já comprime todas as respostas na borda. Nunca comprima um corpo (gzip, brotli,
// CompressionStream) nem defina content-encoding aqui ou numa rota do servidor: o corpo seria
// codificado duas vezes e apareceria ilegível.
export default {
  /** Atende uma requisição; qualquer exceção vira a página de erro com status 500. */
  async fetch(request: Request, env: unknown, ctx: unknown) {
    try {
      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      return await normalizeCatastrophicSsrResponse(response);
    } catch (error) {
      console.error(error);
      return new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
  },
};
