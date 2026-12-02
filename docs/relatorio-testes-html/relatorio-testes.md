# Testes automáticos do protótipo em HTML (Grade Inteligente)

**Arquivo testado:** `site/public/index.html` (versão de 01/12/2026, um único arquivo com o motor, os dados em JSON e a interface)
**Ambiente:** Chromium 158.0.8127.36 controlado pelo Playwright, Node.js v22.23.5
**Comando:** `npm run test:site` (ou `node site/testes/executar.js`, na raiz do repositório)
**Data da execução:** 02/12/2026, 11:49
**Resultado:** **154 de 154 testes aprovados, 0 falhas** (duração ≈ 19,6 s)

## Por que a suíte foi refeita

A suíte anterior (136 testes em Vitest) testava a versão do repositório, escrita em TypeScript e React. O protótipo atual é um único arquivo HTML, com outro código: as funções do motor, a leitura do histórico e a interface foram reescritas. Por isso os testes antigos não podiam ser simplesmente reaproveitados.

A nova suíte roda o próprio `index.html` num navegador real (Chromium) e chama as funções do site, sem reimplementar nada do motor. Ela tem três partes:

| Arquivo | O que testa | Testes | Aprovados |
| --- | --- | ---: | ---: |
| `motor.test.js` | Motor da grade, catálogo dos PPCs, regras de cada percurso, dificuldade, ramos e previsão | 96 | 96 |
| `historico.test.js` | Leitura do histórico do SIGAA (PDF por coluna e texto), com quatro históricos reais anonimizados | 32 | 32 |
| `interface.test.js` | Rotas, configuração, fluxograma, grade, progresso, critérios de dificuldade, armazenamento, rede, desfazer e importação do histórico | 26 | 26 |
| **Total** | | **154** | **154** |

Os casos da suíte antiga foram portados um a um, com as mesmas expectativas sempre que a regra continua a mesma. Os testes de interface, que antes renderizavam componentes React isolados, agora abrem o site numa aba nova e navegam pelas rotas. Foram acrescentados casos para o que só existe nesta versão: horário do SIGAA (conflito), validação do estado salvo, armazenamento só na aba, ausência de envio de dados, pilha de desfazer e importação completa do histórico pela tela.

## Defeitos encontrados e corrigidos

A primeira execução, sobre o `index.html` original, teve 147 de 150 testes aprovados. As 3 falhas não eram erros dos testes: apontavam dois defeitos reais da versão em HTML, que a versão do repositório não tinha. Os dois foram corrigidos no `index.html` em 01/12/2026, e a suíte foi executada de novo, com o resultado acima.

### Defeito 1: estima o período pelo que já foi cursado

- **Mensagem na 1ª execução:** `com o 1º ao 4º aprovados, a sugestão deve ser para o 5º período: esperado 5, obtido 6`
- **Causa:** Quando o aluno não informa o período, o site usa o período estimado (`estimarPeriodo`) como se fosse o período informado e sugere para o seguinte (`alvo = ref + 1`). Mas a estimativa já é o próximo período a cursar: com o 1º ao 4º aprovados, ela dá 5, e a grade sai para o 6º, com as disciplinas do 5º marcadas como "Atrasada". Com o 5º em andamento, a grade sai para o 7º, porque as disciplinas em andamento contam como feitas na estimativa.
- **Efeito para o aluno:** Só afeta quem escolhe "Não sei" na etapa 2. Quem informa o período recebe a sugestão certa.
- **Correção aplicada:** nova função `periodoReferencia`: sem o período informado, o motor parte do último período concluído (`estimado − 1`), e a sugestão sai para o período estimado. O texto "você está por volta do Xº período" continua usando a estimativa.

### Defeito 2: sem histórico, a Computação mostra as 3 optativas que faltam

- **Mensagem na 1ª execução:** `esperado [0,3], obtido [0,6] (e [1,3] contra [1,6] com uma optativa aprovada)`
- **Causa:** Na área Progresso, a barra "Optativas" junta as vagas Optativa I, II e III com as formativas que são eletivas no BICT mas obrigatórias para a engenharia, porque estas trazem `categoriaProgresso: "optativa"` no catálogo. Na Computação entram Físico-química Fundamental, Laboratório de Programação e Algoritmos e Estruturas de Dados I; na Aeroespacial, Fenômenos Térmicos, Laboratório de Programação e Direito Administrativo.
- **Efeito para o aluno:** A barra mostra 6 optativas em vez de 3, e essas três obrigatórias somem de "Demais da trilha". O total de créditos e a previsão de formatura não mudam.
- **Correção aplicada:** em `progresso`, só as vagas (`vagaOptativa`) contam como "Optativas"; as disciplinas obrigatórias no percurso cuja categoria no catálogo é "optativa" passam a contar em "Demais da trilha".

## Diferenças de comportamento em relação à versão do repositório

Estas diferenças não são falhas, e os testes foram ajustados para a regra desta versão:

- **Motivo da dificuldade:** a reprovação anterior só aparece no motivo quando sobe a disciplina de fácil para intermediária ("você já teve reprovação nela"). Numa disciplina que já era intermediária ou difícil, o nível não muda e o motivo continua o da classificação. Na versão do repositório, o motivo sempre citava a reprovação.
- **Vagas de optativa:** uma optativa aprovada preenche a primeira vaga livre, e a vaga marcada à mão é respeitada. Com o ramo de IA e Mineração de Dados e Aplicações na Engenharia (CO010) já aprovada, ela ocupa a Optativa I, e o motor sugere as outras duas do ramo nas vagas II e III.
- **Títulos das áreas:** a interface usa "Sua grade sugerida", "Seu progresso" etc., e os testes de rota procuram o nome da área sem depender da frase exata.
- **Fluxograma sem 2º ciclo:** Civil e a formação generalista mostram seis colunas no noturno, como na versão anterior.

## O que a suíte não cobre

- O aspecto visual (cores, tamanhos, layout em celular) e a acessibilidade com leitor de tela, que foram conferidos nas capturas e à mão.
- A leitura de PDFs pelo pdf.js: nos testes, o conteúdo do PDF vem das quatro fixtures já extraídas (as mesmas da suíte anterior), e a extração em si depende da biblioteca externa.
- A oferta real de turmas, que o site não consulta.

## Resultado de cada teste

### motor.test.js

| | Grupo | Teste | Tempo |
| --- | --- | --- | ---: |
| ✅ | Motor da grade | prioriza disciplinas reprovadas | 11 ms |
| ✅ | Motor da grade | não transforma conhecimentos aconselhados em pré-requisitos | 3 ms |
| ✅ | Motor da grade | só noite: todas as sugestões ficam à noite, em qualquer período | 3 ms |
| ✅ | Motor da grade | oferta sem turma no turno: refaz a recomendação sem a disciplina naquele turno | 2 ms |
| ✅ | Motor da grade | oferta sem turma em todos os turnos livres: entra a próxima da fila | 3 ms |
| ✅ | Motor da grade | turma confirmada vem marcada na sugestão | 2 ms |
| ✅ | Motor da grade | as sugestões ficam sempre nos turnos livres do aluno | 4 ms |
| ✅ | Motor da grade | turno previsto no PPC não bloqueia: quem só pode de dia recebe o 2º ciclo de dia, com aviso | 2 ms |
| ✅ | Motor da grade | entre os turnos livres, prefere o previsto no PPC e depois a turma confirmada pelo aluno | 2 ms |
| ✅ | Motor da grade | respeita o limite de créditos | 2 ms |
| ✅ | Motor da grade | não recomenda componentes que dependem de norma do colegiado nem atividades sem crédito | 2 ms |
| ✅ | Motor da grade | horário do SIGAA informado evita conflito de horário | 2 ms |
| ✅ | Catálogo dos PPCs | inclui os 23 componentes comuns e as 1.200 h do BICT | 2 ms |
| ✅ | Catálogo dos PPCs | inclui TCC e atividades complementares do BICT (150 h) | 1 ms |
| ✅ | Catálogo dos PPCs | classifica as disciplinas pela legenda da trilha | 2 ms |
| ✅ | Catálogo dos PPCs | o BICT tem um único TCC | 2 ms |
| ✅ | Catálogo dos PPCs | inclui as 24 formativas e as 19 generalistas do BICT | 2 ms |
| ✅ | Catálogo dos PPCs | subnúcleo tecnológico Computação com 11 disciplinas e 720 h | 1 ms |
| ✅ | Catálogo dos PPCs | Computação soma 3.940 h (PPC de 3.910 h ajustado ao BICT 2017) | 1 ms |
| ✅ | Catálogo dos PPCs | inclui as 14 optativas do 2º ciclo da Computação | 1 ms |
| ✅ | Catálogo dos PPCs | distingue a matriz noturna da matutina | 2 ms |
| ✅ | Catálogo dos PPCs | noturno: BICT em até 7 semestres com até 360 h, 2º ciclo do 8º ao 11º | 2 ms |
| ✅ | Catálogo dos PPCs | noturno balanceado na Computação e em Transportes: até 330 h por período e bases antes | 2 ms |
| ✅ | Catálogo dos PPCs | noturno: as bases da trilha vêm antes (ou no mesmo período, quando já era assim no matutino) | 2 ms |
| ✅ | Catálogo dos PPCs | não mistura o núcleo da Computação com outras engenharias | 1 ms |
| ✅ | Catálogo dos PPCs | cada disciplina guarda a página do PPC de onde veio | 2 ms |
| ✅ | Progresso e previsão | contabiliza os cinco cálculos obrigatórios do BICT | 1 ms |
| ✅ | Progresso e previsão | todas as disciplinas aprovadas zeram o que falta | 2 ms |
| ✅ | Progresso e previsão | as três optativas da Computação são vagas da trilha no 10º (11º à noite) | 1 ms |
| ✅ | Progresso e previsão | optativas cursadas preenchem as vagas I, II e III; marcação manual é respeitada | 2 ms |
| ✅ | Progresso e previsão | o motor sugere as vagas de optativa, não optativas específicas | 1 ms |
| ✅ | Progresso e previsão | TCC, estágio e atividades pendentes mantêm o curso em aberto | 3 ms |
| ✅ | Progresso e previsão | previsão realista simula semestre a semestre até a formatura | 3 ms |
| ✅ | Limites de créditos e horários | limite padrão de 26 CR; acima disso só com confirmação, até 36 | 2 ms |
| ✅ | Limites de créditos e horários | horários por turno: seis de manhã e à tarde, quatro à noite | 2 ms |
| ✅ | Limites de créditos e horários | a noite comporta no máximo 20 aulas semanais | 2 ms |
| ✅ | Limites de créditos e horários | quem estuda só à noite recebe no máximo 5 disciplinas, e as demais saem com o motivo | 2 ms |
| ✅ | Limites de créditos e horários | as outras disponibilidades não têm limite de disciplinas | 1 ms |
| ✅ | Ordem do currículo e trilha | lista do 1º ao último período, e não em ordem alfabética | 2 ms |
| ✅ | Ordem do currículo e trilha | dentro do mesmo período ordena pelo nome | 3 ms |
| ✅ | Ordem do currículo e trilha | usa a matriz noturna para quem é do noturno | 4 ms |
| ✅ | Ordem do currículo e trilha | as ligações de base aconselhada começam no 2º período | 3 ms |
| ✅ | Ordem do currículo e trilha | sinaliza base aconselhada pendente quando o conhecimento prévio não foi cursado | 2 ms |
| ✅ | Cenários de regressão do motor | 6º período noturno em dia recebe o tecnológico, não eletivas do BICT | 2 ms |
| ✅ | Cenários de regressão do motor | 7º período em dia recebe o núcleo específico | 1 ms |
| ✅ | Cenários de regressão do motor | eletivas nunca passam à frente de obrigatórias nem são chamadas de atrasadas | 3 ms |
| ✅ | Cenários de regressão do motor | respeita o teto de horas eletivas por núcleo | 2 ms |
| ✅ | Cenários de regressão do motor | não sugere optativas do 2º ciclo no início do curso | 2 ms |
| ✅ | Cenários de regressão do motor | quem só pode de dia recebe o tecnológico da Computação no seu horário, com aviso | 2 ms |
| ✅ | Cenários de regressão do motor | base aconselhada pendente reduz a prioridade, sem bloquear | 2 ms |
| ✅ | Período não informado | sem histórico, parte do 1º período | 2 ms |
| ✅ | Período não informado | estima o período pelo que já foi cursado | 2 ms |
| ✅ | Período não informado | continua respeitando créditos e aulas por turno | 2 ms |
| ✅ | Período não informado | com o período informado, a sugestão é para o seguinte | 1 ms |
| ✅ | Período não informado | aluno indo para o 4º com reprovações: reprovadas e pendências antigas vêm antes | 2 ms |
| ✅ | Dificuldade e limite de disciplinas difíceis | não passa do limite de difíceis e explica o que foi adiado | 1 ms |
| ✅ | Dificuldade e limite de disciplinas difíceis | sem limite de difíceis, nada é adiado por dificuldade | 2 ms |
| ✅ | Dificuldade e limite de disciplinas difíceis | o ajuste do aluno prevalece sobre a classificação | 1 ms |
| ✅ | Dificuldade e limite de disciplinas difíceis | reprovação anterior sobe um nível, mas só até intermediária | 1 ms |
| ✅ | Dificuldade e limite de disciplinas difíceis | reprovada intermediária não vira difícil nem sai pelo limite de difíceis | 2 ms |
| ✅ | Dificuldade e limite de disciplinas difíceis | classificação revisada das disciplinas | 2 ms |
| ✅ | Dificuldade e limite de disciplinas difíceis | toda disciplina da Computação tem classificação com motivo | 1 ms |
| ✅ | Dificuldade e limite de disciplinas difíceis | atividades não contam como difíceis, e Libras não é confundida com Processamento de Sinais | 1 ms |
| ✅ | Histórico importado no motor | disciplina a confirmar continua elegível e vem sinalizada | 2 ms |
| ✅ | Histórico importado no motor | reprovação anterior pesa na dificuldade mesmo depois de aprovada em outra tentativa | 2 ms |
| ✅ | Ramos de aprofundamento | cinco ramos, cada um com 3 optativas de 60 h do rol do PPC | 1 ms |
| ✅ | Ramos de aprofundamento | as bases das optativas dos ramos existem e são obrigatórias | 2 ms |
| ✅ | Ramos de aprofundamento | sem ramo, as vagas continuam genéricas | 1 ms |
| ✅ | Ramos de aprofundamento | com ramo, cada vaga é sugerida como a optativa do ramo | 1 ms |
| ✅ | Ramos de aprofundamento | optativa do ramo já aprovada preenche a vaga e não é sugerida de novo | 2 ms |
| ✅ | Ramos de aprofundamento | nomes das vagas no fluxograma: sem ramo não mudam; com ramo seguem a ordem | 1 ms |
| ✅ | Engenharia de Transportes | 2º ciclo soma 1.390 h, com 1.050 h de disciplinas conferidas pelos créditos | 2 ms |
| ✅ | Engenharia de Transportes | formativo do BICT para Transportes: 270 h, com Resistência dos Materiais no 4º | 1 ms |
| ✅ | Engenharia de Transportes | as 23 optativas sugeridas pela Tabela 08 preenchem as vagas | 2 ms |
| ✅ | Engenharia de Transportes | núcleo tecnológico de Transportes (5º e 6º): 10 disciplinas, 600 h | 2 ms |
| ✅ | Engenharia de Transportes | não traz nada da Computação e recomenda disciplinas de Transportes | 2 ms |
| ✅ | Engenharia de Transportes | cobra as 180 h que faltam para fechar o BICT: 60 h de formativo e 120 h de generalista | 1 ms |
| ✅ | Engenharia Aeroespacial | soma 3.880 h: 2.400 h de BICT + 1.480 h de 2º ciclo | 2 ms |
| ✅ | Engenharia Aeroespacial | formativo de 330 h com as seis disciplinas da Tabela 01 | 2 ms |
| ✅ | Engenharia Aeroespacial | núcleo tecnológico de 720 h, com Laboratório de Programação no 5º | 1 ms |
| ✅ | Engenharia Aeroespacial | 2º ciclo: 1.020 h de disciplinas + 180 h de optativas + estágio, TCC e atividades | 2 ms |
| ✅ | Engenharia Aeroespacial | as 23 optativas da Tabela 06 preenchem as vagas | 1 ms |
| ✅ | Engenharia Aeroespacial | noturno balanceado em horas, quantidade e peso, com as bases antes | 2 ms |
| ✅ | Engenharia Aeroespacial | não traz disciplinas da Computação nem de Transportes, exceto Resistência dos Materiais | 2 ms |
| ✅ | Formação generalista (só o BICT) | não inclui nada do 2º ciclo e oferece o tecnológico como livre escolha | 1 ms |
| ✅ | Formação generalista (só o BICT) | trilha com as quatro formativas da Tabela 5 e 90 h de formativo à escolha | 1 ms |
| ✅ | Formação generalista (só o BICT) | soma 2.400 h: obrigatórias + formativo + 180 h limitada + 540 h livre | 1 ms |
| ✅ | Formação generalista (só o BICT) | eletivas além do mínimo de cada núcleo contam na livre escolha | 2 ms |
| ✅ | Formação generalista (só o BICT) | recomenda eletivas do BICT e nunca disciplinas da engenharia | 2 ms |
| ✅ | Formação generalista (só o BICT) | matriz de 6 semestres no matutino e 7 no noturno; trilhas de 10 e 11 | 2 ms |
| ✅ | Engenharias sem PPC do 2º ciclo | civil: núcleo comum e só as quatro formativas comuns, tudo no BICT | 1 ms |
| ✅ | Engenharias sem PPC do 2º ciclo | mecanica: núcleo comum e só as quatro formativas comuns, tudo no BICT | 4 ms |
| ✅ | Engenharias sem PPC do 2º ciclo | ambiental: núcleo comum e só as quatro formativas comuns, tudo no BICT | 2 ms |
| ✅ | Previsão: optativas pelas vagas | sem histórico, a Computação mostra as 3 optativas que faltam | 1 ms |
| ✅ | Previsão: optativas pelas vagas | vaga preenchida conta como feita, sem contar a optativa de novo | 2 ms |
| ✅ | Previsão: optativas pelas vagas | Transportes e Aeroespacial também contam as vagas | 2 ms |

### historico.test.js

| | Grupo | Teste | Tempo |
| --- | --- | --- | ---: |
| ✅ | Leitura de texto (reserva) | encontra as disciplinas e lê a situação de cada uma | 6 ms |
| ✅ | Leitura de texto (reserva) | não inventa disciplinas que não estão no arquivo | 2 ms |
| ✅ | Leitura de texto (reserva) | normaliza acentos, pontuação e espaços | 1 ms |
| ✅ | Leitura de texto (reserva) | não marca a disciplina I quando o arquivo só tem a II | 4 ms |
| ✅ | Leitura de texto (reserva) | sem situação reconhecível, a disciplina fica a confirmar (nunca aprovada) | 3 ms |
| ✅ | Leitura de texto (reserva) | cancelamento e trancamento não contam como aprovação | 2 ms |
| ✅ | Leitura de texto (reserva) | aceita códigos e siglas da legenda do SIGAA | 2 ms |
| ✅ | Situações do SIGAA | distingue os tipos de reprovação | 2 ms |
| ✅ | Situações do SIGAA | reconhece as formas de aproveitamento de estudos | 1 ms |
| ✅ | Situações do SIGAA | turno do curso pela sigla no fim da linha do curso | 2 ms |
| ✅ | Aluno já matriculado na engenharia | TCC e atividades complementares do BICT contam como aprovados | 6 ms |
| ✅ | Aluno já matriculado na engenharia | aluno do BICT não recebe esse ajuste | 6 ms |
| ✅ | Aproveitamento de estudos | aproveitamento com o código do curso conta como aprovada | 1 ms |
| ✅ | Aproveitamento de estudos | aproveitamento de componente de outro curso (outro código, mesmo nome) conta como aprovada | 2 ms |
| ✅ | Aproveitamento de estudos | aprovação comum em outro código continua a confirmar | 3 ms |
| ✅ | Históricos reais do SIGAA (anonimizados) | lê todas as linhas da tabela e o cabeçalho do curso | 16 ms |
| ✅ | Históricos reais do SIGAA (anonimizados) | aprovação depois de reprovações conta como aprovada e preserva as tentativas | 10 ms |
| ✅ | Históricos reais do SIGAA (anonimizados) | reprovações sem aprovação continuam reprovadas | 9 ms |
| ✅ | Históricos reais do SIGAA (anonimizados) | reprovação, reprovação por média e falta e matrícula atual resultam em cursando | 12 ms |
| ✅ | Históricos reais do SIGAA (anonimizados) | situação quebrada em duas linhas não contamina a linha vizinha | 9 ms |
| ✅ | Históricos reais do SIGAA (anonimizados) | cancelamento não é aprovação | 11 ms |
| ✅ | Históricos reais do SIGAA (anonimizados) | aprovação só em componente de outro código, sem equivalência, fica a confirmar | 8 ms |
| ✅ | Históricos reais do SIGAA (anonimizados) | usa as equivalências registradas no histórico | 10 ms |
| ✅ | Históricos reais do SIGAA (anonimizados) | reconhece nomes do SIGAA diferentes do PPC | 8 ms |
| ✅ | Históricos reais do SIGAA (anonimizados) | lista de pendentes do SIGAA nunca vira aprovação | 9 ms |
| ✅ | Históricos reais do SIGAA (anonimizados) | segundo histórico da engenharia: tudo o que foi cumprido vira aprovação | 10 ms |
| ✅ | Históricos reais do SIGAA (anonimizados) | segundo histórico da engenharia: matrículas e pendências seguem o SIGAA | 9 ms |
| ✅ | Históricos reais do SIGAA (anonimizados) | atividades complementares do BICT não contam como as da engenharia | 10 ms |
| ✅ | Históricos reais do SIGAA (anonimizados) | componente de outro curso com nome parecido não marca disciplina do catálogo | 9 ms |
| ✅ | Históricos reais do SIGAA (anonimizados) | nenhum conflito com a lista de pendentes do próprio SIGAA | 8 ms |
| ✅ | Históricos reais do SIGAA (anonimizados) | todas as disciplinas citadas existem no catálogo | 9 ms |
| ✅ | Conferência antes de aplicar | monta a conferência com curso, turno e contagens | 5 ms |

### interface.test.js

| | Grupo | Teste | Tempo |
| --- | --- | --- | ---: |
| ✅ | Rotas e navegação | primeira visita numa aba nova abre as boas-vindas | 435 ms |
| ✅ | Rotas e navegação | todas as áreas abrem sem erro e com o título certo | 1311 ms |
| ✅ | Rotas e navegação | a configuração tem 3 etapas, e o ramo aparece na etapa 1 só para a Computação | 752 ms |
| ✅ | Rotas e navegação | rota de disciplina abre o detalhe da disciplina | 733 ms |
| ✅ | Fluxograma da trilha | Computação: 10 colunas no matutino, com as faixas do núcleo comum ao específico | 562 ms |
| ✅ | Fluxograma da trilha | Computação: 11 colunas no noturno | 583 ms |
| ✅ | Fluxograma da trilha | Transportes: 10 colunas no matutino, com as faixas do núcleo comum ao específico | 606 ms |
| ✅ | Fluxograma da trilha | Transportes: 11 colunas no noturno | 566 ms |
| ✅ | Fluxograma da trilha | Aeroespacial: 10 colunas no matutino, com as faixas do núcleo comum ao específico | 547 ms |
| ✅ | Fluxograma da trilha | Aeroespacial: 11 colunas no noturno | 554 ms |
| ✅ | Fluxograma da trilha | Civil: só o BICT, com as quatro formativas comuns e sem 2º ciclo | 591 ms |
| ✅ | Fluxograma da trilha | Formação generalista: só o BICT, com as quatro formativas comuns e sem 2º ciclo | 541 ms |
| ✅ | Fluxograma da trilha | o fluxograma marca aprovadas, sugeridas e falta de base pela cor e pelo rótulo | 551 ms |
| ✅ | Fluxograma da trilha | com ramo escolhido, as vagas mostram as optativas do ramo | 549 ms |
| ✅ | Grade e progresso | a grade mostra os cartões sugeridos e o que ficou de fora | 560 ms |
| ✅ | Grade e progresso | o seletor de ramo aparece na Grade só para a Computação | 721 ms |
| ✅ | Grade e progresso | o painel da formação generalista mostra as cargas do PPC do BICT | 533 ms |
| ✅ | Critérios de dificuldade | o painel da disciplina tem a caixa fechada; aberta, mostra os três níveis com as contagens dos dados e marca o da disciplina | 628 ms |
| ✅ | Critérios de dificuldade | a caixa continua aberta ao escolher a dificuldade logo depois de abrir, e marca "Sua escolha" | 691 ms |
| ✅ | Critérios de dificuldade | o cartão expandido da Grade e o painel Ajustar carga também têm a caixa | 816 ms |
| ✅ | Critérios de dificuldade | no fluxograma, a disciplina selecionada mostra a dificuldade e o link "Como classificamos?" abre o painel com a caixa aberta | 897 ms |
| ✅ | Dados, privacidade e desfazer | o plano fica só na aba (sessionStorage); localStorage guarda só tema e movimento | 1004 ms |
| ✅ | Dados, privacidade e desfazer | nada é enviado para fora: a página só busca fontes e, ao importar PDF, o pdf.js | 426 ms |
| ✅ | Dados, privacidade e desfazer | desfazer volta a alteração anterior (até 20 passos) | 511 ms |
| ✅ | Dados, privacidade e desfazer | estado salvo inválido é descartado campo a campo | 371 ms |
| ✅ | Importação do histórico | importa um histórico do SIGAA, mostra a conferência e aplica as disciplinas | 1984 ms |

## Como executar de novo

1. Na raiz do repositório, instale as dependências com `npm install` (ou `bun install`) e, só na primeira vez, o Chromium do Playwright com `npm run test:navegador`.
2. Rode `npm run test:site` (o mesmo que `node site/testes/executar.js`). Sem argumentos, ele testa `site/public/index.html` com os quatro históricos anonimizados de `src/lib/__fixtures__` e grava `site/testes/resultados.json`. A saída lista cada teste e termina com o total. `npm test` roda também os testes da versão em React.
3. Para refazer este relatório e o anexo com o código, rode `npm run test:relatorio`.
4. As mesmas suítes rodam no GitHub Actions (`.github/workflows/testes.yml`) a cada envio à `main` e em cada pull request.
