# Grade Inteligente: protótipo em HTML

Esta pasta guarda a versão atual do protótipo, um único arquivo HTML com o motor de recomendação, o catálogo de disciplinas em JSON e a interface. A versão em React e TypeScript, na raiz do repositório, é a anterior.

| Caminho | O que é |
| --- | --- |
| `public/index.html` | O site. Abre direto no navegador, sem build nem dependências. |
| `wrangler.jsonc` | Publicação no Cloudflare Workers (gradeinteligente.yann-pinhero.workers.dev). |
| `testes/` | Suíte de 154 testes automáticos, executada no Chromium com o Playwright. |

O relatório da última execução está em [`docs/relatorio-testes-html`](../docs/relatorio-testes-html/relatorio-testes.md).

## Publicação

O site está em https://gradeinteligente.yann-pinhero.workers.dev/#/inicio. Para que cada mudança enviada à `main` seja publicada sozinha, o Worker precisa estar conectado a este repositório no painel do Cloudflare (Workers & Pages › gradeinteligente › Settings › Builds › Connect), com o diretório raiz `site` e o comando de deploy `npx wrangler deploy`. Sem essa conexão, o site só muda quando o arquivo é enviado de novo à mão.

## Testes

Na raiz do repositório:

```sh
npm i -D playwright && npx playwright install chromium
node site/testes/executar.js
node site/testes/gerar-relatorio.js docs/relatorio-testes-html
```
