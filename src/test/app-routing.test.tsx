/** Teste de rotas da aplicação. */
import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Teste de rotas: confere que o endereço / tem uma página própria (e não cai no 404).
// Só resolve as rotas, sem rodar loaders nem renderizar: loaders podem precisar de um servidor
// ou de rede que o teste não tem, e o jsdom nunca carrega as folhas de estilo que o React espera.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });
});
