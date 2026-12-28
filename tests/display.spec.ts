import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { devices, expect, test } from "@playwright/test";

type Rgb = `rgb(${number}, ${number}, ${number})`;

const schemes = ["light", "dark"] as const;
type Scheme = (typeof schemes)[number];

const palette = {
  light: { background: "rgb(255, 255, 255)", ink: "rgb(23, 20, 18)" },
  dark: { background: "rgb(20, 18, 16)", ink: "rgb(244, 240, 236)" },
} as const satisfies Record<Scheme, Record<"background" | "ink", Rgb>>;

const pages = ["/", "/some/deep/missing/page"] as const;
const phone = { width: 375, height: 812 };

const profiles = [
  "iPhone SE",
  "iPhone 15",
  "iPhone 15 landscape",
  "iPhone 15 Pro Max",
  "iPad Mini",
  "iPad Mini landscape",
  "Galaxy S24",
  "Pixel 7",
  "Pixel 7 landscape",
] as const;

// 639 to 641 straddles the 40rem breakpoint; 320x256 is a laptop at 400% zoom.
const sizes = [
  [240, 320],
  [280, 653],
  [320, 256],
  [639, 800],
  [640, 800],
  [641, 800],
  [1024, 600],
  [1366, 768],
  [1920, 1080],
  [3840, 2160],
] as const satisfies readonly (readonly [width: number, height: number])[];

const open = async (page: Page, path: string): Promise<void> => {
  // GitHub Pages serves 404.html at any unknown path; the local server does not.
  await page.route("**/missing/page", (route) =>
    route.fulfill({ status: 404, path: "../site/404.html" })
  );
  await page.goto(path);
};

const layoutIssues = (page: Page): Promise<string[]> =>
  page.evaluate(() => {
    const issues: string[] = [];
    const width = document.documentElement.clientWidth;
    if (document.documentElement.scrollWidth > width) {
      issues.push("the page scrolls sideways");
    }
    const boxes = [...document.querySelectorAll("h1, h2, p, li, img")].map(
      (element) => ({
        element,
        name: `${element.tagName} "${element.textContent.trim().slice(0, 20)}"`,
        rect: element.getBoundingClientRect(),
      })
    );
    for (const element of document.querySelectorAll("body, body *")) {
      const { left, right } = element.getBoundingClientRect();
      if (left < 0 || right > width + 0.5) {
        issues.push(`${element.tagName} reaches past the screen`);
      }
      if (
        getComputedStyle(element).overflow !== "visible" &&
        element.scrollHeight > element.clientHeight * 1.2
      ) {
        issues.push(`${element.tagName} cuts off its content`);
      }
    }
    for (const [index, { element, name, rect }] of boxes.entries()) {
      // Glyphs overflow a tight line height by up to a tenth.
      if (
        element.scrollHeight > element.clientHeight * 1.2 ||
        element.scrollWidth > element.clientWidth + 1
      ) {
        issues.push(`${name} does not fit its box`);
      }
      for (const other of boxes.slice(index + 1)) {
        const across =
          Math.min(rect.right, other.rect.right) -
          Math.max(rect.left, other.rect.left);
        const down =
          Math.min(rect.bottom, other.rect.bottom) -
          Math.max(rect.top, other.rect.top);
        if (across > 1 && down > 1 && !element.contains(other.element)) {
          issues.push(`${name} overlaps ${other.name}`);
        }
      }
    }
    for (const link of document.querySelectorAll(":not(p) > a")) {
      if (link.getBoundingClientRect().height < 44) {
        issues.push(`${link.textContent} is too small to tap`);
      }
    }
    for (const image of document.images) {
      if (!image.complete || image.naturalWidth === 0) {
        issues.push(`${image.src} did not load`);
      }
    }
    return issues;
  });

for (const colorScheme of schemes) {
  for (const path of pages) {
    for (const profile of profiles) {
      test(`${profile}, ${colorScheme}, ${path}`, async ({
        browser,
        browserName,
      }) => {
        const { defaultBrowserType, isMobile, ...device } = devices[profile];
        const context = await browser.newContext({
          ...device,
          // Firefox rejects isMobile.
          ...(browserName === "firefox" ? {} : { isMobile }),
          colorScheme,
        });
        const page = await context.newPage();
        await open(page, path);
        expect(await layoutIssues(page)).toEqual([]);
        await context.close();
      });
    }

    test(`window sizes, ${colorScheme}, ${path}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await open(page, path);
      for (const [width, height] of sizes) {
        await page.setViewportSize({ width, height });
        expect(await layoutIssues(page), `${width}x${height}`).toEqual([]);
      }
    });

    test(`accessibility, ${colorScheme}, ${path}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await open(page, path);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map(({ id }) => id)).toEqual([]);
    });
  }
}

test("large text on a phone", async ({ page }) => {
  await page.setViewportSize(phone);
  await open(page, "/");
  const fontSizes = (): Promise<number[]> =>
    page
      .locator("h1, h2, p, li, a")
      .evaluateAll((all) =>
        all.map((element) =>
          Number.parseFloat(getComputedStyle(element).fontSize)
        )
      );
  const before = await fontSizes();
  for (const percent of [150, 200, 300]) {
    await page.addStyleTag({ content: `html { font-size: ${percent}% }` });
    const after = await fontSizes();
    expect(after.filter((size, index) => size <= (before[index] ?? 0))).toEqual(
      []
    );
    expect(await layoutIssues(page), `${percent}%`).toEqual([]);
  }
});

test("extra text spacing on a phone", async ({ page }) => {
  await page.setViewportSize(phone);
  await open(page, "/");
  await page.addStyleTag({
    content:
      "* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important }",
  });
  expect(await layoutIssues(page)).toEqual([]);
});

for (const path of pages) {
  test(`every colour follows the mode, ${path}`, async ({ page }) => {
    await open(page, path);
    for (const colorScheme of ["light", "dark", "light"] as const) {
      const { background, ink } = palette[colorScheme];
      await page.emulateMedia({ colorScheme });
      const colours = await page.evaluate(() => ({
        html: getComputedStyle(document.documentElement).backgroundColor,
        body: getComputedStyle(document.body).backgroundColor,
        ink: getComputedStyle(document.body).color,
        bars: [
          ...document.querySelectorAll<HTMLMetaElement>(
            'meta[name="theme-color"]'
          ),
        ]
          .filter(({ media }) => matchMedia(media).matches)
          .map((tag) => {
            tag.style.color = tag.content;
            return getComputedStyle(tag).color;
          }),
      }));
      expect(colours).toEqual({
        html: background,
        body: background,
        ink,
        bars: [background],
      });
    }
  });
}

test("dark mode still prints dark text on white", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark", media: "print" });
  await open(page, "/");
  await expect(page.locator("body")).toHaveCSS("color", palette.light.ink);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(({ id }) => id)).toEqual([]);
});

test("more contrast darkens the grey labels", async ({ page }) => {
  await page.emulateMedia({ contrast: "more" });
  await open(page, "/");
  const colour = (selector: string): Promise<string> =>
    page
      .locator(selector)
      .first()
      .evaluate((element) => getComputedStyle(element).color);
  expect(await colour("h2")).toBe(await colour("h1"));
});

for (const colorScheme of schemes) {
  test(`every link shows a focus ring, ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await open(page, "/");
    const links = await page.getByRole("link").all();
    expect(links).not.toHaveLength(0);
    for (const link of links) {
      await link.focus();
      const accent = await link.evaluate(
        (element) => getComputedStyle(element).textDecorationColor
      );
      await expect(link).toHaveCSS("outline-style", "solid");
      await expect(link).toHaveCSS("outline-width", "2px");
      await expect(link).toHaveCSS("outline-color", accent);
    }
  });
}

for (const path of ["/about/", "/blog/", "/blog/firstpost/", "/tags/"]) {
  test(`${path} redirects home`, async ({ page }) => {
    await page.goto(path);
    await page.waitForURL("/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Julien Roussel"
    );
  });
}
