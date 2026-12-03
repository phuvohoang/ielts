import { test, expect } from "@playwright/test";
test("four-skill workspace removes theory, lessons and gates and keeps mobile layouts usable", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(
    page.getByRole("heading", {
      name: "Hôm nay bạn muốn luyện gì?",
    }),
  ).toBeVisible();
  await expect(page.locator(".home-skill-link")).toHaveCount(4);
  await expect(
    page.getByRole("link", {
      name: /Learning Path|Grammar Lessons|Start learning/,
    }),
  ).toHaveCount(0);
  for (const route of [
    "/listening",
    "/reading",
    "/writing",
    "/grammar",
    "/history",
    "/settings",
  ]) {
    await page.goto(route);
    await expect(page.locator("h1")).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await page.goto("/learn/sentence-foundations-01");
  await expect(page).toHaveURL(/\/grammar$/);
  await expect(
    page.getByRole("button", {
      name: "Generate Practice",
      exact: true,
    }),
  ).toBeEnabled();
  await expect(page.locator(".practice-theory,.practice-consent")).toHaveCount(
    0,
  );
  expect(errors).toEqual([]);
  await page.goto("/");
  await page.screenshot({
    path: `test-results/practice-home-${test.info().project.name}.png`,
    fullPage: true,
  });
});
test("setup selects and topic inputs share component height and an accessible Study Desk theme", async ({
  page,
}) => {
  for (const skill of ["listening", "reading", "writing"]) {
    await page.goto(`/${skill}`);
    const level = page.getByRole("combobox", {
      name: "Độ khó",
      exact: true,
    });
    const topic = page.getByLabel("Chủ đề", {
      exact: true,
    });
    await expect(topic).toBeVisible();
    const selectBox = await level.evaluate((el) =>
      el.parentElement!.getBoundingClientRect().toJSON(),
    );
    const inputBox = await topic.evaluate((el) =>
      el.parentElement!.getBoundingClientRect().toJSON(),
    );
    expect(selectBox).not.toBeNull();
    expect(inputBox).not.toBeNull();
    expect(Math.abs(selectBox!.height - inputBox!.height)).toBeLessThanOrEqual(
      1,
    );
    if (skill !== "writing" && page.viewportSize()!.width > 600)
      expect(Math.abs(selectBox!.y - inputBox!.y)).toBeLessThanOrEqual(1);
    const button = page.getByRole("button", {
      name: "Tạo bài bằng AI",
      exact: true,
    });
    const contrast = await button.evaluate((el) => {
      const style = getComputedStyle(el);
      const luminance = (color: string) => {
        const rgb = color
          .match(/[\d.]+/g)!
          .slice(0, 3)
          .map(Number)
          .map((v) => {
            const c = v / 255;
            return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
          });
        return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
      };
      const a = luminance(style.color),
        b = luminance(style.backgroundColor);
      return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    });
    expect(contrast).toBeGreaterThanOrEqual(4.5);
    await expect(page.locator("html")).toHaveAttribute(
      "data-astryx-scheme",
      "dark",
    );
    await expect(level).toBeEnabled();
    await topic.fill("Work and travel");
    await expect(topic).toHaveValue("Work and travel");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: `test-results/neutral-${skill}-${test.info().project.name}.png`,
      fullPage: true,
    });
  }
});
test("Astryx shell supports sidebar collapse and an accessible mobile sheet", async ({
  page,
}) => {
  await page.goto("/");
  const toggle = page.getByRole("button", {
    name: "Toggle navigation",
    exact: true,
  });
  const family = await page
    .locator("body")
    .evaluate((el) => getComputedStyle(el).fontFamily);
  expect(family).toContain("Inter");
  if (page.viewportSize()!.width < 768) {
    await toggle.click();
    const sheet = page.getByRole("dialog", {
      name: "Sidebar",
      exact: true,
    });
    await expect(sheet).toBeVisible();
    await page.keyboard.press("Tab");
    expect(
      await page.evaluate(
        () => !!document.activeElement?.closest('dialog, [role="dialog"]'),
      ),
    ).toBe(true);
    await page.keyboard.press("Escape");
    await expect(sheet).toBeHidden();
    await toggle.click();
    await sheet
      .getByRole("link", {
        name: "Nghe",
        exact: true,
      })
      .click();
    await expect(sheet).toBeHidden();
    await expect(
      page.getByRole("heading", {
        name: "Luyện nghe",
        exact: true,
      }),
    ).toBeVisible();
  } else {
    const rail = page.getByRole("navigation", {
      name: "Side navigation",
      exact: true,
    });
    const before = await rail.boundingBox();
    await expect(
      rail.getByRole("link", { name: "Tổng quan", exact: true }),
    ).toHaveAttribute("aria-current", "page");
    const collapse = page.getByRole("button", {
      name: "Thu gọn sidebar",
      exact: true,
    });
    await collapse.click();
    await expect
      .poll(async () => (await rail.boundingBox())!.width)
      .toBeLessThan(before!.width);
    await page.getByRole("button", { name: "Mở sidebar", exact: true }).click();
    await expect
      .poll(async () => (await rail.boundingBox())!.width)
      .toBeCloseTo(before!.width, 0);
  }
  expect(
    await page
      .getByRole("main")
      .evaluate((el) => el.scrollWidth <= el.clientWidth),
  ).toBe(true);
  await page.screenshot({
    path: `test-results/margin-shell-${test.info().project.name}.png`,
    fullPage: true,
  });
});

test("Study Desk theme persists and stays usable on small screens with reduced motion", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Luyện theo kỹ năng", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Bắt đầu luyện tập", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Chuyển sang chế độ sáng", exact: true })
    .click();
  await expect(page.locator("html")).toHaveAttribute(
    "data-astryx-scheme",
    "light",
  );
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute(
    "data-astryx-scheme",
    "light",
  );
  for (const viewport of [
    { width: 375, height: 812 },
    { width: 812, height: 375 },
  ]) {
    await page.setViewportSize(viewport);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator(".study-skill").first()).toHaveCSS(
    "transition-duration",
    "0s",
  );
  await page
    .getByRole("button", { name: "Chuyển sang chế độ tối", exact: true })
    .click();
  await expect(page.locator("html")).toHaveAttribute(
    "data-astryx-scheme",
    "dark",
  );
});

test("dashboard resumes a saved Word Families draft directly in Practice", async ({
  page,
}) => {
  await page.goto("/word-families");
  await page
    .locator('input[type="file"]')
    .setInputFiles({
      name: "resume.json",
      mimeType: "application/json",
      buffer: Buffer.from(
        JSON.stringify([
          {
            meaning_vi: "Sự thành công",
            noun: ["success"],
            adjective: ["successful"],
            adverb: ["successfully"],
            verb: ["succeed"],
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
  await page
    .getByRole("textbox", { name: "Noun", exact: true })
    .fill("my draft");
  await page
    .getByRole("button", { name: "Check Answers", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Xem kết quả", exact: true }),
  ).toBeEnabled();
  await page.goto("/");
  await page
    .getByRole("link", { name: "Tiếp tục bài học", exact: true })
    .click();
  await expect(
    page.getByRole("tab", { name: "Practice", exact: true }),
  ).toHaveAttribute("aria-selected", "true");
  await expect(
    page.getByRole("textbox", { name: "Noun", exact: true }),
  ).toHaveValue("my draft");
});
