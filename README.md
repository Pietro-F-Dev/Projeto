# Bancada

Sistema de ordens de serviço para assistências técnicas de celulares e eletrônicos. Projeto de
portfólio, com dados fictícios.

**Situação:** fase 2 de 5. Já existem cadastro, empresa, equipe por convite, permissões por papel e as
ordens de serviço: entrada do aparelho, etapas, responsável, diagnóstico, histórico, painel e busca.
O conserto só começa com orçamento aprovado, que chega na fase 3. Até lá, pela tela, uma ordem vai até
"Em análise" ou segue para devolução.

## Demonstração

Na página inicial, **Entrar com a conta demo** abre uma assistência fictícia com 25 ordens, sem cadastro.
Dá para trocar entre dono, atendente e técnico. Os visitantes compartilham os mesmos dados, restaurados
na primeira entrada de cada dia. Convites, remoção de pessoas e dados da empresa ficam desativados nela.

## Organização

```
├── frontend/          o que a pessoa vê (Next.js)
│   ├── src/app/         páginas e ações
│   ├── src/components/  partes das telas
│   ├── src/lib/         sessão e utilidades
│   └── tests/           testes no navegador
└── backend/           regras e dados
    ├── src/domain/      permissões, etapas da ordem e erros
    ├── src/server/      login, empresa, equipe, clientes e ordens
    ├── prisma/          tabelas e migrações
    └── tests/           testes de regras e de banco
```

O frontend importa o backend como um pacote (`@bancada/backend`), e os dois são publicados juntos, em
um só site. O backend não conhece as telas. Todos os comandos rodam na pasta principal.

## Rodar no seu computador

Precisa do Node.js 24 ou mais novo. **Não precisa de Docker:** o PostgreSQL vem com o projeto.

1. Instale: `npm install`
2. Na pasta principal, copie `.env.example` para `.env` e preencha `BETTER_AUTH_SECRET` com o resultado de
   `npx auth@latest secret`
3. Em um terminal, abra o banco e deixe rodando: `npm run db:dev`
4. Em outro, crie as tabelas: `npm run db:migrate`
5. Abra o site: `npm run dev` e acesse http://localhost:3000

No Windows, use uma pasta de caminho curto, como `C:\projetos\bancada`. O PostgreSQL não abre
arquivos com caminho de 260 caracteres ou mais.

## Testar

| Comando | O que confere |
|---|---|
| `npm run test:unit` | Regras puras, como permissões |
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
  duas pessoas alteram a mesma ordem, a segunda é avisada para recarregar.
- **Etapas numa tabela:** o que não está nela é proibido, e os testes conferem os 64 pares.
- **Contato protegido:** para o técnico, o telefone do cliente nem sai do banco.

## Tecnologias

Next.js, TypeScript, PostgreSQL, Prisma, Better Auth, Tailwind, Vitest e Playwright.
