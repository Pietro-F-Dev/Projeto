<img src="frontend/src/app/icon.svg" alt="" width="64">

# Vigente

Controle de contratos e vencimentos para pequenas empresas.

**No ar:** https://vigente-contratos.vercel.app

A ideia central: a data que importa não é a do vencimento, é a **data limite para avisar o fornecedor**.
Um contrato que termina em 31/12, renova sozinho e pede 60 dias de aviso precisa ser decidido até 01/11.

![Painel com o custo por mês, a situação dos contratos e o que decidir primeiro](imagens/painel.png)

| Contrato, no tema escuro | Agenda do mês |
|---|---|
| ![Contrato com a linha do tempo até a data limite](imagens/contrato-escuro.png) | ![Agenda com datas limite e lembretes](imagens/agenda.png) |

<p align="center">
  <img src="imagens/celular-painel.png" alt="Painel no celular" width="260">
  <img src="imagens/celular-contratos.png" alt="Lista de contratos no celular" width="260">
</p>

**O que já existe:** cadastro, empresa, equipe por convite, permissões por papel,
contratos com data limite, decisões (renovar, renegociar, encerrar), painel, linha do tempo de 12 meses,
busca, histórico, gráficos no painel, relatório por ano, economia obtida, agenda do mês, lembretes por pessoa, reajuste
pelo IPCA, INPC ou IGP-M, comparação de propostas, carta de aviso pronta, prazos no Google Agenda e no Outlook, e planilha
para importar e baixar. Também tem limites por plano, primeiros passos, troca de senha e exclusão da empresa e da conta.

**Limites conhecidos:** não há avisos nem recuperação de senha por e-mail, porque enviar e-mail exige domínio próprio, e o
projeto não tem custo nenhum. Também não há envio de arquivos, e os planos não cobram nada.

## Problemas que deram mais trabalho

- **A data que importa não é gravada em lugar nenhum.** A situação de cada contrato depende do dia de hoje. Ela é calculada
  em um só lugar, e um teste compara a regra com o filtro do banco para os dois nunca discordarem.
- **Duas pessoas ao mesmo tempo.** Dois cadastros simultâneos não passam do limite do plano, um convite não serve para duas
  pessoas e uma edição não apaga a outra. Cada disputa tem um teste que a provoca de propósito.
- **Uma demonstração aberta a todos.** Visitantes entram sem cadastro e dividem a mesma empresa, refeita a cada dia. O que
  exporia ou travaria outra pessoa, como a lista de sessões e a troca de senha, fica bloqueado.
- **Apagar de verdade.** Excluir a empresa leva tudo dela. Quem exclui a conta some do cadastro, mas o histórico da empresa
  que continua fica inteiro, sem o nome.

## Demonstração

Na página inicial, **Entrar com a conta demo** abre um café fictício com 25 contratos, sem cadastro. Dá
para trocar entre administrador, gestor e leitor. Os visitantes compartilham os mesmos dados, restaurados
na primeira entrada de cada dia. Convites, remoção de pessoas e dados da empresa ficam desativados nela.

## Organização

```
├── frontend/          o que a pessoa vê (Next.js)
│   ├── src/app/         páginas e ações
│   ├── src/components/  partes das telas
│   ├── src/lib/         sessão e utilidades
│   └── tests/           testes no navegador
└── backend/           regras e dados
    ├── src/domain/      prazos, custos, dinheiro, permissões e erros
    ├── src/server/      login, empresa, equipe, contratos e relatórios
    ├── prisma/          tabelas e migrações
    └── tests/           testes de regras e de banco
```

O frontend importa o backend como um pacote (`@vigente/backend`), e os dois são publicados juntos, em
um só site. O backend não conhece as telas. Todos os comandos rodam na pasta principal.

## Rodar no seu computador

Precisa do Node.js 24 ou mais novo. **Não precisa de Docker:** o PostgreSQL vem com o projeto.

1. Instale: `npm install`
2. Na pasta principal, copie `.env.example` para `.env` e preencha `BETTER_AUTH_SECRET` com o resultado de
   `npx auth@latest secret`
3. Em um terminal, abra o banco e deixe rodando: `npm run db:dev`
4. Em outro, crie as tabelas: `npm run db:migrate`
5. Abra o site: `npm run dev` e acesse http://localhost:3000

No Windows, use uma pasta de caminho curto, como `C:\projetos\vigente`. O PostgreSQL não abre
arquivos com caminho de 260 caracteres ou mais.

## Testar

| Comando | O que confere |
|---|---|
| `npm run test:unit` | Regras puras, como prazos e permissões |
| `npm run test:integration` | Serviços com um PostgreSQL de verdade |
| `npm run test:e2e` | Percurso completo no navegador, em computador e celular |
| `npm run lint` e `npm run typecheck` | Estilo e tipos |

Cada grupo usa seu próprio banco, então os três primeiros podem rodar ao mesmo tempo. No Windows, o
teste de navegador usa o Edge já instalado. Em outros sistemas, rode antes
`npx playwright install chromium`.

## Decisões principais

- **Empresas isoladas:** todo serviço recebe a empresa a partir da sessão, nunca do navegador.
- **Permissão no servidor:** cada página e serviço confere o papel, lido do banco a cada requisição.
- **Convites:** o banco guarda só o resumo do código, e abrir o link não o consome.
- **Disputas resolvidas no banco:** campos únicos e atualizações condicionais evitam duplicidade. Se
  duas pessoas alteram o mesmo contrato, a segunda é avisada e não perde o que escreveu.
- **Situação calculada, não gravada:** "decidir em breve" ou "vencido" saem da data de hoje, então nunca
  ficam velhos. Um teste confere se o filtro do banco concorda com a regra.
- **Datas sem hora:** prazos são dias do calendário em São Paulo, sem erro de fuso.
- **Custo por dias em vigor:** o relatório divide o mês pelos dias de cada período, então uma renovação no
  meio do mês não conta duas vezes.
- **Agenda por link pessoal:** o código fica no vínculo com a empresa, então quem sai da equipe perde o link.
- **Importação tudo ou nada:** o servidor confere a planilha de novo ao gravar, e reenviá-la não duplica.
- **Economia comprovável:** só conta a diferença entre o valor pedido, ou o anterior, e o combinado, e até 12 meses
  de um contrato encerrado que renovaria sozinho.
- **Índices de fonte oficial, sem depender dela:** IPCA e INPC vêm do IBGE e o IGP-M, do Ipea, sem chave. O último valor
  fica no banco por um dia e continua valendo se a fonte cair.
- **Propostas comparadas por ano:** cobrança mensal e anual viram a mesma conta, e a referência já inclui o reajuste previsto.
- **Limite do plano com trava por empresa:** contar e gravar acontecem na mesma transação, uma por vez.
- **Troca de senha:** pede a atual, tem limite de tentativas e desconecta os outros aparelhos.
- **Acessibilidade conferida por teste:** o axe examina cada tela, nos dois temas, contra a WCAG 2.2 AA.
- **Dinheiro em centavos inteiros:** sem erro de arredondamento.
- **Valores protegidos:** para o leitor, valores e link do documento nem saem do banco.

## Segurança

Os ataques abaixo rodam como testes a cada envio, sempre contra um banco de teste:

- Ler ou alterar dados de outra empresa sabendo os códigos, e usar um papel que não permite a ação.
- Trocar um código por um filtro (`{ not: "" }`) para apagar tudo de uma vez, e textos com SQL ou JavaScript.
- Agir a partir de outro site, adulterar o cookie da sessão e chamar endereços internos do login.
- Adivinhar senhas de um só endereço ou de vários, e esgotar a demonstração.

As gravações têm limite por minuto, as páginas só carregam código do próprio site e as respostas não podem ser embutidas em
outros. **O que não é coberto aqui:** um ataque de grande volume precisa ser barrado pela hospedagem, antes de chegar ao código.

## Tecnologias

Next.js, TypeScript, PostgreSQL, Prisma, Better Auth, Tailwind, Vitest e Playwright.
