import { expect, test } from "@playwright/test";

const layout = `
  main, .location, .lead + .lead { display: none }
  body {
    display: flex; align-items: center; max-width: none; height: 630px;
    padding: 0 80px; border-bottom: 16px solid var(--accent);
  }
  header { display: grid; grid-template-columns: 300px 1fr; column-gap: 64px }
  img { grid-row: 1 / 4; align-self: center; width: 300px; margin: 0 }
  h1 { font-size: 80px }
  .tagline { margin-bottom: 28px; font-size: 34px }
  .lead { font-size: 28px }
`;

test("og.png matches the page, or run `pnpm og`", async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 630 });
  await page.goto("/");
  await page.addStyleTag({ content: layout });
  await expect(page).toHaveScreenshot("og.png", { threshold: 0 });
});
