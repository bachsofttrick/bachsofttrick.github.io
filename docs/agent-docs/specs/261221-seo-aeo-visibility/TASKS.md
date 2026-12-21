# Tasks: SEO and AEO visibility improvements

Status: complete

## Wave 1

- [x] T1: Frontmatter description/keywords fields and SEO helper module (commit 68551c6)
  - Satisfies: AC-1, AC-2, AC-3, AC-4, AC-5
  - Files: `app/blog/utils.ts`, `app/blog/seo.ts` (new)
  - Do: Extend the `Metadata` type in `app/blog/utils.ts` with optional `description?: string` and `keywords?: string` (comma-separated). Create `app/blog/seo.ts` with: `getSeoDescription(post, maxLength)` returning the frontmatter description when present and non-empty, else the existing `getPostDescription` fallback; `getSeoKeywords(post)` parsing comma-separated frontmatter keywords (trimmed, empties dropped), else the current auto list `[category, 'Brian Phan', 'blog', title]`; and JSON-LD builders `buildBlogPostingJsonLd` (headline, description, datePublished, dateModified from `getPostLastModified`, author and publisher Person with name and url, mainEntityOfPage, image with fallback to a caller-supplied default, keywords), `buildBreadcrumbJsonLd` (Home > Blog > Category > Post with absolute URLs and positions), and `buildWebsiteJsonLd` (name, url, publisher referencing the Person entity).
  - Tests: `app/blog/seo.test.ts` (new), run with `bun test`: description preference and fallback; keywords parsing (trims, drops empties, fallback); builder output shapes (dateModified falls back to publishedAt, image fallback, breadcrumb positions and absolute URLs, WebSite fields).
  - Done when: `bun test` passes, `npx tsc --noEmit` passes, and the helpers are importable by the post and home pages.

- [x] T2: AI crawler allow rules in robots.txt (commit ebdf5f5)
  - Satisfies: AC-6
  - Files: `app/robots.ts`
  - Do: Keep the existing allow-all `*` rule and the sitemap link. Add a second rule whose `userAgent` is an array of the crawlers named in AC-6 (GPTBot, OAI-SearchBot, ChatGPT-User, ClaudeBot, Claude-Web, anthropic-ai, PerplexityBot, Google-Extended, Applebot, Applebot-Extended, meta-externalagent, Bytespider) with `allow: '/'`.
  - Tests: none (pure route config; verified by build output and browser).
  - Done when: `npx tsc --noEmit` passes and the built `robots.txt` contains a User-Agent block for each named crawler plus the Sitemap line.

- [x] T3: llms.txt auto-regeneration on build with frontmatter descriptions (commit ae4c739)
  - Satisfies: AC-7, AC-1 (llms.txt side)
  - Files: `tools/llms-gen.mjs`, `package.json`
  - Do: In `llms-gen.mjs`, use the post's frontmatter `description` for the per-post summary line when present and non-empty (auto-summary otherwise). Generate `llms-full.txt` unconditionally instead of behind `--full`. Let generation errors exit non-zero so the build fails loudly. Add `"prebuild": "node tools/llms-gen.mjs"` to `package.json` scripts so `bun run build` regenerates both files; if `bun run build` does not trigger `prebuild`, chain it explicitly as `"build": "node tools/llms-gen.mjs && next build"`.
  - Tests: none (standalone script; verified by running `bun run build` and inspecting the generated files).
  - Done when: `bun run build` produces fresh `public/llms.txt` and `public/llms-full.txt`, posts with frontmatter descriptions show them verbatim, and the files are present in `build/`.

- [x] T4: Summary MDX component and scaffold placeholders (commit 32bdbf5)
  - Satisfies: AC-8
  - Files: `app/components/mdx.tsx`, `app/styles/mdx.css`, `tools/template.md`
  - Do: Add a `Summary` component to `app/components/mdx.tsx` that renders its children inside a labeled TL;DR callout, register it in the components map, and add a minimal style rule in `app/styles/mdx.css`. Add commented-out `description` and `keywords` frontmatter placeholders and a commented `<Summary>` usage placeholder to `tools/template.md`.
  - Tests: none (visual component; verified by build and browser).
  - Done when: `npx tsc --noEmit` passes and a post using `<Summary>text</Summary>` renders the callout in dev mode.

## Wave 2

- [x] T5: Post page consumes SEO helpers and emits enriched JSON-LD (commit 1adf7a7)
  - Satisfies: AC-1, AC-2, AC-3, AC-4
  - Files: `app/blog/[category]/[slug]/page.tsx`
  - Do: In `generateMetadata`, use `getSeoDescription(post, maxDescLength)` for description and `getSeoKeywords(post)` for keywords (OpenGraph, Twitter, meta description all use the resolved values). In the page body, replace the hand-built BlogPosting JSON-LD with one `application/ld+json` script containing a `@graph` of `buildBlogPostingJsonLd` (passing the default portrait as image fallback) and `buildBreadcrumbJsonLd` for the post.
  - Tests: none (Next.js page module; the resolution logic is covered by T1's unit tests; verified by build and browser).
  - Done when: `npx tsc --noEmit` passes, a post with frontmatter description/keywords shows them in the head and JSON-LD, and a post without them keeps the auto-generated values.

- [x] T6: Home page emits WebSite JSON-LD (commit 98c13a8)
  - Satisfies: AC-5
  - Files: `app/page.tsx`
  - Do: Render one `application/ld+json` script in the home page body using `buildWebsiteJsonLd`, with the site name and base URL.
  - Tests: none (Next.js page module; builder covered by T1's unit tests; verified by build and browser).
  - Done when: `npx tsc --noEmit` passes and the home page HTML contains the WebSite JSON-LD alongside the existing Person JSON-LD from the root layout.

## Coverage

- AC-1: T1, T3, T5
- AC-2: T1, T5
- AC-3: T1, T5
- AC-4: T1, T5
- AC-5: T1, T6
- AC-6: T2
- AC-7: T3
- AC-8: T4
- AC-9: T1-T6 (regression; verified by the full build and browser checks in Phase 5)

## Verification

- AC-1: pass (browser on a temp post with frontmatter description: meta, OpenGraph, and Twitter descriptions carry the hand-written text verbatim, colon and quotes intact; fallback path proven in `build/blog/Tech/261203.html` and by 5 unit tests; llms.txt summary uses the same override, tested during T3)
- AC-2: pass (browser: keywords render as `seo,verification,temporary` from a string with trailing empties; fallback covered by unit tests and the built page without keywords)
- AC-3: pass (browser and `build/blog/Tech/261203.html`: BlogPosting has `dateModified`, publisher Person with site URL, portrait fallback image)
- AC-4: pass (browser and built HTML: BreadcrumbList with four ListItems, positions 1-4, absolute URLs)
- AC-5: pass (browser and `build/index.html`: WebSite JSON-LD with name, base URL, publisher Person, alongside the root layout Person script)
- AC-6: pass (`build/robots.txt` and dev server: User-Agent block for all twelve named crawlers, allow-all rule kept, Sitemap line present)
- AC-7: pass (`bun run build` triggers prebuild; both files regenerate, 107 posts indexed; `build/llms.txt` 28 curated lines, `build/llms-full.txt` 110 lines; both served on the dev server)
- AC-8: pass (browser: `<Summary>` renders a `.summary` callout with a TL;DR label; template placeholders reviewed in the T4 diff)
- AC-9: pass (static export builds 118 pages; sitemap has 111 URLs, four static routes plus 107 posts; the hidden post `Tech/260103` is excluded from sitemap and llms files; all previously emitted URLs unchanged)

Checks: cspell (only proper nouns: pre-existing `Phan` gap plus official crawler names), `npx tsc --noEmit` clean, `bun test` 17/17, `bun run build` passes with prebuild firing first.
