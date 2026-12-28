import type { Page } from "@playwright/test";
import { expect, test } from "@playwright/test";

const texts = async (page: Page, selector: string): Promise<string[]> => {
  const found = await page.locator(selector).allInnerTexts();
  expect(found, selector).not.toHaveLength(0);
  return found.map((text) => text.replaceAll(/\s+/gu, " ").trim());
};

const profiles = (page: Page): Promise<{ name: string; url: string }[]> =>
  page.locator('a[rel="me"]').evaluateAll((all) =>
    all.map((link) => ({
      name: link.textContent.trim(),
      url: link.getAttribute("href") ?? "",
    }))
  );

const list = (items: readonly string[]): string =>
  items.map((item) => `- ${item}`).join("\n");

const meta = (page: Page, selector: string): Promise<string | null> =>
  page.locator(selector).getAttribute("content");

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("llms.txt holds the same bio, work and links as the page", async ({
  page,
  request,
}) => {
  const llms = await (await request.get("/llms.txt")).text();
  const [name = "", tagline = "", ...bio] = await texts(
    page,
    "h1, .tagline, .location, .lead"
  );
  const links = await profiles(page);
  expect(llms.trimEnd()).toBe(
    [
      `# ${name}`,
      `> ${tagline}`,
      ...bio,
      "## What I work on",
      list(await texts(page, ".work li")),
      "## Profiles",
      list(links.map((link) => `[${link.name}](${link.url})`)),
    ].join("\n\n")
  );
});

test("the title and descriptions carry the tagline", async ({ page }) => {
  const [tagline = ""] = await texts(page, ".tagline");
  const description = await meta(page, 'meta[name="description"]');
  expect(description).toContain(tagline);
  expect(await meta(page, 'meta[property="og:description"]')).toBe(description);
  await expect(page).toHaveTitle(`Julien Roussel | ${tagline}`);
  expect(await meta(page, 'meta[property="og:title"]')).toBe(
    await page.title()
  );
});

test("the search engine data lists the same profiles and place", async ({
  page,
}) => {
  const data: unknown = JSON.parse(
    await page.locator('script[type="application/ld+json"]').innerText()
  );
  const [place] = await texts(page, ".location");
  const links = await profiles(page);
  expect(data).toMatchObject({
    homeLocation: { name: place },
    sameAs: links.map(({ url }) => url),
  });
});
