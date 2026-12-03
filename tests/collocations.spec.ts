import { test, expect } from "@playwright/test";
import { selectValue } from "./astryx";
test("stores bilingual collocations, practises Vi to En privately, resumes and retries mistakes", async ({
  page,
}) => {
  let aiCalls = 0;
  await page.route("**/api/**", (route) => {
    aiCalls++;
    void route.abort();
  });
  await page.goto("/");
  if (page.viewportSize()!.width < 600)
    await page
      .getByRole("button", { name: "Toggle navigation", exact: true })
      .click();
  await page.getByRole("link", { name: "Collocations", exact: true }).click();
  await expect(page.locator("dialog[open]")).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: "Collocations", exact: true }),
  ).toBeVisible();
  await page
    .locator("summary")
    .filter({ hasText: "Thêm một collocation" })
    .click();
  for (const [vi, en] of [
    ["mưa to", "heavy rain"],
    ["đưa ra quyết định", "make a decision | reach a decision"],
  ]) {
    await page
      .getByRole("textbox", { name: "Nghĩa tiếng Việt", exact: true })
      .fill(vi);
    await page
      .getByRole("textbox", { name: "Cụm tiếng Anh", exact: true })
      .fill(en);
    await page
      .getByRole("button", { name: "Thêm vào thư viện", exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: /Thư viện · .* collocations/ }),
    ).toContainText(vi === "mưa to" ? "1 collocations" : "2 collocations");
  }
  await page.reload();
  await page.getByRole("tab", { name: "Luyện tập", exact: true }).click();
  await expect(page.getByText(/chỉ có 2 cụm từ/)).toBeVisible();
  await page
    .getByRole("button", { name: "Bắt đầu luyện collocations", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Câu 1/2", exact: true }),
  ).toBeVisible();
  await expect(page.getByText("heavy rain", { exact: true })).not.toBeVisible();
  await expect(page.getByText(/Đáp án:/)).not.toBeVisible();
  await page.screenshot({
    path: `test-results/collocations-practice-${test.info().project.name}.png`,
  });
  const answer = page.getByRole("textbox", {
    name: "Câu trả lời tiếng Anh",
    exact: true,
  });
  await answer.fill("my misspelling");
  await expect(
    page.getByRole("button", { name: "Kiểm tra đáp án", exact: true }),
  ).toBeEnabled();
  await page.goto("/");
  await page
    .getByRole("link", { name: "Tiếp tục bài học", exact: true })
    .click();
  await page.reload();
  await expect(answer).toHaveValue("my misspelling");
  await page
    .getByRole("button", { name: "Kiểm tra đáp án", exact: true })
    .click();
  await expect(page.getByText("Chưa đúng", { exact: true })).toBeVisible();
  await expect(page.getByText(/Đáp án:/)).toBeVisible();
  await page
    .getByRole("button", { name: "Câu tiếp theo", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Câu 2/2", exact: true }),
  ).toBeVisible();
  const rain = await page
    .getByRole("heading", { name: "mưa to", exact: true })
    .count();
  await answer.fill(rain ? "  HEAVY   RAIN  " : " REACH   A DECISION ");
  await page
    .getByRole("button", { name: "Kiểm tra đáp án", exact: true })
    .click();
  await expect(page.getByText("Đúng", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Xem kết quả", exact: true }).click();
  await expect(
    page.getByText("1/2 điểm · Độ chính xác 50%", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Luyện tiếp", exact: true }).click();
  await selectValue(
    page.getByRole("combobox", { name: "Nguồn collocations", exact: true }),
    "incorrect",
  );
  await page
    .getByRole("button", { name: "Bắt đầu luyện collocations", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Câu 1/1", exact: true }),
  ).toBeVisible();
  const rainRetry = await page
    .getByRole("heading", { name: "mưa to", exact: true })
    .count();
  await answer.fill(rainRetry ? "heavy rain" : "make a decision");
  await page
    .getByRole("button", { name: "Kiểm tra đáp án", exact: true })
    .click();
  await page.getByRole("button", { name: "Xem kết quả", exact: true }).click();
  await expect(
    page.getByText("1/1 điểm · Độ chính xác 100%", { exact: true }),
  ).toBeVisible();
  expect(aiCalls).toBe(0);
});
test("edits, searches, confirms deletion and preserves the saved library", async ({
  page,
}) => {
  await page.goto("/collocations");
  await page
    .locator("summary")
    .filter({ hasText: "Thêm một collocation" })
    .click();
  await page
    .getByRole("textbox", { name: "Nghĩa tiếng Việt", exact: true })
    .fill("đưa ra quyết định");
  await page
    .getByRole("textbox", { name: "Cụm tiếng Anh", exact: true })
    .fill("make a decision");
  await page
    .getByRole("button", { name: "Thêm vào thư viện", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Sửa đưa ra quyết định", exact: true })
    .click();
  await expect(
    page.getByRole("textbox", { name: "Nghĩa tiếng Việt", exact: true }),
  ).toBeFocused();
  await page
    .getByRole("textbox", { name: "Cụm tiếng Anh", exact: true })
    .fill("reach a decision");
  await page.getByRole("button", { name: "Lưu thay đổi", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Thêm collocation", exact: true }),
  ).toBeVisible();
  await expect(
    page
      .getByRole("table", { name: "Thư viện Collocations" })
      .getByText("reach a decision", { exact: true }),
  ).toBeVisible();
  await page.reload();
  await page
    .getByRole("textbox", { name: "Tìm collocation", exact: true })
    .fill("REACH");
  await expect(
    page
      .getByRole("table", { name: "Thư viện Collocations" })
      .getByText("reach a decision", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Xóa đưa ra quyết định", exact: true })
    .click();
  await page.getByRole("button", { name: "Hủy", exact: true }).click();
  await expect(
    page.getByRole("table", { name: "Thư viện Collocations" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Xóa đưa ra quyết định", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Xóa collocation", exact: true })
    .click();
  await expect(
    page.getByRole("heading", {
      name: "Thư viện · 0 collocations",
      exact: true,
    }),
  ).toBeVisible();
  await page.getByRole("tab", { name: "Luyện tập", exact: true }).click();
  await expect(
    page.getByRole("button", {
      name: "Bắt đầu luyện collocations",
      exact: true,
    }),
  ).toBeDisabled();
});

test("bulk paste previews before saving, blocks malformed lines, updates matches and persists", async ({
  page,
}) => {
  await page.goto("/collocations");
  await page
    .locator("summary")
    .filter({ hasText: "Nhập nhiều collocations" })
    .click();
  const paste = page.getByRole("textbox", {
    name: "Dán nhiều collocations",
    exact: true,
  });
  await expect(
    page.getByRole("combobox", { name: "Thứ tự cột", exact: true }),
  ).toContainText("Anh → Việt");
  await paste.fill(
    "heavy rain = mưa to\nmake a decision = đưa ra quyết định\nbroken line",
  );
  await page
    .getByRole("button", { name: "Xem trước dữ liệu dán", exact: true })
    .click();
  await expect(
    page.getByRole("heading", {
      name: "Thư viện · 0 collocations",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Xác nhận nhập 2 mục", exact: true }),
  ).toBeDisabled();
  await paste.fill("heavy rain = mưa to\nmake a decision = đưa ra quyết định");
  await page
    .getByRole("button", { name: "Xem trước dữ liệu dán", exact: true })
    .click();
  await expect(
    page
      .getByRole("table", { name: "Xem trước Collocations" })
      .getByRole("columnheader"),
  ).toHaveText(["Dòng", "English", "Tiếng Việt", "Trạng thái"]);
  await page
    .getByRole("button", { name: "Xác nhận nhập 2 mục", exact: true })
    .click();
  await expect(
    page.getByRole("heading", {
      name: "Thư viện · 2 collocations",
      exact: true,
    }),
  ).toBeVisible();
  await paste.fill(
    "torrential rain\tmưa to\nmake a decision = đưa ra quyết định",
  );
  await page
    .getByRole("button", { name: "Xem trước dữ liệu dán", exact: true })
    .click();
  await expect(
    page.getByText("0 mục mới · 1 cập nhật · 1 trùng không đổi · 0 dòng lỗi", {
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Xác nhận nhập 1 mục", exact: true })
    .click();
  await expect(
    page.getByRole("status").filter({ hasText: "Đã lưu 1 collocations" }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page
      .getByRole("table", { name: "Thư viện Collocations", exact: true })
      .getByText("torrential rain", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", {
      name: "Thư viện · 2 collocations",
      exact: true,
    }),
  ).toBeVisible();
});

test("ignores pasted column headers so they never become practice questions", async ({
  page,
}) => {
  await page.goto("/collocations");
  await page
    .locator("summary")
    .filter({ hasText: "Nhập nhiều collocations" })
    .click();
  await page
    .getByRole("textbox", { name: "Dán nhiều collocations", exact: true })
    .fill("Collocation\tNghĩa\nheavy rain\tmưa to");
  await page
    .getByRole("button", { name: "Xem trước dữ liệu dán", exact: true })
    .click();
  await expect(
    page.getByText("Tiêu đề — bỏ qua", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Xác nhận nhập 1 mục", exact: true })
    .click();
  await expect(
    page.getByRole("heading", {
      name: "Thư viện · 1 collocations",
      exact: true,
    }),
  ).toBeVisible();
  await page.getByRole("tab", { name: "Luyện tập", exact: true }).click();
  await page
    .getByRole("button", { name: "Bắt đầu luyện collocations", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Câu 1/1", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "mưa to", exact: true }),
  ).toBeVisible();
});

test("repairs a saved session containing an imported header without losing real answers", async ({
  page,
}) => {
  await page.goto("/collocations");
  await expect(
    page.getByRole("heading", {
      name: "Thư viện · 0 collocations",
      exact: true,
    }),
  ).toBeVisible();
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const request = indexedDB.open("ielts-grammar-mastery");
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const database = request.result,
            tx = database.transaction(
              ["collocations", "collocationRuns"],
              "readwrite",
            );
          const first = {
              id: "first",
              meaning_vi: "mưa to",
              english: ["heavy rain"],
              updatedAt: 1,
            },
            header = {
              id: "header",
              meaning_vi: "Nghĩa",
              english: ["Collocation"],
              updatedAt: 2,
            },
            last = {
              id: "last",
              meaning_vi: "ngủ ngon",
              english: ["sleep well"],
              updatedAt: 3,
            };
          for (const item of [first, header, last])
            tx.objectStore("collocations").put(item);
          tx.objectStore("collocationRuns").put({
            id: "legacy",
            items: [first, header, last],
            answers: ["heavy rain", "meaning", "sleep"],
            checked: [true, true, false],
            index: 1,
            completed: false,
            updatedAt: 4,
          });
          tx.oncomplete = () => {
            database.close();
            resolve();
          };
          tx.onabort = () => {
            database.close();
            reject(tx.error);
          };
        };
      }),
  );
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Câu 2/2", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "ngủ ngon", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Nghĩa", exact: true }),
  ).toHaveCount(0);
  const answer = page.getByRole("textbox", {
    name: "Câu trả lời tiếng Anh",
    exact: true,
  });
  await expect(answer).toHaveValue("sleep");
  await answer.fill("sleep well");
  await page
    .getByRole("button", { name: "Kiểm tra đáp án", exact: true })
    .click();
  await page.getByRole("button", { name: "Xem kết quả", exact: true }).click();
  await expect(
    page.getByText("2/2 điểm · Độ chính xác 100%", { exact: true }),
  ).toBeVisible();
  await page.reload();
  await page.getByRole("tab", { name: "Thư viện", exact: true }).click();
  await expect(
    page.getByRole("heading", {
      name: "Thư viện · 2 collocations",
      exact: true,
    }),
  ).toBeVisible();
});
