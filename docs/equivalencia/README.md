# Verificação de equivalência entre versões

Nesta pasta estão os scripts e os resultados das comparações entre versões do código citadas no TCC (seções 3.4.2 e 5.4). Em cada comparação, as duas versões rodam lado a lado com os mesmos dados, no motor e na interface. Os resultados precisam coincidir, ou a diferença precisa ser explicada por uma mudança feita de propósito.

As comparações foram executadas em 14/12/2026.

## Quais versões foram comparadas

| Comparação | Versão anterior | Versão nova | Por quê |
| --- | --- | --- | --- |
| React, equivalência | `5da1103` (29/11/2026) | `83b78ff` (29/11/2026), "Funções repetidas unificadas em um só lugar" | Única reorganização do motor sem intenção de mudar o comportamento |
| HTML, equivalência | `d3bcbb6`, a `main` (o `index.html` é o do commit `160081a`, de 02/12/2026) | `74534e6` (13/12/2026), PR 12, verificação de aciclicidade | Único commit do HTML sem mudança de comportamento: só acrescenta a função `ordemTopologica` |
| HTML, evolução | `00583b8` (01/12/2026), primeira versão do HTML | `d3bcbb6`, a `main` | Registra as diferenças trazidas pelas mudanças intencionais feitas entre as duas |

**Não houve refatoração pura do HTML.** Todos os commits entre `00583b8` e a `main` mudam textos, regras ou telas de propósito.

**A passagem do React para o HTML não é uma equivalência.** O código foi reescrito e recebeu correções. Essa passagem foi validada pela suíte de testes, que foi portada da versão anterior (ver `docs/relatorio-testes-html`).

## Resultados

### React: `5da1103` × `83b78ff`

| O que foi comparado | Resultado | Arquivo |
| --- | --- | --- |
| Motor: 25 funções, 228 disciplinas, 7 percursos × 2 turnos e 10.000 perfis gerados ao acaso | 95.190 comparações, **0 diferenças** e 0 erros | `react/resultado-motor.json` |
| Interface: 70 situações (7 percursos × 2 turnos × 5 momentos de uso) em 2 larguras (1.366 px e 390 px) | 140 telas, **texto e imagem idênticos em todas**. Em 134, já na primeira captura; nas outras 6, só na recaptura | `react/resultado-interface.json` |
| Testes em Vitest | 129 de 129 aprovados nas duas versões | — |

### HTML: `d3bcbb6` (`main`) × `74534e6` (PR 12)

| O que foi comparado | Resultado | Arquivo |
| --- | --- | --- |
| Motor: 20 funções, 7 percursos × 2 turnos e 10.000 perfis | 124.090 comparações, **0 diferenças** e 0 erros | `html/resultado-motor-main-x-pr12.json` |
| Interface: 70 situações × 2 larguras × 4 áreas (Grade, Trilha, Progresso e Perfil) | 560 telas, **texto e imagem idênticos em todas**. Em 540, já na primeira captura; nas outras 20, só na recaptura | `html/resultado-interface-main-x-pr12.json` |

### HTML: `00583b8` × `d3bcbb6` (diferenças esperadas)

| O que foi comparado | Resultado | Arquivo |
| --- | --- | --- |
| Motor | 3.749 de 124.090 comparações diferem: `motor` 1.250, `planoAteFormatura` 417, `dificuldade` 416 e `calcularVisao` 1.666 | `html/resultado-motor-00583b8-x-main.json` |
| Motor, controle: `00583b8` com as duas mudanças de regra aplicadas (`9e45fad` e `7fe645b`) | **0 diferenças**, ou seja, não há outra mudança de comportamento | `html/resultado-motor-controle-regras-aplicadas.json` |
| Motor, controle: `00583b8` só com os textos de `9e45fad` | 834 diferenças, todas efeito de Redes de Computadores passar a Difícil | `html/resultado-motor-controle-so-textos.json` |
| Interface: 560 telas | Texto diferente em 418 telas, todas por mudanças intencionais (lista abaixo) | `html/resultado-interface-00583b8-x-main.json` |

As diferenças de interface entre `00583b8` e a `main` vêm destas mudanças:

- **`9e45fad`:** os níveis "Leve, Moderada e Pesada" passam a "Fácil, Intermediária e Difícil", e "pesadas" passa a "difíceis".
- **`99e004b`:** as telas ganham a caixa "Como classificamos a dificuldade desta disciplina?".
- **`160081a`:** o botão "Animar pré-requisitos" passa a "Animar bases aconselhadas".
- **`7fe645b`:** Redes de Computadores passa a Difícil. Em 12 telas de Progresso da Engenharia da Computação, o plano até a formatura foi redistribuído por causa disso.

### Diferenças de alguns pixels

O Chromium às vezes renderiza a mesma página com alguns pixels diferentes de uma abertura para outra, mesmo na mesma versão. Por isso, quando duas imagens diferem, cada versão é capturada de novo, até 3 vezes no total. A tela conta como idêntica se alguma captura de uma versão for igual, pixel a pixel, a alguma captura da outra. O texto é comparado sempre na primeira captura.

## Como repetir

Os comandos abaixo rodam na raiz do repositório, depois de `npm install` e de `npm run test:navegador`.

### HTML

```bash
bash docs/equivalencia/html/preparar.sh          # extrai as versões e gera os controles em html/versoes
V=docs/equivalencia/html/versoes
node docs/equivalencia/html/comparar-motor.mjs $V/d3bcbb6/index.html $V/74534e6/index.html 10000 /tmp/motor.json
node docs/equivalencia/html/comparar-motor.mjs $V/00583b8/index.html $V/d3bcbb6/index.html 10000 /tmp/motor-evolucao.json
node docs/equivalencia/html/comparar-motor.mjs $V/00583b8-regras-aplicadas/index.html $V/d3bcbb6/index.html 10000 /tmp/motor-controle.json
python3 -m http.server 5400 --bind 127.0.0.1 --directory $V &   # a interface precisa de http, por causa do armazenamento da aba
node docs/equivalencia/html/comparar-interface.mjs http://127.0.0.1:5400/d3bcbb6/index.html http://127.0.0.1:5400/74534e6/index.html /tmp/interface.json /tmp/capturas
```

### React

```bash
bash docs/equivalencia/react/preparar.sh         # cria as duas versões em /tmp/equivalencia-react e os módulos do motor
node docs/equivalencia/react/comparar-motor.mjs 10000 > /tmp/motor-react.json
# Em dois terminais, um para cada versão (cada pasta precisa do próprio npm install):
#   cd /tmp/equivalencia-react/5da1103 && npx vite dev --host 127.0.0.1 --port 5301
#   cd /tmp/equivalencia-react/83b78ff && npx vite dev --host 127.0.0.1 --port 5302
URL_ANTES=http://127.0.0.1:5301/ URL_DEPOIS=http://127.0.0.1:5302/ node docs/equivalencia/react/comparar-interface.mjs
```

A versão em React guarda o plano no armazenamento da aba (`sessionStorage`). O script grava o estado de cada situação antes de a página abrir e ignora as gravações do próprio app nessa chave. Sem isso, o modo de desenvolvimento do React gravaria o estado padrão por cima, e todas as telas sairiam iguais.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `react/preparar.sh` | Cria as duas versões do React e gera os módulos do motor |
| `react/comparar-motor.mjs` | Compara as funções do motor no Node |
| `react/comparar-interface.mjs` | Compara as telas no Chromium (Playwright) |
| `html/preparar.sh` | Extrai as três versões do `index.html` e gera os controles |
| `html/gerar-controles.mjs` | Aplica à primeira versão só as linhas das mudanças de regra |
| `html/motor-pagina.js` | Roda dentro do site e chama as funções do próprio site |
| `html/comparar-motor.mjs` | Abre as duas versões e compara as saídas de `motor-pagina.js` |
| `html/comparar-interface.mjs` | Compara as telas no Chromium (Playwright) |
| `*/resultado-*.json` | Resultados das execuções de 14/12/2026 |
