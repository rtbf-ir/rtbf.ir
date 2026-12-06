import { test, expect } from "@playwright/test";

const post = "/post/artificial-intelligence-and-the-right-to-be-forgotten.html";
const embed = "https://rtbf-ir.disqus.com/embed.js";

test.beforeEach(async ({ context, baseURL }) => {
  const origin = new URL(baseURL).origin;
  await context.route(url => url.origin !== origin && url.href !== embed, route => route.abort());
});

test("loads the existing Disqus thread only after a reader activates the button", async ({ page }) => {
  const requests = [];
  page.on("request", request => {
    const { hostname } = new URL(request.url());
    if (/(^|\.)(disqus\.com|disquscdn\.com)$/.test(hostname)) requests.push(request.url());
  });
  await page.route(embed, route => route.fulfill({
    contentType: "application/javascript",
    body: `
      const config = { page: {} };
      window.disqus_config.call(config);
      const thread = document.getElementById("disqus_thread");
      thread.dataset.threadUrl = config.page.url;
      thread.dataset.threadIdentifier = JSON.stringify(config.page.identifier);
      thread.textContent = "دیدگاه نمونه";
    `,
  }));

  await page.goto(post);
  const loadButton = page.getByRole("button", { name: "بارگذاری دیدگاه‌ها" });
  await loadButton.scrollIntoViewIfNeeded();
  await expect(loadButton).toBeVisible();
  expect(requests).toEqual([]);

  await loadButton.press("Enter");
  const thread = page.locator("#disqus_thread");
  await expect(thread).toHaveText("دیدگاه نمونه");
  await expect(thread).toHaveAttribute("data-thread-url", "https://rtbf.ir/post/artificial-intelligence-and-the-right-to-be-forgotten");
  await expect(thread).toHaveAttribute("data-thread-identifier", "21");
  await expect(thread).toBeFocused();
  await expect(loadButton).toBeHidden();
  expect(requests).toEqual([embed]);
});

test("lets the reader retry after a failed Disqus script request", async ({ page }) => {
  let attempts = 0;
  await page.route(embed, async route => {
    attempts += 1;
    if (attempts === 1) {
      await route.abort();
      return;
    }
    await route.fulfill({ contentType: "application/javascript", body: "" });
  });

  await page.goto(post);
  await page.getByRole("button", { name: "بارگذاری دیدگاه‌ها" }).click();
  await expect(page.getByRole("status")).toContainText("دیدگاه‌ها بارگذاری نشدند");
  const retry = page.getByRole("button", { name: "تلاش دوباره" });
  await retry.click();
  await expect(retry).toBeHidden();
  expect(attempts).toBe(2);
});
