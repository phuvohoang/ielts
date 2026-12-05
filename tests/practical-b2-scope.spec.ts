import { test, expect } from "@playwright/test";
test.use({ viewport: { width: 375, height: 812 } });
const data = {
  meaning_vi: "Sự khác biệt / khác nhau",
  noun: ["difference", "differentiation"],
  adjective: ["different", "differing", "differential", "differentiated"],
  adverb: ["differently", "differentially"],
  verb: ["differ", "differentiate"],
};
test("the reported imported family only practises four familiar forms, keeps the full library and original history", async ({
  page,
}) => {
  let calls = 0;
  await page.route("**/api/**", (r) => {
    calls++;
    void r.abort();
  });
  await page.goto("/word-families");
  await page.locator('input[type="file"]').setInputFiles({
    name: "difference.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify([data])),
  });
  await page
    .getByRole("button", { name: "Xác nhận nhập", exact: true })
    .click();
  await expect(
    page.getByRole("table", { name: "Word Library", exact: true }),
  ).toContainText("differentiation");
  await page
    .getByRole("checkbox", { name: `Select ${data.meaning_vi}`, exact: true })
    .check();
  await page
    .getByRole("button", { name: "Practice selected words (1)", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Bắt đầu luyện", exact: true })
    .click();
  const fields = page.locator("form input");
  await expect(fields).toHaveCount(4);
  const prompts = [
    "Noun · sự khác biệt",
    "Adjective · khác nhau",
    "Adverb · theo cách khác",
    "Verb · khác với",
  ];
  const answers = ["difference", "different", "differently", "differ"];
  for (let i = 0; i < prompts.length; i++)
    await page.getByLabel(prompts[i], { exact: true }).fill(answers[i]);
  await expect(
    page.getByLabel(
      /phân hóa|khác biệt theo từng nhóm|được phân biệt|theo mức độ khác nhau/,
    ),
  ).toHaveCount(0);
  await page
    .getByRole("button", { name: "Lưu và về thiết lập", exact: true })
    .click();
  await page.reload();
  await page.getByRole("tab", { name: "Practice", exact: true }).click();
  await expect(page.getByLabel(prompts[0], { exact: true })).toHaveValue(
    "difference",
  );
  await page
    .getByRole("heading", { name: "Câu 1/1", exact: true })
    .scrollIntoViewIfNeeded();
  await page.screenshot({
    path: test.info().outputPath("practical-b2-four-fields.png"),
    fullPage: true,
  });
  await page
    .getByRole("button", { name: "Check Answers", exact: true })
    .click();
  await page.getByRole("button", { name: "Xem kết quả", exact: true }).click();
  await expect(page.getByText(/4\/4 điểm/).first()).toBeVisible();
  await page.getByRole("tab", { name: "Word Library", exact: true }).click();
  await expect(
    page.getByRole("table", { name: "Word Library", exact: true }),
  ).toContainText("differentiation");
  await expect(
    page.getByText("1 word families đã chọn", { exact: true }),
  ).toBeVisible();
  expect(calls).toBe(0);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
test("unknown or advanced-only selected words cannot start a new session", async ({
  page,
}) => {
  await page.goto("/word-families");
  const words = [
    {
      meaning_vi: "Sự đánh giá",
      noun: ["evaluation", "evaluator"],
      adjective: ["evaluative"],
      adverb: [],
      verb: ["evaluate"],
    },
  ];
  await page.locator('input[type="file"]').setInputFiles({
    name: "advanced.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(words)),
  });
  await page
    .getByRole("button", { name: "Xác nhận nhập", exact: true })
    .click();
  await page
    .getByRole("checkbox", { name: "Select Sự đánh giá", exact: true })
    .check();
  await page
    .getByRole("button", { name: "Practice selected words (1)", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Bắt đầu luyện", exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByText(
      "Các từ đã chọn chưa có dạng từ được duyệt trong bộ tối đa B2.",
      { exact: true },
    ),
  ).toBeVisible();
});
test("an old advanced draft stays in history and cannot auto-resume as a new exercise", async ({
  page,
}) => {
  await page.goto("/word-families");
  await page
    .locator('input[type="file"]')
    .setInputFiles({
      name: "difference.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify([data])),
    });
  await page
    .getByRole("button", { name: "Xác nhận nhập", exact: true })
    .click();
  await page.getByRole("tab", { name: "Practice", exact: true }).click();
  await page
    .getByRole("button", { name: "Bắt đầu luyện", exact: true })
    .click();
  await page
    .getByLabel("Noun · sự khác biệt", { exact: true })
    .fill("difference");
  await page
    .getByRole("button", { name: "Lưu và về thiết lập", exact: true })
    .click();
  await page.evaluate(async () => {
    const d = await new Promise<IDBDatabase>((resolve) => {
      const r = indexedDB.open("ielts-grammar-mastery");
      r.onsuccess = () => resolve(r.result);
    });
    await new Promise<void>((resolve, reject) => {
      const tx = d.transaction("wordFamilyRuns", "readwrite"),
        store = tx.objectStore("wordFamilyRuns"),
        r = store.openCursor();
      r.onsuccess = () => {
        const c = r.result;
        if (!c) return;
        const run = c.value;
        delete run.scope;
        c.update(run);
        c.continue();
      };
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
    });
    d.close();
  });
  await page.reload();
  await page.getByRole("tab", { name: "Practice", exact: true }).click();
  await expect(
    page.getByText(
      "Bài cũ đã được giữ trong Lịch sử. Bắt đầu bài mới để luyện bộ từ thông dụng tối đa B2.",
      { exact: true },
    ),
  ).toBeVisible();
  await expect(page.locator("form input")).toHaveCount(0);
  await page
    .getByRole("button", { name: /^Mở phiên/ })
    .first()
    .click();
  await expect(
    page.getByRole("heading", { name: "Phiên thuộc bộ từ cũ", exact: true }),
  ).toBeVisible();
  await expect(page.locator("form input")).toHaveCount(0);
  await page
    .getByRole("button", { name: "Luyện bộ tối đa B2", exact: true })
    .click();
  await expect(page.locator("form input")).toHaveCount(4);
});
