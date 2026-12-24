<img src="frontend/src/app/icon.svg" alt="" width="64">

# Vigente

Controle de contratos e vencimentos para pequenas empresas. Projeto de portfólio, com dados fictícios.

**No ar:** https://vigente-contratos.vercel.app

A ideia central: a data que importa não é a do vencimento, é a **data limite para avisar o fornecedor**.
Um contrato que termina em 31/12, renova sozinho e pede 60 dias de aviso precisa ser decidido até 01/11.

**O que já existe:** cadastro, empresa, equipe por convite, permissões por papel,
contratos com data limite, decisões (renovar, renegociar, encerrar), painel, linha do tempo de 12 meses,
busca, histórico, gráficos no painel, relatório por ano, economia obtida, agenda do mês, lembretes por pessoa, reajuste
pelo IPCA, INPC ou IGP-M, comparação de propostas, carta de aviso pronta, prazos no Google Agenda e no Outlook, e planilha
para importar e baixar. **O que falta:** avisos por e-mail, envio de arquivos e cobrança dos planos.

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

## Publicar de graça

Usa a Vercel para o site e a Neon para o banco, as duas no plano gratuito. O da Vercel só aceita projetos
pessoais e sem fins comerciais.

1. Na Vercel, em **Storage**, crie um banco **Neon** gratuito na região de São Paulo, sem o login deles.
2. Importe este repositório, com `frontend` em **Root Directory**, e cadastre em **Environment Variables**:

| Nome | Valor |
|---|---|
| `BETTER_AUTH_SECRET` | resultado de `npx auth@latest secret`, diferente do seu computador |
| `BETTER_AUTH_URL` | endereço do site, como `https://vigente-contratos.vercel.app` |

3. Conecte o banco ao projeto. A Vercel preenche `DATABASE_URL` (com pool) e `DATABASE_URL_UNPOOLED`
   (direto, usado para criar as tabelas). A primeira publicação falha sem o banco: publique de novo.

Cada envio para a `main` cria as tabelas que faltam e publica. Outros ramos não são publicados, para não
mexerem no banco de verdade. Mudou uma variável? Só vale depois de publicar de novo.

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
- **Dinheiro em centavos inteiros:** sem erro de arredondamento.
- **Valores protegidos:** para o leitor, valores e link do documento nem saem do banco.

## Tecnologias

Next.js, TypeScript, PostgreSQL, Prisma, Better Auth, Tailwind, Vitest e Playwright.
