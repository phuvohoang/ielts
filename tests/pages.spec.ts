import { test, expect } from "@playwright/test";
test("Pages serves the four-skill workspace and redirects old theory deep links", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/ielts/");
  await expect(
    page.getByRole("heading", { name: "Hôm nay bạn muốn luyện gì?" }),
  ).toBeVisible();
  await expect(page.locator(".home-skill-link")).toHaveCount(4);
  const currentUrl = page.url();
  await page
    .getByRole("link", { name: "Skip to content", exact: true })
    .focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(currentUrl);
  await expect(page.getByRole("main")).toBeFocused();
  await page.goto("/ielts/#/learn/sentence-foundations-01");
  await expect(page).toHaveURL(/#\/grammar$/);
  await expect(
    page.getByRole("button", { name: "Generate Practice", exact: true }),
  ).toBeEnabled();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "IELTS Grammar Practice", exact: true }),
  ).toBeVisible();
  for (const skill of ["listening", "reading", "writing"]) {
    await page.goto(`/ielts/#/${skill}`);
    await expect(
      page.getByRole("button", { name: "Tạo bài bằng AI", exact: true }),
    ).toBeEnabled();
    await page.reload();
    await expect(
      page.getByRole("heading", { name: "Tạo bài luyện", exact: true }),
    ).toBeVisible();
  }
  await page.goto("/ielts/#/collocations");
  await expect(
    page.getByRole("heading", { name: "Collocations", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Thêm vào thư viện", exact: true }),
  ).toBeEnabled();
  await page.reload();
  await expect(
    page.getByRole("tab", { name: "Luyện tập", exact: true }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});
