# julienroussel.com

A one-page profile: plain HTML and CSS, with no build step and no dependencies. Live at https://julienroussel.com.

## Preview

```sh
python3 -m http.server -d site
```

Then open http://localhost:8000.

## Deploy

A push to `main` publishes `site/` to GitHub Pages (`.github/workflows/deploy.yml`).

## Edit

Some facts are in several files in `site/`, so change them together:

| Change                           | Files                                                                                                                                      |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Tagline, place, bio or work list | `index.html` (text, `title`, `og:title`, `description`, `og:description`), `llms.txt`, `og.png`                                            |
| A profile link                   | `index.html` (the link and the JSON-LD `sameAs` list), `llms.txt`                                                                          |
| Page colours                     | `style.css`, `favicon.svg` (accent), the `theme-color` tags in `index.html` and `404.html`, `palette` in `tests/display.spec.ts`, `og.png` |
| Profile picture                  | `julien-roussel.jpg`, `apple-touch-icon.png`, `og.png`                                                                                     |
| A new page                       | `sitemap.xml`                                                                                                                              |

`og.png` is the 1200 × 630 link preview. `pnpm og` in `tests/` redraws it from the page.

`about/`, `blog/`, `blog/firstpost/` and `tags/` redirect the old site's pages.

## Test

The site needs no packages. The checks do, so they live apart in `tests/` (Node 22.18 or later, and pnpm):

```sh
cd tests
pnpm install
pnpm exec playwright install chromium firefox webkit
pnpm test
```

They check formatting, the display in three browser engines (layout, light and dark mode, large text, printing, keyboard focus, redirects, accessibility), and that most of the facts above agree. `pnpm fix` formats every file.

Every pull request runs them too (`.github/workflows/test.yml`), except the `og.png` check, which needs macOS fonts.
