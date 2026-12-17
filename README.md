# Grade Inteligente - BICT
#Professor esteve aqui.
Planejador de semestre para alunos do Bacharelado Interdisciplinar em Ciência e Tecnologia (BICT) da UFMA, com a trilha de Engenharia da Computação. O aluno informa período, turno de matrícula, engenharia pretendida, histórico e disponibilidade; o app sugere a grade do semestre e estima a formatura.

**App publicado:** https://gradeinteligente.yann-pinhero.workers.dev/#/inicio · **Editor Lovable:** https://lovable.dev/projects/2be22a1c-4717-4eb1-be7a-eaca212ad0d0

## Como funciona

- Tudo roda no navegador: não há servidor de dados, banco nem IA. O planejamento fica guardado só na aba aberta (`sessionStorage`): recarregar mantém, fechar e abrir de novo começa do zero.
- O histórico anexado (PDF ou texto) é lido localmente; o app mostra o que reconheceu e a situação lida antes de aplicar.
- A grade é recalculada a cada mudança e aparece no fim da página.

## Leitura do histórico do SIGAA

- A tabela "Componentes Curriculares Cursados/Cursando" é lida pela **posição das colunas** no PDF (pdfjs), ancorada no código de cada componente; a situação é lida em sequência na sua coluna.
- **Todas as tentativas** de cada disciplina são consideradas e guardadas. Cada tentativa é ligada ao catálogo por três verificações: **código SIGAA**, **nome** (inclusive como o SIGAA escreve) e **equivalência** (Apêndice B do PPC do BICT e seção "Equivalências" do próprio histórico).
- Situação consolidada: **aprovada** se houver aprovação confirmada em qualquer tentativa; **em andamento** se houver matrícula ativa; **reprovada** se só houver reprovações; **pendente** sem tentativa válida (cancelamento e trancamento não contam); **a confirmar** quando a única aprovação vem de componente de outro código sem equivalência registrada, quando a situação não é reconhecida ou quando o SIGAA ainda lista a disciplina como pendente. Nenhuma aprovação é presumida.
- A lista "Componentes Curriculares Obrigatórios Pendentes" do SIGAA é usada como conferência, nunca como aprovação.
- Testes com quatro históricos reais **anonimizados** em `src/lib/__fixtures__/` (BICT formando, BICT ativo e dois alunos da Engenharia da Computação).

## Organização

| Arquivo                              | Papel                                                                                                                                                |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/lib/catalogo-ppc.ts`            | Dados dos PPCs: disciplinas do BICT, da Computação, de Transportes e da Aeroespacial, equivalências e regras de cada percurso (`REGRAS_ENGENHARIAS`) |
| `src/lib/bases-aconselhadas.ts`      | Conhecimentos prévios aconselhados (não são pré-requisitos obrigatórios)                                                                             |
| `src/lib/grade.ts`                   | Motor: currículo de cada percurso, recomendação (`calcularGrade`) e previsão de formatura (`calcularProgresso`)                                      |
| `src/lib/dificuldade.ts`             | Classificação de dificuldade (fácil, intermediária, difícil)                                                                                              |
| `src/lib/historico.ts`               | Leitura do histórico anexado do SIGAA                                                                                                                |
| `src/lib/trilha-formativa.ts`        | Ligações, faixas e categorias da trilha visual                                                                                                       |
| `src/lib/trilhas-especializacao.ts`  | Ramos de aprofundamento das Optativas I, II e III da Computação                                                                                      |
| `src/hooks/use-planejamento.ts`      | Estado da página, persistência e cálculos derivados                                                                                                  |
| `src/components/planejamento/`       | Blocos da página (histórico, lista, painel lateral, resultado, formação generalista)                                                                 |
| `src/components/TrilhaFormativa.tsx` | Trilha visual (fluxograma) de todos os percursos                                                                                                     |
| `docs/historico-de-commits.md`       | O que cada commit do projeto mudou                                                                                                                   |
| `docs/equivalencia/`                 | Scripts e resultados da verificação de equivalência entre versões (React e HTML) citada no TCC                                                       |

Cada arquivo começa com um comentário, em português, que explica o seu papel; funções, tipos e blocos da tela também são comentados.

## Fluxograma

- Ordem da página: período e turno → engenharia → importação do histórico → **fluxograma** → sugestão de disciplinas → **lista completa do currículo** (cartões em grade, como as opções de optativas) → opções de optativas → disponibilidade → grade recomendada. Nenhuma área tem rolagem própria.

- Semestres e setas seguem a trilha formativa oficial (`docs/trilha/trilha-formativa-bict-computacao.jpg`).
- Ligações: **PPC** (conhecimento prévio citado no PPC), **trilha formativa** (seta da imagem oficial) e **complementar** (sugestão do app, tracejada). PPC e trilha contam como base aconselhada no motor; nenhuma bloqueia a matrícula.
- Sempre na horizontal e inteiro, sem barra de rolagem: os períodos ficam lado a lado na largura da página; em telas estreitas o conjunto é reduzido proporcionalmente (o percentual aparece acima do fluxograma).
- Turno noturno: o núcleo comum segue a Tabela 3 do PPC do BICT (p. 40–41), com Desenho Computacional no 2º período conforme o curso; o restante do BICT é distribuído em 7 semestres (até 360 h de aulas por semestre), nunca antes do período matutino e sempre depois das bases; a Engenharia vai do 8º ao 11º semestre.
- Cada cartão traz a cor da categoria da legenda da trilha: amarelo = obrigatória do BICT; roxo = obrigatória das engenharias, necessária para formar no BICT; azul = obrigatória da Computação cursada durante o BICT; verde = Engenharia da Computação; vermelho = TCC, estágio e atividades.
- Optativa I, II e III aparecem como vagas genéricas no 10º período (11º no noturno); cada optativa do 2º ciclo aprovada ou em curso preenche uma vaga.
- O BICT tem um único TCC (60 h); "Trabalho de Contextualização e Integração Curricular" é tratado como esse mesmo componente. TCC I e II existem só na Engenharia.

## Regras do motor de recomendação

1. Obrigatórias reprovadas primeiro, depois atrasadas, do período atual e do próximo.
2. Eletivas só enquanto faltarem horas no próprio núcleo (90 h formativas; 180 h de optativas de Computação) e sempre depois das obrigatórias.
3. Base aconselhada pendente reduz a prioridade, sem bloquear a matrícula.
4. Turno: prefere o turno do curso; turmas do outro turno vêm sinalizadas para confirmar vaga.
5. Limites: créditos escolhidos pelo aluno (26 CR por semestre; acima disso, só com pedido à secretaria, em casos específicos) e aulas por turno (manhã/tarde 30, noite 20).
6. TCC e estágio dependem de normas do colegiado; atividades complementares não viram aula.
7. Período opcional: com "Prefiro não informar", o período de referência é estimado pelo histórico (períodos da matriz com pelo menos metade da carga obrigatória concluída ou em curso, + 1).
8. Dificuldade e disciplinas difíceis: cada componente tem uma classificação revisada em três níveis de dificuldade (fácil, intermediária, difícil; matemática difícil, física e química intermediárias) em `src/lib/dificuldade.ts`, com o motivo de cada uma. É uma estimativa, não um dado do PPC. Reprovação anterior faz uma fácil virar intermediária (nunca a torna difícil, para não tirar da sugestão uma disciplina a refazer), e o aluno pode escolher o nível de cada disciplina para si, o que prevalece. O aluno escolhe um limite de disciplinas difíceis por semestre (padrão: até 3); só as difíceis contam nesse limite. Nos dados e no código, os identificadores internos continuam `leve`, `moderada` e `pesada`. No site, o painel de cada disciplina (pela Trilha, pela Grade e pelo currículo completo), o cartão expandido da Grade e os painéis Ajustar limites e Ajustar carga têm a caixa recolhível "Como classificamos a dificuldade?": ela mostra os três níveis, com quantas disciplinas há em cada um e os motivos mais comuns (contados dos próprios dados), a regra de pontos das optativas ainda sem classificação revisada e destaca o nível da disciplina ("Esta disciplina" ou "Sua escolha"). No fluxograma, a disciplina selecionada mostra a dificuldade estimada e o link "Como classificamos?", que abre o painel com a caixa já aberta. Componentes sem classificação revisada (ex.: outras engenharias) usam uma estimativa de reserva em `src/lib/grade.ts`. Quem marca "Só à noite" recebe no máximo 5 disciplinas por semestre. Não é regra da UFMA, e sim um teto prático: a noite tem 4 horários por dia (20 por semana), e uma disciplina de 60 h ocupa 4 deles, em duas noites com 2 horários cada ou, nos laboratórios como Eletrônica Aplicada e Circuitos Digitais, numa noite inteira. Cinco disciplinas de 60 h enchem a semana, e com dias e horários fixos mais que isso quase nunca se encaixa. As do período de referência ou atrasadas que passarem do limite aparecem em "Ficaram de fora" com esse motivo.
9. Ramos de aprofundamento (opcional, só Computação): em `src/lib/trilhas-especializacao.ts`, 5 ramos ligados às áreas da pesquisa de mercado do projeto, cada um com 3 optativas de 60 h do rol do PPC e as bases aconselhadas (citadas no PPC × recomendadas pelo projeto). Sem ramo escolhido, as Optativas I, II e III seguem genéricas; com ramo, a sugestão do 10º período indica as optativas dele.
10. Engenharia de Transportes: catálogo próprio em `src/lib/catalogo-ppc.ts` (códigos locais TR…), a partir do PPC de Transportes e do fluxograma BICT → Eng. Transportes. Formativo do BICT de 270 h (Ciência dos Materiais, Mecânica dos Fluidos, Resistência dos Materiais, Geologia, Ecologia; Mecânica dos Sólidos é outra disciplina e conta como eletiva), núcleo de Transportes no 5º–6º período (10 disciplinas, 600 h) e 2º ciclo de 1.390 h (870 h obrigatórias, 180 h optativas, TCC I 30 h, TCC II 60 h, AAC 50 h, estágio 200 h), carga que bate com a soma dos créditos da Tab. 07. O PPC não define pré-requisitos: as bases aconselhadas são inferidas das ementas e marcadas como sugestão do app. O 2º ciclo é só em turno integral. As vagas Optativa I, II e III podem ser preenchidas com as 23 optativas sugeridas na Tab. 08 do PPC (60 h cada, já que o PPC não informa a carga), incluindo Empreendedorismo e Inovação e Direito Administrativo do BICT. No fluxograma, o 5º e o 6º período formam a faixa "BICT + Núcleo Tecnológico (subnúcleo Transportes)". Como o BICT soma 2.220 h nesta trilha, o motor cobra mais 180 h de eletivas para fechar as 2.400 h do 1º ciclo: 60 h de formativo e 120 h de generalista. No noturno, Gestão de Transporte de Cargas e Roteirização vai para o 9º, Legislação e Normas para o 10º e Aspectos e Impactos Ambientais para o 11º, para que o 8º não passe de 330 h.
11. Engenharia Aeroespacial: catálogo próprio (códigos locais AE…), a partir do PPC da Aeroespacial (reformulado em 2020) cruzado com o fluxograma do Fluxo BICT. Total de 3.880 h, como no PPC (Tab. 04): BICT de 2.400 h, com o formativo de 330 h da Tab. 01 (Ciência e Tecnologia dos Materiais, Fenômenos Térmicos, Mecânica dos Sólidos, Resistência dos Materiais I, Mecânica dos Fluidos e Eletricidade Aplicada) e o núcleo tecnológico de 720 h da Tab. 02 (inclui Laboratório de Programação do BICT, no 5º); 2º ciclo de 1.480 h (1.020 h de disciplinas, entre elas Direito Administrativo do BICT no 7º, 180 h de optativas, estágio de 160 h, TCC de 60 h e atividades de 60 h). As bases aconselhadas vêm das ementas do PPC. O curso é noturno. As vagas Optativa I, II e III aceitam as 23 optativas da Tab. 06, com a carga indicada no PPC. Onde matriz e ementa divergem (ex.: Processamento Digital de Sinais 60 h × 90 h), vale a matriz, que fecha os totais. No noturno (11 períodos), a distribuição foi balanceada por horas, quantidade e peso: o BICT vai até o 7º e o 2º ciclo começa no 8º; do 3º ao 11º cada período tem 300–330 h (o 2º, de 360 h, segue o BICT); o 7º, que já tem as atividades do BICT, fica com 5 disciplinas; do 4º ao 7º há uma pesada por período, exceto o 6º, com Sinais e Sistemas e Mecânica Orbital; Governança e Cidadania (a mais leve) foi puxada para o 4º, Laboratório de Programação para o 5º e Mecânica Orbital fica no 6º; toda base aconselhada fica num período anterior; Direito Administrativo e Logística vão para o 11º.
12. Percursos oferecidos: Engenharias da Computação, de Transportes e Aeroespacial (com PPC e trilha visual), Civil, Mecânica e Ambiental e Sanitária (sem PPC do 2º ciclo: só as disciplinas do BICT) e a opção "Só concluir o BICT (formação generalista)". Elétrica e Produção saíram da lista. Na formação generalista (PPC BICT p. 32–34 e 45–46), o aluno cumpre o núcleo comum, 330 h de formativo (o PPC trata todas as formativas como eletivas; aqui a trilha inclui as quatro que a Tabela 5 do PPC do BICT indica como obrigatórias para as engenharias de dois ciclos e deixa 90 h à escolha), 180 h de opção limitada do Núcleo Generalista e 540 h de livre escolha, que aceita as demais formativas, as generalistas e os núcleos tecnológicos das engenharias; o percurso tem 6 semestres no matutino e 7 no noturno. Civil, Mecânica e Ambiental e Sanitária aparecem marcadas como "Parcial", com um aviso de que só o BICT está coberto. Todos os percursos têm fluxograma: sem PPC do 2º ciclo (e na formação generalista), ele traz o núcleo comum do BICT e as quatro formativas da Tabela 5 (Ciência e Tecnologia dos Materiais, Mecânica dos Fluidos, Mecânica dos Sólidos e Eletricidade Aplicada); as demais formativas são eletivas. Elas não valem para todo PPC do 2º ciclo: o de Transportes troca Mecânica dos Sólidos por Resistência dos Materiais.
13. Regras por percurso: as diferenças de cada engenharia (formativas exigidas, núcleos tecnológicos tratados como eletivas, mudanças de grupo ou de período e cargas de eletivas a cumprir) ficam como dados em `REGRAS_ENGENHARIAS`, em `src/lib/catalogo-ppc.ts`. O motor (`curriculo` e `exigenciasEletivas`, em `src/lib/grade.ts`) é o mesmo para todas. A trilha visual fica em `src/components/TrilhaFormativa.tsx` e as categorias em `src/lib/trilha-formativa.ts`.
14. Noturno da Computação: com o mesmo critério da Aeroespacial, Circuitos Digitais e Sistemas Embarcados adiantam um semestre (não têm base pendente) e Engenharia de Software, Comunicação de Dados e Redes de Computadores, Processamento Digital de Sinais, Sistemas Distribuídos, Processamento de Imagens e Sistemas de Tempo Real foram redistribuídas. Do 4º ao 11º nenhum período passa de 330 h, e toda base aconselhada fica num período anterior.

## Pendências que dependem de fonte oficial

- Pré-requisitos formais do SIGAA (hoje só há bases aconselhadas).
- Códigos SIGAA das eletivas que ainda não apareceram em nenhum histórico (hoje identificadas pelo nome).
- Período do TCC e das atividades complementares do BICT e do TCIC I (os PPCs não fixam).
- Componentes de outros cursos aceitos como optativos pelo SIGAA (aparecem como "fora do catálogo").
- Períodos das disciplinas do subnúcleo tecnológico na matriz noturna.
- Desenho Computacional no noturno (ajustado para o 2º período; o PPC indica o 3º).
- Equivalências entre BF015/CO005 (Computação Científica) e BG002/CO007 (Governança de TI).
- PPCs do 2º ciclo de Civil, Mecânica e Ambiental e Sanitária.
- Avaliação formal sobre trilhas formativas, para análise mais completa de aderência das cadeiras sugeridas para as subáreas estudadas.

## Desenvolvimento

```sh
bun install
bun run dev      # servidor local
bun run lint
bun run build
```

## Testes

São duas suítes: 136 testes da versão em React (Vitest) e 154 do site em HTML (`site/public/index.html`), que abrem o próprio arquivo num Chromium controlado pelo Playwright. Pré-requisito: Node 20 ou mais novo, e o Bun (recomendado) ou o npm.

```sh
bun install                  # ou: npm install
bun run test:navegador       # só na primeira vez: baixa o Chromium do Playwright
bun run test                 # roda as duas suítes (136 + 154)
```

Também dá para rodar uma suíte só, com `bun run test:react` ou `bun run test:site`, e gerar o relatório em `docs/relatorio-testes-html` com `bun run test:relatorio`. Com o npm, troque `bun run` por `npm run`. O arquivo `.npmrc` liga a opção `legacy-peer-deps`, que contorna um erro do npm ("Cannot read properties of null (reading 'edgesOut')") com as dependências deste projeto.

As duas suítes também rodam no GitHub Actions (`.github/workflows/testes.yml`) a cada envio à `main` e em cada pull request; o resultado aparece na aba Actions e no próprio pull request.

Alterações enviadas para `main` no GitHub sincronizam com o Lovable. Para atualizar o site publicado, use **Publish → Update** no Lovable.

## Licença

Código distribuído sob a licença MIT. Veja o arquivo [LICENSE](LICENSE).
