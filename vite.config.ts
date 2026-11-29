// Configuração do Vite (servidor de desenvolvimento e build), fornecida pelo Lovable.
// O @lovable.dev/vite-tanstack-config já inclui os itens abaixo; NÃO os adicione à mão, ou a
// aplicação quebra com plugins duplicados:
//   - TanStack devtools (só em desenvolvimento, primeiro), tanstackStart, viteReact, tailwindcss,
//     tsConfigPaths, nitro (só no build, com Cloudflare como destino padrão), injeção das
//     variáveis VITE_*, o atalho @, deduplicação de React/TanStack, plugins de log de erros e
//     detecção do ambiente de sandbox (porta/host/strictPort).
// Nunca defina ssr.external ou resolve.external: o Worker não resolve módulos em execução, e o
// build falha. Nunca adicione compressão (compressPublicAssets, vite-plugin-compression): a
// hospedagem já comprime na borda.
// Configurações extras podem ser passadas em defineConfig({ vite: { ... }, etc... }), se preciso.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  tanstackStart: {
    // Usa src/server.ts (o tratamento de erros do SSR) como entrada do servidor do TanStack Start.
    // O nitro/vite faz o build a partir daqui.
    server: { entry: "server" },
  },
});
