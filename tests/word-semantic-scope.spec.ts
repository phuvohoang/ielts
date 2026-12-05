import { test, expect } from "@playwright/test";
import { selectValue } from "./astryx";
test.use({ viewport: { width: 375, height: 812 } });
test("B2 curated preview, independent meanings in all classes, fixed order, local scoring and persistent review at 375px", async ({
  page,
}) => {
  let calls = 0;
  await page.route("**/api/**", (r) => {
    calls++;
    void r.abort();
  });
  await page.goto("/word-families");
  await page
    .getByRole("button", {
      name: "Xem trước bộ từ thông dụng tối đa B2",
      exact: true,
    })
    .click();
  await expect(page.getByText("98 mục mới", { exact: false })).toBeVisible();
  await expect(
    page.getByRole("table", { name: "Word Library", exact: true }),
  ).toHaveCount(0);
  await page
    .getByRole("button", { name: "Xác nhận nhập", exact: true })
    .click();
  await page.getByLabel("Tìm từ hoặc nghĩa tiếng Việt").fill("directly");
  const row = page
    .getByRole("table", { name: "Word Library", exact: true })
    .getByRole("row")
    .nth(1);
  await row.getByRole("checkbox").check();
  await page
    .getByRole("button", { name: "Practice selected words (1)", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Bắt đầu luyện", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Câu 1/1", exact: true }),
  ).toBeVisible();
  const fields = page
    .getByRole("tabpanel", { name: "Practice", exact: true })
    .locator("form input");
  await page.screenshot({
    path: test.info().outputPath("semantic-practice-375.png"),
    fullPage: true,
  });
  const names = await fields.evaluateAll((els) =>
    els.map((e) => e.getAttribute("aria-label")),
  );
  expect(names).toEqual([
    "Noun · sự chỉ đạo",
    "Adjective · gián tiếp",
    "Adverb · đi thẳng không qua trung gian",
    "Adverb · ngay lập tức",
    "Verb · chỉ đường",
    "Verb · điều hành",
  ]);
  const answers = [
    "direction",
    "indirect",
    "directly",
    "directly",
    "direct",
    "direct",
  ];
  for (let i = 0; i < answers.length; i++) await fields.nth(i).fill(answers[i]);
  expect(
    await fields.evaluateAll((els) =>
      els.map((e) => e.getAttribute("aria-label")),
    ),
  ).toEqual(names);
  await page.reload();
  await page.getByRole("tab", { name: "Practice", exact: true }).click();
  await expect(fields.nth(2)).toHaveValue("directly");
  await expect(page.getByLabel("Nhóm nghĩa sau kiểm tra")).toHaveCount(0);
  await page
    .getByRole("button", { name: "Check Answers", exact: true })
    .click();
  await expect(fields.nth(2)).toHaveAttribute("aria-invalid", "true");
  await expect(fields.nth(3)).not.toHaveAttribute("aria-invalid", "true");
  await expect(page.getByLabel("Nhóm nghĩa sau kiểm tra")).toContainText(
    "đi thẳng không qua trung gian: direct",
  );
  await expect(fields.nth(2)).toHaveValue("directly");
  await page.screenshot({
    path: test.info().outputPath("semantic-feedback-375.png"),
    fullPage: true,
  });
  await page.getByRole("button", { name: "Xem kết quả", exact: true }).click();
  await expect(page.getByText(/5\/6 điểm/).first()).toBeVisible();
  await expect(
    page.getByText("Adverb: 1/2 · 50%", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Retry Incorrect Words", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Câu 1/1", exact: true }),
  ).toBeVisible();
  await page.getByRole("tab", { name: "Word Library", exact: true }).click();
  await expect(
    page.getByText("1 word families đã chọn", { exact: true }),
  ).toBeVisible();
  expect(calls).toBe(0);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: test.info().outputPath("semantic-library-375.png"),
    fullPage: true,
  });
});
test("unapproved forms stay stored but cannot start Recall; AI context still offers B1/B2 only", async ({
  page,
}) => {
  await page.goto("/word-families");
  await page.locator('input[type="file"]').setInputFiles({
    name: "advanced.json",
    mimeType: "application/json",
    buffer: Buffer.from(
      JSON.stringify([
        {
          meaning_vi: "Chưa duyệt",
          noun: ["epistemology"],
          adjective: [],
          verb: [],
          adverb: [],
        },
      ]),
    ),
  });
  await page
    .getByRole("button", { name: "Xác nhận nhập", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Sửa Chưa duyệt", exact: true }),
  ).toBeVisible();
  await page.getByRole("tab", { name: "Practice", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Bắt đầu luyện", exact: true }),
  ).toBeDisabled();
  await selectValue(
    page.getByRole("combobox", { name: "Loại bài tập", exact: true }),
    "context",
  );
  const level = page.getByRole("combobox", {
    name: "Độ khó ngữ cảnh",
    exact: true,
  });
  await level.click();
  await expect(
    page.getByRole("option", { name: "C1", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("option", { name: "C2", exact: true }),
  ).toHaveCount(0);
  await page.keyboard.press("Escape");
});

test("organization nouns have separate Vietnamese prompts while existing adjective/adverb inputs remain usable", async ({
  page,
}) => {
  let calls = 0;
  await page.route("**/api/**", (r) => {
    calls++;
    void r.abort();
  });
  await page.goto("/word-families");
  await page.locator('input[type="file"]').setInputFiles({
    name: "organization.json",
    mimeType: "application/json",
    buffer: Buffer.from(
      JSON.stringify([
        {
          meaning_vi: "Sự tổ chức",
          noun: ["organization", "organizer"],
          adjective: ["organized"],
          adverb: ["organizationally"],
          verb: ["organize"],
        },
      ]),
    ),
  });
  await page
    .getByRole("button", { name: "Xác nhận nhập", exact: true })
    .click();
  await page.getByRole("tab", { name: "Practice", exact: true }).click();
  await page
    .getByRole("button", { name: "Bắt đầu luyện", exact: true })
    .click();
  await expect(
    page.getByLabel("Noun · sự tổ chức", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByLabel("Noun · người tổ chức", { exact: true }),
  ).toBeVisible();
  await page
    .getByLabel("Adjective · có tổ chức / ngăn nắp", { exact: true })
    .fill("organized");
  await expect(
    page.getByLabel("Adverb · về mặt tổ chức", { exact: true }),
  ).toHaveCount(0);
  await page
    .getByLabel("Noun · sự tổ chức", { exact: true })
    .fill("organization");
  await page
    .getByLabel("Noun · người tổ chức", { exact: true })
    .fill("organizer");
  await page.getByLabel("Verb · tổ chức", { exact: true }).fill("organize");
  await page.reload();
  await page.getByRole("tab", { name: "Practice", exact: true }).click();
  await expect(
    page.getByLabel("Adjective · có tổ chức / ngăn nắp", { exact: true }),
  ).toHaveValue("organized");
  await expect(
    page.getByLabel("Adverb · về mặt tổ chức", { exact: true }),
  ).toHaveCount(0);
  await page
    .getByRole("button", { name: "Check Answers", exact: true })
    .click();
  await page.getByRole("button", { name: "Xem kết quả", exact: true }).click();
  await expect(page.getByText(/4\/4 điểm/).first()).toBeVisible();
  expect(calls).toBe(0);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
