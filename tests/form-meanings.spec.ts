import { test, expect } from "@playwright/test";
test.use({ viewport: { width: 375, height: 812 } });
const words = [
  {
    meaning_vi: "Sự tự tin",
    noun: ["confidence"],
    adjective: ["confident", "self-confident"],
    adverb: ["confidently", "self-confidently"],
    verb: [],
  },
];
test("all adjective/adverb inputs have Vietnamese prompts, drafts persist, exact grading and old checked labels are repaired", async ({
  page,
}) => {
  let calls = 0;
  await page.route("**/api/**", (r) => {
    calls++;
    void r.abort();
  });
  await page.goto("/word-families");
  await page
    .locator('input[type="file"]')
    .setInputFiles({
      name: "confidence.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(words)),
    });
  await page
    .getByRole("button", { name: "Xác nhận nhập", exact: true })
    .click();
  await page.getByRole("tab", { name: "Practice", exact: true }).click();
  await page
    .getByRole("button", { name: "Bắt đầu luyện", exact: true })
    .click();
  const answers = {
    "Noun · sự tự tin": "confidence",
    "Adjective · tự tin": "confident",
    "Adjective · tự tin vào bản thân": "  SELF-CONFIDENT  ",
    "Adverb · một cách tự tin": "confidently",
    "Adverb · một cách tự tin vào bản thân": "self-confidantly",
  };
  const order = await page
    .locator("form input")
    .evaluateAll((els) => els.map((el) => el.getAttribute("aria-label")));
  for (const [label, answer] of Object.entries(answers))
    await page.getByLabel(label, { exact: true }).fill(answer);
  expect(
    await page
      .locator("form input")
      .evaluateAll((els) => els.map((el) => el.getAttribute("aria-label"))),
  ).toEqual(order);
  await expect(page.getByLabel("Nhóm nghĩa sau kiểm tra")).toHaveCount(0);
  await page
    .getByRole("button", { name: "Lưu và về thiết lập", exact: true })
    .click();
  await page.reload();
  await page.getByRole("tab", { name: "Practice", exact: true }).click();
  await expect(
    page.getByLabel("Adjective · tự tin vào bản thân", { exact: true }),
  ).toHaveValue("  SELF-CONFIDENT  ");
  await page
    .getByRole("heading", { name: "Câu 1/1", exact: true })
    .scrollIntoViewIfNeeded();
  await page.screenshot({
    path: test.info().outputPath("confidence-prompts.png"),
    fullPage: true,
  });
  await page
    .getByRole("button", { name: "Check Answers", exact: true })
    .click();
  await expect(
    page.getByLabel("Adverb · một cách tự tin vào bản thân", { exact: true }),
  ).toHaveAttribute("aria-invalid", "true");
  await expect(
    page.getByLabel("Adjective · tự tin vào bản thân", { exact: true }),
  ).not.toHaveAttribute("aria-invalid", "true");
  await page.screenshot({
    path: test.info().outputPath("confidence-feedback.png"),
    fullPage: true,
  });
  await page.getByRole("button", { name: "Xem kết quả", exact: true }).click();
  await expect(page.getByText(/4\/5 điểm/).first()).toBeVisible();
  await page.screenshot({
    path: test.info().outputPath("confidence-results.png"),
    fullPage: true,
  });
  // Simulate an old checked session with an unnamed second adjective.
  await page.evaluate(async () => {
    const d = await new Promise<IDBDatabase>((resolve) => {
      const r = indexedDB.open("ielts-grammar-mastery");
      r.onsuccess = () => resolve(r.result);
    });
    await new Promise<void>((resolve, reject) => {
      const tx = d.transaction("wordFamilyRuns", "readwrite"),
        store = tx.objectStore("wordFamilyRuns"),
        request = store.openCursor();
      request.onsuccess = () => {
        const c = request.result;
        if (!c) return;
        const run = c.value;
        const slot = run.questions[0].slots.find((s: { accepted: string[] }) =>
          s.accepted.includes("self-confident"),
        );
        slot.meaning_vi = "";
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
  await page
    .getByRole("button", { name: /^Mở phiên/ })
    .first()
    .click();
  await expect(page.getByText(/4\/5 điểm/).first()).toBeVisible();
  expect(calls).toBe(0);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
test("edits a custom adjective meaning, persists after reload and uses it as the independent prompt", async ({
  page,
}) => {
  await page.goto("/word-families");
  await page
    .locator('input[type="file"]')
    .setInputFiles({
      name: "confidence.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(words)),
    });
  await page
    .getByRole("button", { name: "Xác nhận nhập", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Sửa Sự tự tin", exact: true })
    .click();
  await page
    .getByLabel("Nghĩa Adjective: self-confident", { exact: true })
    .fill("tự tin ở bản thân mình");
  await page
    .getByRole("button", { name: "Lưu word family", exact: true })
    .click();
  await expect(
    page.getByText("Đã lưu word family.", { exact: true }),
  ).toBeVisible();
  await page.reload();
  await page
    .getByRole("button", { name: "Sửa Sự tự tin", exact: true })
    .click();
  await expect(
    page.getByLabel("Nghĩa Adjective: self-confident", { exact: true }),
  ).toHaveValue("tự tin ở bản thân mình");
  await page
    .getByRole("button", { name: "Hủy chỉnh sửa", exact: true })
    .click();
  await page.getByRole("tab", { name: "Practice", exact: true }).click();
  await page
    .getByRole("button", { name: "Bắt đầu luyện", exact: true })
    .click();
  await expect(
    page.getByLabel("Adjective · tự tin ở bản thân mình", { exact: true }),
  ).toBeVisible();
});
