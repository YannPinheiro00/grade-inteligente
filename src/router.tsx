/**
 * Criação do roteador da aplicação (TanStack Router), usado no servidor e no navegador.
 */
import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

/** Monta o roteador com a árvore de rotas gerada e um cliente de consultas próprio. */
export const getRouter = () => {
  // Um cliente por requisição: um QueryClient no nível do módulo vazaria dados em cache entre
  // requisições renderizadas no servidor.
  const queryClient = new QueryClient();

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    // Deixa o React Query decidir quando os dados envelhecem; o cache se configura no
    // QueryClient, não no roteador.
    defaultPreloadStaleTime: 0,
  });

  return router;
};
