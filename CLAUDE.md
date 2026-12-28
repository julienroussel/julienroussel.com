@README.md

# Rules

- Keep `site/` static: no framework, package manager, build step or client-side JavaScript. Only `tests/` has packages.
- Load nothing from third parties: no analytics, web fonts or embeds.
- Keep it modern and minimalist: one column, system fonts, orange only as an accent.
- Work comes first. Hobbies stay in the last section.
- The bio follows https://github.com/julienroussel, in its own wording. Do not invent facts, titles or numbers.
- Change every file the README lists under "Edit" together. The tests catch a missed one, except the profile picture, `favicon.svg`, `sitemap.xml` and the wording of the descriptions after the tagline.
- After every change, run `pnpm test` in `tests/`. After a change to `site/`, also look at `og.png`, and at the page in light and dark mode.
- Keep the page background on `html` and `body`: Safari 26 and later take the browser bar colour from it.
