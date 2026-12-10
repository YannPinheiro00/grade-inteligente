# Execução da suíte de testes — Degree Path Compass

**Repositório:** YannPinheiro00/degree-path-compass (branch `main`, commit `1f3d5e6`)
**Comando:** `npx vitest run` (Vitest 4.1.11), após `bun install`
**Data da execução:** 01/12/2026
**Resultado:** 4 arquivos de teste aprovados, **136 testes aprovados, 0 falhas** (duração ≈ 2,5 s)

## Figura — Execução da suíte de testes

![Execução da suíte de testes](figura-execucao-testes.png)

*Fonte: elaborada pelo autor.* (A mesma figura está em `figura-execucao-testes.pdf`.)

## Quadro 1 — Grupos de testes

| Arquivo de teste | O que cobre | Testes aprovados |
|---|---|---:|
| `src/lib/grade.test.ts` | Catálogo das disciplinas (conformidade com os PPCs) e motor de recomendação | 95 |
| `src/lib/historico.test.ts` | Leitura do histórico acadêmico | 30 |
| `src/test/trilha-formativa.test.tsx` | Fluxograma (trilha formativa) e painel da formação generalista | 10 |
| `src/test/app-routing.test.tsx` | Navegação da interface | 1 |
| **Total** | **4 arquivos** | **136** |

## Quadro 2 — Verificações de conformidade com os PPCs citadas no texto

| Exigência do PPC | Teste que verifica (`grade.test.ts`) | Resultado |
|---|---|---|
| Engenharia da Computação soma 3.940 h | "Computação soma 3.940 h: PPC de 3.910 h ajustado ao BICT 2017 (+60 no núcleo comum, −30 nas formativas)" | ✓ |
| Núcleo Tecnológico, subnúcleo Computação, com 720 h | "inclui o subnúcleo tecnológico Computação, com 720 horas (PPC Computação p. 24)" | ✓ |
| 2º ciclo de Transportes com 1.390 h, sendo 1.050 h de disciplinas conferidas também pelos créditos | "2º ciclo (7º–10º) soma 1.390 h, a carga que bate com os créditos da Tab. 07" — confere 1.390 h no total, 1.050 h de disciplinas (870 h obrigatórias + 180 h optativas) e recalcula as 1.050 h pelos créditos (T × 15 h + P × 30 h + E × 15 h) | ✓ |
| 180 h de eletivas que completam o 1º ciclo de Transportes | "cobra as 180 h que faltam para fechar o BICT: 60 h de formativo e 120 h de eletivo" | ✓ |
| Limite de 5 disciplinas para quem estuda só à noite | "limite de disciplinas para quem estuda só à noite › sugere no máximo 5 disciplinas e adia as demais com o motivo" e "› as outras disponibilidades não têm esse limite" | ✓ |
| Vagas de optativa na previsão de formatura | "previsão: optativas pelas vagas" (3 testes: Computação sem histórico mostra as 3 optativas; vaga preenchida conta como feita; Transportes e Aeroespacial também contam as vagas) | ✓ |

## Conferência com o texto do trabalho

Os números do texto batem com a execução: 136 testes no total, sendo 95 do catálogo e motor, 30 do histórico, 10 do fluxograma e painel generalista e 1 da navegação. Os valores 3.940 h, 720 h, 1.390 h, 1.050 h (também pelos créditos), 180 h e o limite de 5 disciplinas no noturno correspondem a testes reais e aprovados.

Um ponto a ajustar: a frase "Ela é executada a cada alteração do código" não tem respaldo no repositório. Não há integração contínua (pasta `.github/workflows`) nem gancho de commit (Husky ou similar) que rode os testes automaticamente; hoje eles são executados manualmente com `npm test` / `npx vitest run`. Sugestão de redação: "Ela pode ser executada a qualquer momento com `npx vitest run` e foi rodada a cada alteração do código durante o desenvolvimento", ou configurar um workflow de CI para que a frase fique literal.

## Saída do terminal (reporter padrão)

```text
$ npx vitest run

 RUN  v4.1.11 /home/user/degree-path-compass

 ✓ src/lib/grade.test.ts (95 tests) 142ms
 ✓ src/lib/historico.test.ts (30 tests) 43ms
 ✓ src/test/app-routing.test.tsx (1 test) 8ms
 ✓ src/test/trilha-formativa.test.tsx (10 tests) 1384ms

 Test Files  4 passed (4)
      Tests  136 passed (136)
   Start at  12:42:17
   Duration  2.48s (transform 1.02s, setup 478ms, import 1.58s, tests 1.58s, environment 1.41s)
```

## Saída completa (reporter verbose, um teste por linha)

```text

 RUN  v4.1.11 /home/user/degree-path-compass

 ✓ src/lib/grade.test.ts > calcularGrade > prioriza disciplinas reprovadas 13ms
 ✓ src/lib/grade.test.ts > calcularGrade > não transforma conhecimentos aconselhados em pré-requisitos 5ms
 ✓ src/lib/grade.test.ts > calcularGrade > só noite: todas as sugestões ficam à noite, em qualquer período 8ms
 ✓ src/lib/grade.test.ts > calcularGrade > oferta sem turma no turno: refaz a recomendação sem a disciplina 3ms
 ✓ src/lib/grade.test.ts > calcularGrade > oferta sem turma em todos os turnos livres: entra a próxima da fila 2ms
 ✓ src/lib/grade.test.ts > calcularGrade > turma confirmada vem marcada na sugestão 2ms
 ✓ src/lib/grade.test.ts > calcularGrade > as sugestões ficam sempre nos turnos livres do aluno 24ms
 ✓ src/lib/grade.test.ts > calcularGrade > turno previsto no PPC não bloqueia: quem só pode de dia recebe o 2º ciclo de dia, com aviso 2ms
 ✓ src/lib/grade.test.ts > calcularGrade > entre os turnos livres, prefere o previsto no PPC e depois a turma confirmada pelo aluno 2ms
 ✓ src/lib/grade.test.ts > calcularGrade > respeita limite de créditos 1ms
 ✓ src/lib/grade.test.ts > calcularGrade > não recomenda componentes cujas normas não estão no PPC 2ms
 ✓ src/lib/grade.test.ts > catálogo dos PPCs anexados > inclui os 23 componentes comuns e as 1200 horas do BICT 1ms
 ✓ src/lib/grade.test.ts > catálogo dos PPCs anexados > inclui TCC e atividades complementares do BICT (150 h, como o SIGAA exige) 0ms
 ✓ src/lib/grade.test.ts > catálogo dos PPCs anexados > classifica as disciplinas pela legenda da trilha formativa 1ms
 ✓ src/lib/grade.test.ts > catálogo dos PPCs anexados > o BICT tem um único TCC (sem TCIC separado) 0ms
 ✓ src/lib/grade.test.ts > catálogo dos PPCs anexados > inclui as 24 formativas e 19 generalistas do BICT 0ms
 ✓ src/lib/grade.test.ts > catálogo dos PPCs anexados > inclui o subnúcleo tecnológico Computação, com 720 horas (PPC Computação p. 24) 0ms
 ✓ src/lib/grade.test.ts > catálogo dos PPCs anexados > Computação soma 3.940 h: PPC de 3.910 h ajustado ao BICT 2017 (+60 no núcleo comum, −30 nas formativas) 0ms
 ✓ src/lib/grade.test.ts > catálogo dos PPCs anexados > inclui as 14 opções de optativas do segundo ciclo 0ms
 ✓ src/lib/grade.test.ts > catálogo dos PPCs anexados > distingue a matriz noturna da matutina 0ms
 ✓ src/lib/grade.test.ts > catálogo dos PPCs anexados > noturno: BICT em 7 semestres com até 360 h, engenharia do 8º ao 11º, só 2 adiantadas 1ms
 ✓ src/lib/grade.test.ts > catálogo dos PPCs anexados > noturno balanceado na Computação e em Transportes: do 4º ao 11º, no máximo 330 h e bases antes 3ms
 ✓ src/lib/grade.test.ts > catálogo dos PPCs anexados > noturno: as bases da trilha vêm antes (ou no mesmo período, quando já era assim no matutino) 1ms
 ✓ src/lib/grade.test.ts > catálogo dos PPCs anexados > não mistura o núcleo de Computação com outras engenharias 0ms
 ✓ src/lib/grade.test.ts > progresso parcial > contabiliza os cinco cálculos obrigatórios do BICT 1ms
 ✓ src/lib/grade.test.ts > progresso parcial > todas as disciplinas aprovadas zeram a carga cadastrada 0ms
 ✓ src/lib/grade.test.ts > progresso parcial > as três optativas de computação são vagas da trilha e não são substituídas por eletivas BICT 0ms
 ✓ src/lib/grade.test.ts > progresso parcial > optativas cursadas preenchem as vagas I, II e III; marcação manual é respeitada 1ms
 ✓ src/lib/grade.test.ts > progresso parcial > o motor sugere as vagas de optativa, não optativas específicas 0ms
 ✓ src/lib/grade.test.ts > regras UFMA > limite padrão de 26 CR e aviso acima disso 1ms
 ✓ src/lib/grade.test.ts > regras UFMA > noite comporta no máximo 20 aulas semanais (4 horários × 5 dias) 1ms
 ✓ src/lib/grade.test.ts > ordenação do hall por período > lista do 1º ao último período, não em ordem alfabética 1ms
 ✓ src/lib/grade.test.ts > ordenação do hall por período > dentro do mesmo período ordena pelo nome 0ms
 ✓ src/lib/grade.test.ts > ordenação do hall por período > usa a matriz noturna ao ordenar pelo turno de matrícula noturno 0ms
 ✓ src/lib/grade.test.ts > trilha visual de Engenharia da Computação > gera ligações de base aconselhada apenas a partir do 2º período 0ms
 ✓ src/lib/grade.test.ts > trilha visual de Engenharia da Computação > sinaliza falta de base quando conhecimento prévio aconselhado não foi cursado 0ms
 ✓ src/lib/grade.test.ts > cenários do diagnóstico (motor corrigido) > 6º período noturno em dia recebe disciplinas do tecnológico, não eletivas do BICT 1ms
 ✓ src/lib/grade.test.ts > cenários do diagnóstico (motor corrigido) > 7º período em dia recebe disciplinas do núcleo específico 1ms
 ✓ src/lib/grade.test.ts > cenários do diagnóstico (motor corrigido) > eletivas nunca passam à frente de obrigatórias nem são chamadas de atrasadas 1ms
 ✓ src/lib/grade.test.ts > cenários do diagnóstico (motor corrigido) > respeita o teto de horas eletivas por núcleo 1ms
 ✓ src/lib/grade.test.ts > cenários do diagnóstico (motor corrigido) > não sugere optativas do 2º ciclo para quem está no início do curso 1ms
 ✓ src/lib/grade.test.ts > cenários do diagnóstico (motor corrigido) > atividades complementares não viram aula 0ms
 ✓ src/lib/grade.test.ts > cenários do diagnóstico (motor corrigido) > quem só pode de dia recebe o tecnológico de Computação no seu horário, com aviso do PPC 1ms
 ✓ src/lib/grade.test.ts > cenários do diagnóstico (motor corrigido) > base aconselhada pendente reduz a prioridade, sem bloquear 1ms
 ✓ src/lib/grade.test.ts > previsão de formatura (corrigida) > TCC, estágio e atividades complementares pendentes mantêm o curso em aberto 0ms
 ✓ src/lib/grade.test.ts > período não informado > sem histórico, parte do 1º período 1ms
 ✓ src/lib/grade.test.ts > período não informado > estima o período pelo que já foi cursado 1ms
 ✓ src/lib/grade.test.ts > período não informado > continua respeitando créditos e aulas por turno 1ms
 ✓ src/lib/grade.test.ts > limite de disciplinas pesadas > não passa do limite e explica o que foi adiado 1ms
 ✓ src/lib/grade.test.ts > limite de disciplinas pesadas > sem limite, não adia nada por dificuldade 1ms
 ✓ src/lib/grade.test.ts > limite de disciplinas pesadas > o ajuste do aluno prevalece sobre a classificação 0ms
 ✓ src/lib/grade.test.ts > limite de disciplinas pesadas > reprovação anterior sobe um nível, mas só até moderada 0ms
 ✓ src/lib/grade.test.ts > limite de disciplinas pesadas > reprovada moderada não vira pesada nem sai da sugestão pelo limite de pesadas 1ms
 ✓ src/lib/grade.test.ts > limite de disciplinas pesadas > revisão: casos que a regra antiga errava 0ms
 ✓ src/lib/grade.test.ts > limite de disciplinas pesadas > toda disciplina do currículo de Computação tem classificação revisada 1ms
 ✓ src/lib/grade.test.ts > limite de disciplinas pesadas > Libras não é confundida com Processamento de Sinais 0ms
 ✓ src/lib/grade.test.ts > histórico importado no motor > disciplina a confirmar continua elegível e vem sinalizada 1ms
 ✓ src/lib/grade.test.ts > histórico importado no motor > reprovação em tentativa anterior pesa na dificuldade mesmo depois de aprovada em outra 1ms
 ✓ src/lib/grade.test.ts > sugestão para o período seguinte > com o período informado, a sugestão é para o seguinte 1ms
 ✓ src/lib/grade.test.ts > sugestão para o período seguinte > sem o período informado, não há número de período na sugestão 1ms
 ✓ src/lib/grade.test.ts > sugestão para o período seguinte > aluno indo para o 4º com reprovações: reprovadas e pendências antigas vêm antes do 4º 1ms
 ✓ src/lib/grade.test.ts > ramos de aprofundamento (Optativas I, II e III) > cada ramo tem 3 optativas de 60 h do rol do PPC e bases obrigatórias existentes 4ms
 ✓ src/lib/grade.test.ts > ramos de aprofundamento (Optativas I, II e III) > sem ramo, as vagas genéricas continuam genéricas 0ms
 ✓ src/lib/grade.test.ts > ramos de aprofundamento (Optativas I, II e III) > com ramo, cada vaga é sugerida como a optativa do ramo 0ms
 ✓ src/lib/grade.test.ts > ramos de aprofundamento (Optativas I, II e III) > optativa do ramo já aprovada preenche a vaga e não é sugerida de novo 0ms
 ✓ src/lib/grade.test.ts > nomes das vagas no fluxograma com ramo escolhido > sem ramo, nenhuma vaga muda de nome 0ms
 ✓ src/lib/grade.test.ts > nomes das vagas no fluxograma com ramo escolhido > com ramo, cada vaga mostra a optativa do ramo na ordem 0ms
 ✓ src/lib/grade.test.ts > nomes das vagas no fluxograma com ramo escolhido > vaga preenchida por optativa do ramo já cursada mostra essa optativa 0ms
 ✓ src/lib/grade.test.ts > Engenharia de Transportes (PPC Transportes) > 2º ciclo (7º–10º) soma 1.390 h, a carga que bate com os créditos da Tab. 07 0ms
 ✓ src/lib/grade.test.ts > Engenharia de Transportes (PPC Transportes) > formativo do BICT para Transportes: 270 h, com Resistência dos Materiais no 4º período 0ms
 ✓ src/lib/grade.test.ts > Engenharia de Transportes (PPC Transportes) > opções para Optativa I, II e III de Transportes: as 23 sugestões da Tab. 08 0ms
 ✓ src/lib/grade.test.ts > Engenharia de Transportes (PPC Transportes) > núcleo de Transportes do 5º–6º período: 10 disciplinas, 600 h 0ms
 ✓ src/lib/grade.test.ts > Engenharia de Transportes (PPC Transportes) > não traz nada da Computação e recomenda disciplinas de Transportes 1ms
 ✓ src/lib/grade.test.ts > Engenharia de Transportes (PPC Transportes) > cobra as 180 h que faltam para fechar o BICT: 60 h de formativo e 120 h de eletivo 0ms
 ✓ src/lib/grade.test.ts > Engenharia Aeroespacial (PPC Aeroespacial 2020) > soma as 3.880 h do PPC (Tab. 04): 2.400 h de BICT + 1.480 h de 2º ciclo 0ms
 ✓ src/lib/grade.test.ts > Engenharia Aeroespacial (PPC Aeroespacial 2020) > formativo de 330 h com as seis disciplinas da Tab. 01 0ms
 ✓ src/lib/grade.test.ts > Engenharia Aeroespacial (PPC Aeroespacial 2020) > núcleo tecnológico de 720 h (Tab. 02), com Laboratório de Programação do BICT no 5º 0ms
 ✓ src/lib/grade.test.ts > Engenharia Aeroespacial (PPC Aeroespacial 2020) > 2º ciclo: 1.020 h de disciplinas + 180 h de optativas + estágio, TCC e atividades 0ms
 ✓ src/lib/grade.test.ts > Engenharia Aeroespacial (PPC Aeroespacial 2020) > as 23 optativas sugeridas (Tab. 06) preenchem as vagas 0ms
 ✓ src/lib/grade.test.ts > Engenharia Aeroespacial (PPC Aeroespacial 2020) > noturno balanceado em horas, quantidade e peso, com as bases antes 2ms
 ✓ src/lib/grade.test.ts > Engenharia Aeroespacial (PPC Aeroespacial 2020) > não traz disciplinas próprias da Computação nem de Transportes, exceto Resistência dos Materiais 0ms
 ✓ src/lib/grade.test.ts > formação generalista (só concluir o BICT) > não inclui nada do 2º ciclo e oferece o tecnológico como livre escolha 0ms
 ✓ src/lib/grade.test.ts > formação generalista (só concluir o BICT) > trilha com as quatro formativas da Tabela 5 do BICT e 90 h de formativo à escolha 0ms
 ✓ src/lib/grade.test.ts > formação generalista (só concluir o BICT) > soma 2.400 h como no PPC: obrigatórias + formativo + 180 limitada + 540 livre 0ms
 ✓ src/lib/grade.test.ts > formação generalista (só concluir o BICT) > eletivas além do mínimo de cada núcleo contam na livre escolha 0ms
 ✓ src/lib/grade.test.ts > formação generalista (só concluir o BICT) > recomenda eletivas do BICT e nunca disciplinas da engenharia 2ms
 ✓ src/lib/grade.test.ts > formação generalista (só concluir o BICT) > matriz de 6 semestres no matutino e 7 no noturno 0ms
 ✓ src/lib/grade.test.ts > engenharias sem PPC do 2º ciclo > civil: trilha com o núcleo comum e só as quatro formativas comuns, tudo no BICT 0ms
 ✓ src/lib/grade.test.ts > engenharias sem PPC do 2º ciclo > mecanica: trilha com o núcleo comum e só as quatro formativas comuns, tudo no BICT 0ms
 ✓ src/lib/grade.test.ts > engenharias sem PPC do 2º ciclo > ambiental: trilha com o núcleo comum e só as quatro formativas comuns, tudo no BICT 0ms
 ✓ src/lib/grade.test.ts > limite de disciplinas para quem estuda só à noite > sugere no máximo 5 disciplinas e adia as demais com o motivo 1ms
 ✓ src/lib/grade.test.ts > limite de disciplinas para quem estuda só à noite > as outras disponibilidades não têm esse limite 0ms
 ✓ src/lib/grade.test.ts > previsão: optativas pelas vagas > sem histórico, a Computação mostra as 3 optativas que faltam 1ms
 ✓ src/lib/grade.test.ts > previsão: optativas pelas vagas > vaga preenchida conta como feita, sem contar a optativa de novo 0ms
 ✓ src/lib/grade.test.ts > previsão: optativas pelas vagas > Transportes e Aeroespacial também contam as vagas 0ms
 ✓ src/lib/historico.test.ts > texto simples (leitura de reserva) > encontra as disciplinas e lê a situação de cada uma 2ms
 ✓ src/lib/historico.test.ts > texto simples (leitura de reserva) > não inventa disciplinas que não estão no arquivo 1ms
 ✓ src/lib/historico.test.ts > texto simples (leitura de reserva) > normaliza acentos, pontuação e espaços 0ms
 ✓ src/lib/historico.test.ts > texto simples (leitura de reserva) > não marca a disciplina I quando o arquivo só tem a II 2ms
 ✓ src/lib/historico.test.ts > texto simples (leitura de reserva) > sem situação reconhecível, a disciplina fica indeterminada (nunca aprovada) 1ms
 ✓ src/lib/historico.test.ts > texto simples (leitura de reserva) > cancelamento e trancamento não contam como aprovação 1ms
 ✓ src/lib/historico.test.ts > texto simples (leitura de reserva) > aceita códigos e siglas da legenda do SIGAA 1ms
 ✓ src/lib/historico.test.ts > situações do SIGAA > distingue os tipos de reprovação 0ms
 ✓ src/lib/historico.test.ts > situações do SIGAA > reconhece as formas de aproveitamento de estudos 1ms
 ✓ src/lib/historico.test.ts > aluno já matriculado na engenharia > TCC e atividades complementares do BICT contam como aprovados 3ms
 ✓ src/lib/historico.test.ts > aluno já matriculado na engenharia > aluno do BICT não recebe esse ajuste 8ms
 ✓ src/lib/historico.test.ts > aproveitamento de estudos (mudança de curso) > aproveitamento com o código do curso conta como aprovada 1ms
 ✓ src/lib/historico.test.ts > aproveitamento de estudos (mudança de curso) > aproveitamento de componente de outro curso (outro código, mesmo nome) conta como aprovada 1ms
 ✓ src/lib/historico.test.ts > aproveitamento de estudos (mudança de curso) > aprovação comum em outro código continua a confirmar 0ms
 ✓ src/lib/historico.test.ts > históricos SIGAA reais (anonimizados) > lê todas as linhas da tabela e o cabeçalho do curso 13ms
 ✓ src/lib/historico.test.ts > históricos SIGAA reais (anonimizados) > aprovação depois de reprovações conta como aprovada e preserva as tentativas 0ms
 ✓ src/lib/historico.test.ts > históricos SIGAA reais (anonimizados) > reprovações sem aprovação continuam reprovadas 1ms
 ✓ src/lib/historico.test.ts > históricos SIGAA reais (anonimizados) > três registros: reprovação, reprovação por média e falta e matrícula atual → em andamento 0ms
 ✓ src/lib/historico.test.ts > históricos SIGAA reais (anonimizados) > situação quebrada em duas linhas não contamina a linha vizinha 0ms
 ✓ src/lib/historico.test.ts > históricos SIGAA reais (anonimizados) > cancelamento não é aprovação 0ms
 ✓ src/lib/historico.test.ts > históricos SIGAA reais (anonimizados) > aprovação só em componente de outro código, sem equivalência, fica indeterminada 0ms
 ✓ src/lib/historico.test.ts > históricos SIGAA reais (anonimizados) > usa as equivalências registradas no histórico 0ms
 ✓ src/lib/historico.test.ts > históricos SIGAA reais (anonimizados) > reconhece nomes do SIGAA diferentes do PPC 0ms
 ✓ src/lib/historico.test.ts > históricos SIGAA reais (anonimizados) > lista de pendentes do SIGAA nunca vira aprovação 0ms
 ✓ src/lib/historico.test.ts > históricos SIGAA reais (anonimizados) > segundo histórico da engenharia: tudo o que foi cumprido vira aprovação 1ms
 ✓ src/lib/historico.test.ts > históricos SIGAA reais (anonimizados) > segundo histórico da engenharia: matrículas e pendências seguem o SIGAA 0ms
 ✓ src/lib/historico.test.ts > históricos SIGAA reais (anonimizados) > atividades complementares do BICT não contam como as da engenharia 0ms
 ✓ src/lib/historico.test.ts > históricos SIGAA reais (anonimizados) > componente de outro curso com nome parecido não marca disciplina do catálogo 0ms
 ✓ src/lib/historico.test.ts > históricos SIGAA reais (anonimizados) > nenhum conflito com a lista de pendentes do próprio SIGAA 0ms
 ✓ src/lib/historico.test.ts > históricos SIGAA reais (anonimizados) > todas as disciplinas citadas existem no catálogo 0ms
 ✓ src/test/trilha-formativa.test.tsx > TrilhaFormativa > Engenharia da Computação: 10 colunas no matutino, faixas do núcleo comum ao específico 386ms
 ✓ src/test/trilha-formativa.test.tsx > TrilhaFormativa > Engenharia da Computação: 11 colunas no noturno 211ms
 ✓ src/test/trilha-formativa.test.tsx > TrilhaFormativa > Engenharia de Transportes: 10 colunas no matutino, faixas do núcleo comum ao específico 178ms
 ✓ src/test/app-routing.test.tsx > App routing > matches a page for / instead of falling back to not found 10ms
 ✓ src/test/trilha-formativa.test.tsx > TrilhaFormativa > Engenharia de Transportes: 11 colunas no noturno 204ms
 ✓ src/test/trilha-formativa.test.tsx > TrilhaFormativa > Engenharia Aeroespacial: 10 colunas no matutino, faixas do núcleo comum ao específico 232ms
 ✓ src/test/trilha-formativa.test.tsx > TrilhaFormativa > Engenharia Aeroespacial: 11 colunas no noturno 218ms
 ✓ src/test/trilha-formativa.test.tsx > TrilhaFormativa > ramo de aprofundamento só aparece na Computação 115ms
 ✓ src/test/trilha-formativa.test.tsx > TrilhaFormativa sem 2º ciclo > Engenharia Civil: só o BICT, com as quatro formativas comuns 101ms
 ✓ src/test/trilha-formativa.test.tsx > TrilhaFormativa sem 2º ciclo > Só concluir o BICT (formação generalista): só o BICT, com as quatro formativas comuns 88ms
 ✓ src/test/trilha-formativa.test.tsx > RequisitosGeneralista > mostra as cargas do PPC BICT e soma as aprovadas 14ms

 Test Files  4 passed (4)
      Tests  136 passed (136)
   Start at  12:42:01
   Duration  2.88s (transform 971ms, setup 661ms, import 1.59s, tests 1.92s, environment 1.46s)

```
