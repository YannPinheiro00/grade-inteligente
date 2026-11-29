/**
 * Configuração do TanStack Start: middlewares que rodam no servidor a cada requisição.
 * Arquivo da base do Lovable: só os comentários foram traduzidos.
 */
import { createStart, createCsrfMiddleware, createMiddleware } from "@tanstack/react-start";

import { renderErrorPage } from "./lib/error-page";

// Middleware de erros: uma exceção inesperada vira a página de erro (status 500).
// Erros que já trazem um código HTTP (statusCode) seguem adiante sem alteração.
const errorMiddleware = createMiddleware().server(async ({ next }) => {
  try {
    return await next();
  } catch (error) {
    if (error != null && typeof error === "object" && "statusCode" in error) {
      throw error;
    }
    console.error(error);
    return new Response(renderErrorPage(), {
      status: 500,
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  }
});

// O Start instala esta proteção sozinho quando src/start.ts não existe; ao criar o arquivo,
// ela deixa de ser automática. Por isso é adicionada aqui, para manter as funções do servidor
// protegidas contra requisições de outros sites (CSRF).
const csrfMiddleware = createCsrfMiddleware({
  filter: (ctx) => ctx.handlerType === "serverFn",
});

// requestMiddleware roda em toda requisição; functionMiddleware, só nas funções do servidor, onde
// o contexto enviado pelo cliente não é validado. Acrescente itens a essas listas, nunca as
// substitua. Ativar o Lovable Cloud acrescenta functionMiddleware: [attachSupabaseAuth], o token
// exigido pelas funções com requireSupabaseAuth. Só o adicione à mão se o Lovable Cloud ou um
// projeto Supabase próprio estiver conectado, se nenhum middleware daqui definir Authorization e
// se o projeto não o tiver substituído de propósito.
export const startInstance = createStart(() => ({
  requestMiddleware: [errorMiddleware, csrfMiddleware],
}));
