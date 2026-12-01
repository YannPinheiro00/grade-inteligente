# Histórico de commits

O que cada commit do projeto mudou, em ordem cronológica.

Os commits já publicados não podem ter a mensagem reescrita. Reescrever exigiria um force push, e o
projeto é sincronizado com o Lovable (ver AGENTS.md), onde isso apagaria o histórico. Por isso, as
descrições ficam neste arquivo. A partir daqui, toda mensagem de commit é escrita em português e traz
um texto explicando a que o commit se refere.

Para ver o conteúdo de um commit: `git show <código>`.

## 1. Base do projeto no Lovable (18 a 26/11/2026)

| Data       | Commit    | Autor         | A que o commit se refere                                                                                                            |
| ---------- | --------- | ------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| 18/11/2026 | `08b3de5` | Lovable       | Modelo inicial do Lovable (TanStack Start, React, Tailwind e componentes de interface do shadcn). Ainda sem nada do planejador.     |
| 21/11/2026 | `b494c27` | Lovable (bot) | Primeira versão da tela: formulário do aluno e sugestão de grade do BICT, com o primeiro motor de sugestão e testes.                |
| 21/11/2026 | `eb71e3b` | Lovable (bot) | Previsão de formatura e contagem das disciplinas que faltam por área (cálculo, física, química, demais).                            |
| 21/11/2026 | `d688215` | Lovable (bot) | Catálogo de disciplinas tirado dos PPCs do BICT e da Engenharia da Computação (`catalogo-ppc.ts`) e regras do projeto no AGENTS.md. |
| 21/11/2026 | `5c915dd` | Lovable (bot) | Arquivo de objetivos do projeto no Lovable (north-star). Mesma mensagem do commit anterior.                                         |
| 21/11/2026 | `942dbd3` | Lovable (bot) | Planejamento (roadmap) da importação do histórico. Só documentação.                                                                 |
| 22/11/2026 | `5d4f88c` | Lovable (bot) | Regras da UFMA: limite de 26 créditos por semestre e número de aulas que cabem em cada turno.                                       |
| 22/11/2026 | `11be43d` | Lovable (bot) | Lista de disciplinas ordenada por período e, dentro do período, por nome.                                                           |
| 22/11/2026 | `8304cde` | Lovable (bot) | Campo para anexar o histórico escolar e a primeira leitura do arquivo (`historico.ts`).                                             |
| 22/11/2026 | `bea1be5` | Lovable (bot) | Regra de turnos e duração do BICT (matutino em 6 semestres, noturno em 7) registrada no AGENTS.md.                                  |
| 26/11/2026 | `0c91b35` | Lovable (bot) | Primeira trilha visual (fluxograma) da Engenharia da Computação, com animação das bases e turno do BICT.                            |
| 26/11/2026 | `89e5f56` | Lovable       | README inicial do projeto.                                                                                                          |

## 2. Motor, histórico e fluxograma da Computação (26 a 28/11/2026)

| Data       | Commit    | Autor          | A que o commit se refere                                                                                                                                                                         |
| ---------- | --------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 26/11/2026 | `a52c33d` | YannPinheiro00 | Correção do motor de sugestão e da leitura do histórico. A página foi dividida em componentes (`planejamento/`) e o estado foi para o hook `use-planejamento`. Também ajustou a tela no celular. |
| 26/11/2026 | `31fac8d` | YannPinheiro00 | Formatação automática do Prettier em todo o código, sem mudança de comportamento.                                                                                                                |
| 26/11/2026 | `2292dc7` | YannPinheiro00 | Período atual passa a ser opcional (estimado pelo histórico) e entra o limite de disciplinas pesadas por semestre.                                                                               |
| 26/11/2026 | `6e52157` | YannPinheiro00 | PPCs em PDF (BICT e Computação) e três históricos do SIGAA anonimizados, usados nos testes.                                                                                                      |
| 26/11/2026 | `cfbed95` | YannPinheiro00 | Leitura de todas as tentativas de cada disciplina no histórico, ligadas ao catálogo por código, nome e equivalência.                                                                             |
| 26/11/2026 | `1ba5f05` | YannPinheiro00 | Fluxograma refeito pela trilha formativa oficial do curso. O TCC passa a ser único, no BICT.                                                                                                     |
| 26/11/2026 | `3ac1a53` | YannPinheiro00 | Matriz do turno noturno e fluxograma inteiro na tela, sem rolagem lateral.                                                                                                                       |
| 26/11/2026 | `318b31a` | YannPinheiro00 | Desenho Computacional no 2º período do noturno; Química Orgânica passa a ser eletiva.                                                                                                            |
| 26/11/2026 | `1e72401` | YannPinheiro00 | Disciplinas classificadas pelas cores da legenda da trilha formativa.                                                                                                                            |
| 26/11/2026 | `88dd799` | YannPinheiro00 | Fluxograma horizontal que se ajusta à largura da tela, legenda da trilha e vagas Optativa I, II e III.                                                                                           |
| 26/11/2026 | `ddb8112` | YannPinheiro00 | Página reorganizada: fluxograma logo após a importação do histórico e lista completa depois da sugestão.                                                                                         |
| 26/11/2026 | `dd8b67d` | YannPinheiro00 | Lista completa de disciplinas recolhível, com sublistas do BICT e da engenharia.                                                                                                                 |
| 26/11/2026 | `01e5d95` | YannPinheiro00 | Passo 4 (disponibilidade) logo depois do histórico, antes do fluxograma.                                                                                                                         |
| 26/11/2026 | `2088839` | YannPinheiro00 | O aluno informa se há turma no turno sugerido; sem turma, a recomendação é refeita.                                                                                                              |
| 27/11/2026 | `d1fa089` | YannPinheiro00 | Remover o histórico ou usar "Limpar tudo" também apaga as sugestões.                                                                                                                             |
| 27/11/2026 | `9d73472` | YannPinheiro00 | Cores acessíveis no fluxograma: sugerida em índigo, setas em grafite e ícone para cada situação.                                                                                                 |
| 27/11/2026 | `7337b89` | YannPinheiro00 | A página começa sem sugestões; "Limpar" volta ao início mantendo o turno; o planejamento fica salvo só na aba aberta.                                                                            |
| 27/11/2026 | `01c6d84` | YannPinheiro00 | Aproveitamento de estudos (inclusive de outro curso) conta como aprovação.                                                                                                                       |
| 27/11/2026 | `dc2dafb` | YannPinheiro00 | Disponibilidade vira preferência a partir do 2º período, sem passar dos limites de créditos e horários da UFMA.                                                                                  |
| 27/11/2026 | `0b61028` | YannPinheiro00 | Sugestões só nos turnos livres do aluno; o turno previsto no PPC vira preferência.                                                                                                               |
| 27/11/2026 | `4841cbc` | YannPinheiro00 | Seletor de oferta com duas opções: "tem turma" ou "sem turma" no horário do aluno.                                                                                                               |
| 27/11/2026 | `8cf4bbe` | YannPinheiro00 | Dificuldade revisada disciplina por disciplina, em leve, moderada e pesada (`dificuldade.ts`).                                                                                                   |
| 27/11/2026 | `58822da` | YannPinheiro00 | Ajuste de dificuldade: Cálculo Numérico pesada, Eletrônica Aplicada moderada.                                                                                                                    |
| 27/11/2026 | `08ff033` | YannPinheiro00 | Ajuste de dificuldade: mecânicas moderadas, Álgebra Linear pesada.                                                                                                                               |
| 27/11/2026 | `0b305eb` | YannPinheiro00 | Ajuste de dificuldade: Fenômenos Eletromagnéticos moderada.                                                                                                                                      |
| 27/11/2026 | `1c29bf9` | YannPinheiro00 | Critério único de dificuldade: matemática pesada; física e química moderadas.                                                                                                                    |
| 27/11/2026 | `0bcb0ab` | YannPinheiro00 | Ajuste de dificuldade: Computação Gráfica e Processamento de Imagens pesadas.                                                                                                                    |
| 27/11/2026 | `f871156` | YannPinheiro00 | Texto da tela que explica a classificação de dificuldade.                                                                                                                                        |
| 28/11/2026 | `7e6d638` | YannPinheiro00 | A sugestão é sempre para o período seguinte, sem mostrar o período estimado, e começa pelas pendências mais antigas.                                                                             |
| 28/11/2026 | `0dc78c4` | YannPinheiro00 | Reprovadas aparecem como "a cursar", mas mantêm prioridade na sugestão.                                                                                                                          |
| 28/11/2026 | `083374e` | YannPinheiro00 | Reprovação sobe a dificuldade só até moderada, para não tirar a disciplina da sugestão pelo limite de pesadas.                                                                                   |
| 28/11/2026 | `3704c77` | YannPinheiro00 | Situação "a confirmar" com ícone e observação; TCC e atividades do BICT contam como cumpridos para quem já está na engenharia.                                                                   |
| 28/11/2026 | `e613e70` | YannPinheiro00 | Ramos de aprofundamento para as Optativas I, II e III, sugeridos só quando o aluno escolhe um.                                                                                                   |
| 28/11/2026 | `f338213` | YannPinheiro00 | Campo do ramo de aprofundamento logo abaixo da escolha da engenharia, ativo só na Computação.                                                                                                    |
| 28/11/2026 | `ac4914e` | YannPinheiro00 | O campo do ramo só aparece quando a engenharia é a Computação.                                                                                                                                   |
| 28/11/2026 | `66fcffd` | YannPinheiro00 | O fluxograma mostra as optativas do ramo no lugar de Optativa I, II e III.                                                                                                                       |

## 3. Novas engenharias e percursos (29/11/2026)

| Data       | Commit    | Autor          | A que o commit se refere                                                                                                                                                         |
| ---------- | --------- | -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 29/11/2026 | `8055066` | YannPinheiro00 | Engenharia de Transportes: catálogo, trilha visual e 2º ciclo de 1.390 h pelo PPC.                                                                                               |
| 29/11/2026 | `f1ba7c4` | YannPinheiro00 | Transportes: Resistência dos Materiais vira disciplina própria, separada de Mecânica dos Sólidos.                                                                                |
| 29/11/2026 | `49bbef5` | YannPinheiro00 | Núcleo do 5º e 6º períodos com o termo do PPC da Computação: "Núcleo Tecnológico (subnúcleo da engenharia)".                                                                     |
| 29/11/2026 | `29d16ac` | YannPinheiro00 | Transportes: opções para Optativa I, II e III pela Tab. 08 do PPC e faixa única "BICT + Núcleo Tecnológico" no 5º e 6º períodos.                                                 |
| 29/11/2026 | `c429ef9` | YannPinheiro00 | Ramos de aprofundamento sem ordem de importância, com os grupos da Pesquisa Salarial de Programadores 2026.                                                                      |
| 29/11/2026 | `6e80fcb` | YannPinheiro00 | Tentativa de tornar Fundamentos de Química Orgânica e Biotecnologia obrigatória para a Computação. Desfeita em `021d9d3`.                                                        |
| 29/11/2026 | `0a7c50b` | YannPinheiro00 | Teste corrigido: total da Computação em 3.940 h, com Química Orgânica e Biotecnologia como eletiva, como no PPC do BICT.                                                         |
| 29/11/2026 | `021d9d3` | YannPinheiro00 | Desfaz `6e80fcb`: a disciplina é eletiva no PPC do BICT.                                                                                                                         |
| 29/11/2026 | `d09851d` | YannPinheiro00 | Engenharia Aeroespacial: catálogo, trilha visual e 3.880 h pelo PPC, cruzado com o Fluxo BICT.                                                                                   |
| 29/11/2026 | `fe01f10` | YannPinheiro00 | Aeroespacial, noturno: períodos redistribuídos entre 270 h e 330 h.                                                                                                              |
| 29/11/2026 | `f3acfcf` | YannPinheiro00 | Aeroespacial, noturno: 6º e 7º períodos com 5 disciplinas e uma pesada por período no bloco BICT + Núcleo Tecnológico.                                                           |
| 29/11/2026 | `c6a302d` | YannPinheiro00 | Aeroespacial, noturno: Governança e Cidadania no 4º período e Mecânica Orbital no 5º.                                                                                            |
| 29/11/2026 | `3e86189` | YannPinheiro00 | Aeroespacial, noturno: Introdução à Mecânica Orbital no 6º período.                                                                                                              |
| 29/11/2026 | `e289d1b` | YannPinheiro00 | Introdução à Mecânica Orbital classificada como pesada.                                                                                                                          |
| 29/11/2026 | `df8fc33` | YannPinheiro00 | Teste do noturno da Aeroespacial: o 6º período tem duas pesadas (Sinais e Sistemas e Mecânica Orbital).                                                                          |
| 29/11/2026 | `12a11a1` | YannPinheiro00 | Percursos: saem Elétrica e Produção; entram Ambiental e Sanitária e a opção de concluir só o BICT (formação generalista).                                                        |
| 29/11/2026 | `a937c12` | YannPinheiro00 | Nome do curso corrigido para "Engenharia da Computação".                                                                                                                         |
| 29/11/2026 | `3628232` | YannPinheiro00 | Refinamentos: regras de cada percurso como dados (`REGRAS_ENGENHARIAS`), noturno da Computação e de Transportes balanceado, aviso de planejamento parcial e testes de interface. |
| 29/11/2026 | `ff1309b` | YannPinheiro00 | Engenharias sem PPC e formação generalista: núcleo comum mais as três formativas comuns às engenharias.                                                                          |
| 29/11/2026 | `cfdebda` | YannPinheiro00 | Fluxograma para todos os percursos, inclusive Civil, Mecânica, Ambiental e Sanitária e "só concluir o BICT".                                                                     |

## 4. Documentação do código (29/11/2026)

O commit que acrescentou este arquivo também comentou, em português, o que cada parte do código faz.
Ele não mudou o comportamento: comparando o código compilado sem comentários, antes e depois, todos os
arquivos são idênticos. Os comentários em inglês herdados do modelo do Lovable foram traduzidos.
Os componentes de interface do shadcn (`src/components/ui/`) e o arquivo gerado `src/routeTree.gen.ts`
ficaram como estão: são de bibliotecas ou gerados automaticamente.

## 5. Versão em HTML, testes e novo nome (01/12/2026)

Nesta data o repositório passou a se chamar `grade-inteligente`, e o projeto, Grade Inteligente - BICT. O
nome antigo (`degree-path-compass`) continua nas mensagens dos commits já publicados, que não são
reescritas pelo motivo explicado no início deste arquivo; nos arquivos, ele foi trocado.

| Data       | Commit    | A que o commit se refere                                                                                                   |
| ---------- | --------- | -------------------------------------------------------------------------------------------------------------------------- |
| 01/12/2026 | `a26023a` | Protótipo em HTML (`site/public/index.html`) com as correções do período estimado e da barra de Optativas, e a nova suíte de 150 testes. |
| 01/12/2026 | `2e1bee9` | Novo nome: README com o título Grade Inteligente - BICT e o link do site publicado; nova chave do armazenamento da aba.          |
| 01/12/2026 | `8531095` | Diagrama: níveis de apoio à decisão no Fluxo BICT e no protótipo.                                                           |
| 01/12/2026 | `739f252` | Diagrama: fluxograma do algoritmo de recomendação.                                                                          |
| 01/12/2026 | `4c677cd` | Diagrama: etapas da leitura do histórico.                                                                                   |
| 01/12/2026 | `0b91c01` | Diagrama: arquitetura em camadas do framework.                                                                              |
| 01/12/2026 | `8748f41` | Diagrama: infraestrutura, do repositório ao navegador do aluno.                                                             |
