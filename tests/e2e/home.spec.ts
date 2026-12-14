import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

test("home page renders", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle("BCI Lab");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("BCI Lab");
  await expect(page.getByText("Not a medical device")).toBeVisible();
});

for (const scheme of ["light", "dark"] as const) {
  test(`home page has no WCAG 2.2 AA violations (${scheme})`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto("/");
    const results = await new AxeBuilder({ page })
      .withTags(WCAG_TAGS)
      .analyze();
    expect(results.violations).toEqual([]);
  });
}
