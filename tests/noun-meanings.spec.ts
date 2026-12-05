import { test, expect } from "@playwright/test";
test.use({ viewport: { width: 375, height: 812 } });
const data = {
  meaning_vi: "Sự tổ chức",
  noun: ["organization", "organizer"],
  adjective: ["organized"],
  adverb: [],
  verb: ["organize"],
};
async function importWords(
  page: import("@playwright/test").Page,
  noun = data.noun,
) {
  await page.goto("/word-families");
  await page.locator('input[type="file"]').setInputFiles({
    name: "organization.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify([{ ...data, noun }])),
  });
  await page
    .getByRole("button", { name: "Xác nhận nhập", exact: true })
    .click();
}
test("repairs an old unnamed organizer draft and displays Vietnamese prompts for both nouns without losing answers", async ({
  page,
}) => {
  let calls = 0;
  await page.route("**/api/**", (r) => {
    calls++;
    void r.abort();
  });
  await importWords(page);
  await page.getByRole("tab", { name: "Practice", exact: true }).click();
  await page
    .getByRole("button", { name: "Bắt đầu luyện", exact: true })
    .click();
  await page
    .getByLabel("Noun · sự tổ chức", { exact: true })
    .fill("organization");
  await page
    .getByLabel("Noun · người tổ chức", { exact: true })
    .fill("  ORGANIZER  ");
  await page
    .getByLabel("Adjective · có tổ chức / ngăn nắp", { exact: true })
    .fill("organized");
  await page.getByLabel("Verb · tổ chức", { exact: true }).fill("organize");
  // Flush the draft through the existing guarded action before simulating the old format.
  await page
    .getByRole("button", { name: "Lưu và về thiết lập", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Bắt đầu luyện", exact: true }),
  ).toBeEnabled();
  await page.evaluate(async () => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const r = indexedDB.open("ielts-grammar-mastery");
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    });
    await new Promise<void>((resolve, reject) => {
      const tx = database.transaction("wordFamilyRuns", "readwrite"),
        store = tx.objectStore("wordFamilyRuns"),
        r = store.openCursor();
      r.onsuccess = () => {
        const c = r.result;
        if (!c) return;
        const run = c.value,
          q = run.questions[0];
        const noun = q.slots.find((s: { accepted: string[] }) =>
          s.accepted.includes("organizer"),
        );
        q.variantAnswers["library-noun"] = q.variantAnswers[noun.id];
        delete q.variantAnswers[noun.id];
        noun.id = "library-noun";
        noun.meaning_vi = "";
        c.update(run);
        c.continue();
      };
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
    });
    database.close();
  });
  await page.reload();
  await page.getByRole("tab", { name: "Practice", exact: true }).click();
  await expect(
    page.getByLabel("Noun · sự tổ chức", { exact: true }),
  ).toHaveValue("organization");
  await expect(
    page.getByLabel("Noun · người tổ chức", { exact: true }),
  ).toHaveValue("  ORGANIZER  ");
  await expect(
    page.getByRole("textbox", { name: "Noun", exact: true }),
  ).toHaveCount(0);
  await page
    .getByRole("heading", { name: "Câu 1/1", exact: true })
    .scrollIntoViewIfNeeded();
  await page.screenshot({
    path: test.info().outputPath("organization-prompts-375.png"),
  });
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
test("saves a Vietnamese meaning for a future custom noun in the existing editor and restores it after refresh", async ({
  page,
}) => {
  await importWords(page, [...data.noun, "reviewer"]);
  await page
    .getByRole("button", { name: "Sửa Sự tổ chức", exact: true })
    .click();
  await page
    .getByLabel("Nghĩa Noun: reviewer", { exact: true })
    .fill("người duyệt");
  await page
    .getByRole("button", { name: "Lưu word family", exact: true })
    .click();
  await expect(
    page.getByText("Đã lưu word family.", { exact: true }),
  ).toBeVisible();
  await page.reload();
  await page
    .getByRole("button", { name: "Sửa Sự tổ chức", exact: true })
    .click();
  await expect(
    page.getByLabel("Nghĩa Noun: reviewer", { exact: true }),
  ).toHaveValue("người duyệt");
  await page
    .getByRole("button", { name: "Hủy chỉnh sửa", exact: true })
    .click();
  await page.getByRole("tab", { name: "Practice", exact: true }).click();
  await page
    .getByRole("button", { name: "Bắt đầu luyện", exact: true })
    .click();
  await expect(
    page.getByLabel("Noun · người duyệt", { exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("textbox", { name: "Noun", exact: true }),
  ).toHaveCount(0);
});
