import { formatPlainDate } from "@vigente/backend/domain/dates";
import { expect } from "@playwright/test";
import { addContract, createCompany, daysFromNow, fillContract, invite, sideScroll, test } from "./helpers";

const br = (days: number) => formatPlainDate(daysFromNow(days));

test("cadastra, renegocia, renova e encerra um contrato", async ({ page }) => {
  await createCompany(page);
  await page.getByRole("link", { name: "Novo contrato" }).click();
  await fillContract(page);
  await expect(page.getByText(`Data limite para decidir: ${br(10)}`)).toBeVisible();
  expect(await sideScroll(page)).toBe(0);
  await page.getByRole("button", { name: "Cadastrar contrato" }).click();

  await expect(page.getByTestId("situacao")).toHaveText("Decidir em breve");
  await expect(page.getByText(`Decida até ${br(10)}, em 10 dias`)).toBeVisible();
  await expect(page.getByText(/R\$\s3\.200,00 por mês/)).toBeVisible();

  await page.getByRole("button", { name: "Renegociar" }).click();
  await page.getByLabel("O que vai ser negociado").fill("Reajuste menor");
  await page.getByRole("button", { name: "Marcar renegociação" }).click();
  await expect(page.getByText("Em renegociação")).toBeVisible();

  await page.getByRole("button", { name: "Renovar" }).click();
  await page.getByLabel("Novo valor").fill("3.000,00");
  await page.getByRole("button", { name: "Confirmar renovação" }).click();
  await expect(page.getByTestId("situacao")).toHaveText("Em dia");
  await expect(page.getByRole("heading", { name: "Períodos anteriores" })).toBeVisible();
  await expect(page.getByText(/R\$\s3\.000,00 por mês/)).toBeVisible();
  expect(await sideScroll(page)).toBe(0);

  await page.getByRole("button", { name: "Encerrar" }).click();
  await page.getByLabel("Motivo do encerramento").fill("Mudança");
  await page.getByRole("button", { name: "Confirmar encerramento" }).click();
  await expect(page.getByTestId("situacao")).toHaveText("A encerrar");
  await page.getByRole("button", { name: "Desfazer encerramento" }).click();
  await page.getByRole("button", { name: "Confirmar" }).click();
  await expect(page.getByTestId("situacao")).toHaveText("Em dia");
  await page.getByText("Ver mais 2").click();
  await expect(page.getByRole("list", { name: "Histórico" }).getByRole("listitem")).toHaveCount(5);
});

test("painel, busca e filtros", async ({ page }) => {
  await createCompany(page);
  await expect(page.getByText("Nenhum contrato cadastrado.")).toBeVisible();
  await addContract(page);
  await addContract(page, { title: "Seguro", endsIn: 300 });
  await page.goto("/painel");
  const urgent = page.getByRole("list", { name: "Decidir primeiro" });
  await expect(urgent.getByRole("listitem")).toHaveCount(1);
  await expect(urgent).toContainText("Aluguel da loja");
  await expect(page.getByText(/^R\$\s6\.400$/)).toBeVisible();
  await page.getByText("Ver os próximos 12 meses").click();
  await expect(page.getByRole("list", { name: "Próximos 12 meses" }).getByRole("listitem")).toHaveCount(2);
  expect(await sideScroll(page)).toBe(0);

  await page.getByRole("link", { name: "Contratos", exact: true }).click();
  await page.getByLabel("Buscar").fill("SEGURO");
  await page.getByRole("button", { name: "Buscar", exact: true }).click();
  await expect(page.getByText("1 contrato encontrado")).toBeVisible();
  await page.getByRole("link", { name: "Limpar filtros" }).click();
  await expect(page.getByLabel("Buscar")).toHaveValue("");
  await page.getByText("Mais filtros").click();
  await page.getByLabel("Situação").selectOption("DECIDIR");
  await page.getByRole("button", { name: "Buscar", exact: true }).click();
  await expect(page.getByRole("list", { name: "Contratos" })).toContainText("Aluguel da loja");
  await expect(page.getByRole("list", { name: "Contratos" }).getByRole("listitem")).toHaveCount(1);
  expect(await sideScroll(page)).toBe(0);
});

test("leitor não vê valores nem ações, e o que cria não abre", async ({ page, browser }) => {
  await createCompany(page);
  await addContract(page);
  const url = page.url();
  const reader = await invite(browser, page, "LEITOR", "Bia");
  await reader.goto(url);
  await expect(reader.getByRole("heading", { name: "Aluguel da loja" })).toBeVisible();
  // O código da página inteira, não só o que aparece.
  expect(await reader.content()).not.toMatch(/3\.200|320000|3200/);
  await expect(reader.getByRole("button", { name: "Renovar" })).toHaveCount(0);
  await expect(reader.getByRole("link", { name: "Editar" })).toHaveCount(0);
  for (const path of ["/contratos/novo", `${new URL(url).pathname}/editar`]) {
    await reader.goto(path);
    await expect(reader.getByText("Você não tem acesso a esta página.")).toBeVisible();
  }
});

test("erro mantém o que foi digitado", async ({ page }) => {
  await createCompany(page);
  await page.goto("/contratos/novo");
  await fillContract(page);
  await page.getByLabel("Categoria").selectOption("SEGUROS");
  await page.getByLabel("Valor em reais").fill("caro");
  await page.getByLabel("Observações").fill("Texto longo");
  await page.getByRole("button", { name: "Cadastrar contrato" }).click();
  await expect(page.getByText("Confira o valor. Exemplo: 1.250,00.")).toBeVisible();
  await expect(page.getByLabel("Nome do contrato")).toHaveValue("Aluguel da loja");
  await expect(page.getByLabel("Categoria")).toHaveValue("SEGUROS");
  await expect(page.getByLabel("Observações")).toHaveValue("Texto longo");
  await expect(page.getByLabel("Renova sozinho")).toBeChecked();
});

test("quem edita é avisado se um colega mudou o contrato", async ({ page, browser }) => {
  await createCompany(page);
  await addContract(page);
  const url = page.url();
  const manager = await invite(browser, page, "GESTOR", "Beto");
  await manager.goto(`${url}/editar`);
  await manager.getByLabel("Observações").fill("Do Beto");

  await page.goto(`${url}/editar`);
  await page.getByLabel("Dias de aviso").fill("20");
  await page.getByRole("button", { name: "Salvar alterações" }).click();
  await expect(page.getByText(`Decida até ${br(20)}, em 20 dias`)).toBeVisible();

  await manager.getByRole("button", { name: "Salvar alterações" }).click();
  await expect(manager.getByText(/Outra pessoa alterou este contrato/)).toBeVisible();
  await expect(manager.getByText(/Dias de aviso\), por Ana Lima/)).toBeVisible();
  await expect(manager.getByLabel("Observações")).toHaveValue("Do Beto");
  await manager.getByRole("button", { name: "Descartar e ver o atual" }).click();
  await expect(manager.getByLabel("Dias de aviso")).toHaveValue("20");
  await manager.getByLabel("Observações").fill("De novo");
  await manager.getByRole("button", { name: "Salvar alterações" }).click();
  await expect(manager.getByText("De novo")).toBeVisible();
});

test("decisão repetida sobre versão antiga mantém o motivo escrito", async ({ page, context }) => {
  await createCompany(page);
  await addContract(page);
  const other = await context.newPage();
  await other.goto(page.url());
  await other.getByRole("button", { name: "Nova nota" }).click();
  await other.getByLabel("Nova nota").fill("Aba dois");
  await page.getByRole("button", { name: "Encerrar" }).click();
  await page.getByLabel("Motivo do encerramento").fill("Vamos mudar");
  await other.getByRole("button", { name: "Renegociar" }).click();
  await other.getByRole("button", { name: "Marcar renegociação" }).click();
  await expect(other.getByText("Em renegociação")).toBeVisible();
  await page.getByRole("button", { name: "Confirmar encerramento" }).click();
  await expect(page.getByText(/O contrato mudou desde que você abriu/)).toBeVisible();
  await expect(page.getByLabel("Motivo do encerramento")).toHaveValue("Vamos mudar");
  await page.getByRole("button", { name: "Usar os dados atuais" }).click();
  await expect(page.getByLabel("Motivo do encerramento")).toHaveValue("Vamos mudar");
  await page.getByRole("button", { name: "Confirmar encerramento" }).click();
  await expect(page.getByTestId("situacao")).toHaveText("A encerrar");
});

test("renovar não usa valor antigo depois que um colega o mudou", async ({ page, context }) => {
  await createCompany(page);
  await addContract(page);
  const other = await context.newPage();
  await other.goto(`${page.url()}/editar`);
  await page.getByRole("button", { name: "Renovar" }).click();
  await other.getByLabel("Valor em reais").fill("4.000,00");
  await other.getByRole("button", { name: "Salvar alterações" }).click();
  await expect(other.getByText(/4\.000,00 por mês/)).toBeVisible();
  // A nota atualiza a página, mas o formulário aberto ainda é o antigo.
  await page.getByRole("button", { name: "Nova nota" }).click();
  await page.getByLabel("Nova nota").fill("Oi");
  await page.getByRole("button", { name: "Adicionar nota" }).click();
  await expect(page.getByText(/4\.000,00 por mês/)).toBeVisible();
  await expect(page.getByText(/O contrato mudou desde que você abriu/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Confirmar renovação" })).toBeDisabled();
  await page.getByRole("button", { name: "Usar os dados atuais" }).click();
  await expect(page.getByLabel("Novo valor")).toHaveValue("4000,00");
  await page.getByRole("button", { name: "Confirmar renovação" }).click();
  await page.getByRole("button", { name: "Desfazer renovação" }).click();
  await page.getByRole("button", { name: "Confirmar", exact: true }).click();
  await expect(page.getByTestId("situacao")).toHaveText("Decidir em breve");
});
