import { selectValue } from "./astryx";
import { test, expect, type Page } from "@playwright/test";
import { parseAssessment } from "../src/lib/writing/model";
import {
  assessmentFixture,
  taskFixture,
} from "../src/lib/writing/test-support";
const essay =
  "  I has attended the event. We did a decision about the venue. I would like to suggest a change.\n";
async function api(page: Page, fail = false) {
  const submitted: string[] = [];
  let assessed = 0,
    generated = 0,
    graded = 0;
  await page.route("**/api/writing/assess", async (route) => {
    const input = route.request().postDataJSON();
    submitted.push(input.essay);
    assessed++;
    if (fail && assessed === 1) {
      await route.fulfill({
        status: 503,
        json: {
          error: "AI tạm thời chưa sẵn sàng. Bài gốc vẫn được giữ.",
        },
      });
      return;
    }
    const raw = assessmentFixture();
    raw.issues.push({
      ...raw.issues[0],
      original: "did a decision",
      correction: "made a decision",
      alternatives: ["reached a decision"],
      category: "collocation",
      ruleId: "make_decision",
      targetPattern: "Make a decision",
      explanationVi: "Dùng make/reach với decision, không dùng do.",
    });
    raw.issues.push({
      ...raw.issues[0],
      original: "would like to",
      correction: "wish to",
      alternatives: [],
      kind: "style",
      targetPattern: "Optional register alternative",
      explanationVi:
        "Would like to đã đúng; wish to chỉ là lựa chọn văn phong.",
    });
    await route.fulfill({
      json: parseAssessment(input, raw, Date.now()),
    });
  });
  await page.route("**/api/writing/exercise", async (route) => {
    generated++;
    const input = route.request().postDataJSON();
    await route.fulfill({
      json: {
        id: crypto.randomUUID(),
        token: "a".repeat(64),
        expiresAt: Date.now() + 7 * 86400000,
        patternId: input.patternId,
        level: input.level,
        promptVi:
          input.level === 4
            ? "Viết 40–80 từ đề xuất một cải thiện cho thư viện địa phương."
            : "Dịch câu: Tôi đã tham gia một cuộc họp ở khu phố vào hôm qua.",
        promptEn: "",
        context:
          input.level === 4
            ? "A letter proposing an improvement to a local library"
            : "A neighbourhood meeting about public transport",
        createdAt: Date.now(),
      },
    });
  });
  await page.route("**/api/writing/grade", async (route) => {
    graded++;
    const input = route.request().postDataJSON();
    await route.fulfill({
      json: {
        exerciseId: input.id,
        answer: input.answer,
        status: "correct",
        confidence: 0.95,
        contextualEvidence: true,
        feedbackVi:
          "Cách diễn đạt khác vẫn đúng và phù hợp ngữ cảnh; không cần giống đáp án mẫu.",
        correction: input.answer,
        alternatives: ["I attended a community meeting yesterday."],
        referenceAnswers: ["I attended a community meeting yesterday."],
      },
    });
  });
  return {
    submitted,
    get assessed() {
      return assessed;
    },
    get generated() {
      return generated;
    },
    get graded() {
      return graded;
    },
  };
}
async function assess(page: Page) {
  await page.goto("/writing-assessment");
  await page
    .getByLabel("Đề bài writing", {
      exact: true,
    })
    .fill(taskFixture);
  await page
    .getByLabel("Bài viết gốc", {
      exact: true,
    })
    .fill(essay);
  await page
    .getByRole("button", {
      name: "Chấm bài viết",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("heading", {
      name: "Duyệt lỗi sau khi chấm",
      exact: true,
    }),
  ).toBeVisible();
}
async function acceptGrammar(page: Page) {
  const issue = page.getByRole("region", {
    name: "Lỗi: I has attended",
    exact: true,
  });
  await issue
    .getByRole("button", {
      name: "Chấp nhận lỗi",
      exact: true,
    })
    .click();
  await expect(
    issue.getByText("Đã lưu", {
      exact: true,
    }),
  ).toBeVisible();
}
function pattern(page: Page, name: string) {
  return page.locator(".practice-panel").filter({
    has: page.getByRole("heading", {
      name,
      exact: true,
    }),
  });
}
test("assessment preserves original drafts, separates style/omissions, edits errors, and opens cached semantic review", async ({
  page,
}) => {
  const m = await api(page);
  await page.goto("/writing-assessment");
  await page
    .getByLabel("Đề bài writing", {
      exact: true,
    })
    .fill(taskFixture);
  await page
    .getByLabel("Bài viết gốc", {
      exact: true,
    })
    .fill(essay);
  await page.reload();
  await expect(
    page.getByLabel("Bài viết gốc", {
      exact: true,
    }),
  ).toHaveValue(essay);
  await expect(
    page.getByText("Bản viết sửa tham khảo", {
      exact: true,
    }),
  ).toHaveCount(0);
  await page
    .getByRole("button", {
      name: "Chấm bài viết",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("heading", {
      name: "Duyệt lỗi sau khi chấm",
      exact: true,
    }),
  ).toBeVisible();
  expect(m.submitted[0]).toBe(essay);
  await expect(
    page.getByRole("heading", {
      name: "Thiếu ý / chưa đáp ứng đề bài",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", {
      name: "Gợi ý phong cách — không phải lỗi",
      exact: true,
    }),
  ).toBeVisible();
  const issue = page.getByRole("region", {
    name: "Lỗi: I has attended",
    exact: true,
  });
  await issue
    .getByRole("button", {
      name: "Chỉnh sửa",
      exact: true,
    })
    .click();
  await issue
    .getByLabel("Bản sửa", {
      exact: true,
    })
    .fill("I have attended");
  await issue
    .getByRole("button", {
      name: "Lưu lỗi đã sửa",
      exact: true,
    })
    .click();
  await expect(
    issue.getByText("Đã lưu", {
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByRole("link", {
      name: "Mở Writing Review",
      exact: true,
    })
    .click();
  await page
    .getByRole("tab", {
      name: "My Mistakes",
      exact: true,
    })
    .click();
  const p = pattern(page, "Subject and auxiliary agreement");
  await expect(p).toBeVisible();
  await selectValue(p.getByLabel(/Cấp độ/), "2");
  await p
    .getByRole("button", {
      name: "Luyện mẫu này",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("heading", {
      name: "Bài ôn cá nhân — Level 2",
      exact: true,
    }),
  ).toBeVisible();
  expect(m.generated).toBe(1);
  await expect(
    page.getByText("Ví dụ tham khảo sau khi nộp", {
      exact: true,
    }),
  ).toHaveCount(0);
  await page
    .getByLabel("Câu trả lời ôn viết", {
      exact: true,
    })
    .fill("Yesterday I took part in a neighbourhood meeting.");
  // A reload may abort an IndexedDB write: wait for the actual draft commit.
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          new Promise<boolean>((resolve, reject) => {
            const request = indexedDB.open("ielts-grammar-mastery");
            request.onerror = () => reject(request.error);
            request.onsuccess = () => {
              const database = request.result;
              const tx = database.transaction("writingExercises", "readonly");
              tx.oncomplete = () => database.close();
              tx.onabort = () => {
                database.close();
                reject(tx.error);
              };
              const query = tx.objectStore("writingExercises").getAll();
              query.onerror = () => reject(query.error);
              query.onsuccess = () =>
                resolve(
                  query.result.some(
                    (row) =>
                      row.draftAnswer ===
                      "Yesterday I took part in a neighbourhood meeting.",
                  ),
                );
            };
          }),
      ),
    )
    .toBe(true);
  await page.reload();
  await expect(
    page.getByLabel("Câu trả lời ôn viết", {
      exact: true,
    }),
  ).toHaveValue("Yesterday I took part in a neighbourhood meeting.");
  expect(m.generated).toBe(1);
  await page
    .getByRole("button", {
      name: "Chấm câu trả lời",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("heading", {
      name: "Đúng",
      exact: true,
    }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("heading", {
      name: "Đúng",
      exact: true,
    }),
  ).toBeVisible();
  expect(m.graded).toBe(1);
  await page.screenshot({
    path: `test-results/writing-review-${test.info().project.name}.png`,
    fullPage: true,
  });
});
test("level four hides pattern hints and bank merging retains original source essays", async ({
  page,
}) => {
  await api(page);
  await assess(page);
  await acceptGrammar(page);
  const collocation = page.getByRole("region", {
    name: "Lỗi: did a decision",
    exact: true,
  });
  await collocation
    .getByRole("button", {
      name: "Chấp nhận lỗi",
      exact: true,
    })
    .click();
  await page
    .getByRole("link", {
      name: "Mở Writing Review",
      exact: true,
    })
    .click();
  await page
    .getByRole("tab", {
      name: "Collocation Bank",
      exact: true,
    })
    .click();
  await expect(pattern(page, "Make a decision")).toBeVisible();
  await page
    .getByRole("tab", {
      name: "My Mistakes",
      exact: true,
    })
    .click();
  const p = pattern(page, "Subject and auxiliary agreement");
  await selectValue(p.getByLabel(/Cấp độ/), "4");
  await p
    .getByRole("button", {
      name: "Luyện mẫu này",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("heading", {
      name: "Viết tự do — Level 4",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByText("Subject and auxiliary agreement", {
      exact: true,
    }),
  ).toHaveCount(0);
  await expect(
    page.getByText("I has attended", {
      exact: true,
    }),
  ).toHaveCount(0);
  await page
    .getByRole("button", {
      name: "Về Writing Review",
      exact: true,
    })
    .click();
  await p
    .getByText("Gộp với mẫu cùng quy tắc", {
      exact: true,
    })
    .click();
  await selectValue(p.getByLabel(/Gộp/), "collocation:make_decision");
  await p
    .getByRole("button", {
      name: "Gộp mẫu",
      exact: true,
    })
    .click();
  await expect(p).toHaveCount(0);
  await page.reload();
  await expect(pattern(page, "Make a decision")).toBeVisible();
  await expect(pattern(page, "Subject and auxiliary agreement")).toHaveCount(0);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
test("a failed assessment retains exact essay and retry creates one persisted result", async ({
  page,
}) => {
  const m = await api(page, true);
  await page.goto("/writing-assessment");
  await selectValue(
    page.getByRole("combobox", {
      name: "Dạng bài assessment",
      exact: true,
    }),
    "task2",
  );
  await page
    .getByLabel("Đề bài writing", {
      exact: true,
    })
    .fill(taskFixture);
  await page
    .getByLabel("Bài viết gốc", {
      exact: true,
    })
    .fill(essay);
  await page
    .getByRole("button", {
      name: "Chấm bài viết",
      exact: true,
    })
    .click();
  await expect(
    page.locator("#practice-content").getByRole("alert"),
  ).toContainText("AI tạm thời");
  await expect(
    page.getByLabel("Bài viết gốc", {
      exact: true,
    }),
  ).toHaveValue(essay);
  await page
    .getByRole("button", {
      name: "Chấm bài viết",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("heading", {
      name: "Task Response",
      exact: true,
    }),
  ).toBeVisible();
  expect(m.assessed).toBe(2);
  expect(m.submitted).toEqual([essay, essay]);
  await page
    .getByRole("link", {
      name: "Mở Writing Review",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("link", {
      name: /Task 2 · Band/,
    }),
  ).toHaveCount(1);
});
