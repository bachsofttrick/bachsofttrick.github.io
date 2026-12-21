# Plan: SEO and AEO visibility improvements

Status: approved
Spec: SPEC.md

## Approach

Extend the existing SEO layer rather than replace it. Frontmatter gains optional `description` and `keywords` fields, consumed through a new `app/blog/seo.ts` helper module that also builds the JSON-LD payloads (BlogPosting enriched, BreadcrumbList) so the page component stays thin. The home page emits WebSite JSON-LD. robots.ts adds explicit allow rules for named AI crawlers. The llms generator consumes frontmatter descriptions and runs automatically as a `prebuild` step so both files are always fresh. A `Summary` MDX component gives new posts answer-engine-friendly, quotable content. Unit tests run with `bun test`, which needs no new dependency or config.

## Affected Code

- `app/blog/utils.ts`: extend the `Metadata` type with optional `description` and `keywords` (comma-separated string). No parser change needed: `parseFrontmatter` already joins values split on the first `: `, so values containing colons survive. Serves AC-1, AC-2.
- `app/blog/seo.ts` (new): SEO/AEO helpers, imported by the post page, home page, and tests. Contains `getSeoDescription(post, maxLength)` (frontmatter description, else existing `getPostDescription` fallback), `getSeoKeywords(post)` (frontmatter keywords parsed, trimmed, empties dropped; else the current auto list), and JSON-LD builders `buildBlogPostingJsonLd`, `buildBreadcrumbJsonLd`, `buildWebsiteJsonLd`. Serves AC-1 through AC-5.
- `app/blog/[category]/[slug]/page.tsx`: `generateMetadata` uses `getSeoDescription` and `getSeoKeywords`; the page body emits two `application/ld+json` scripts, one for BlogPosting (via `buildBlogPostingJsonLd`, with the default portrait as image fallback) and one for BreadcrumbList (Home > Blog > Category > Post, absolute URLs), matching the site's existing one-script-per-entity pattern. Serves AC-1, AC-2, AC-3, AC-4.
- `app/page.tsx`: emit WebSite JSON-LD (name, url, publisher referencing the Person entity) in the page body. Serves AC-5.
- `app/robots.ts`: keep the allow-all `*` rule, add a second rule with a `userAgent` array of AI crawlers (GPTBot, OAI-SearchBot, ChatGPT-User, ClaudeBot, Claude-Web, anthropic-ai, PerplexityBot, Google-Extended, Applebot, Applebot-Extended, meta-externalagent, Bytespider) with `allow: '/'`, keep the sitemap link. Next.js serializes each rule as its own User-Agent block. Serves AC-6.
- `tools/llms-gen.mjs`: use frontmatter `description` for the per-post summary when present (its local parser already retains all frontmatter keys); generate `llms-full.txt` unconditionally so the build always refreshes both files; let any generation error exit non-zero so the build fails loudly. Serves AC-7, AC-1 (llms.txt side).
- `package.json`: add `"prebuild": "node tools/llms-gen.mjs"`. `bun run build` (and `bun run predeploy`, which runs `bun run build`) then regenerates the files before every build; `public/` output lands in the static export. Serves AC-7.
- `app/components/mdx.tsx` (+ a small rule in `app/styles/mdx.css`): add a `Summary` component rendering a labeled TL;DR callout, registered in the components map so any post can write `<Summary>text</Summary>`. Serves AC-8.
- `tools/template.md`: add commented-out `description`/`keywords` frontmatter placeholders and a `Summary` usage placeholder so new posts start with the conventions in view. Serves AC-8.
- `app/blog/seo.test.ts` (new): unit tests for the seo.ts helpers, run with `bun test`. Covers description preference and fallback, keywords parsing edge cases, and the shape of each JSON-LD builder output. Serves AC-1 through AC-5 at the unit level.

## Data Model and Contracts

```ts
// app/blog/utils.ts Metadata additions
description?: string   // hand-written meta description
keywords?: string      // comma-separated, e.g. "rust, benchmarks, performance"
```

Summary MDX convention:

```mdx
<Summary>
One or two sentences answering the question the post's title asks.
</Summary>
```

JSON-LD contract per post page: two `application/ld+json` scripts, each a standalone document: BlogPosting and BreadcrumbList.

## Libraries

- next@14.2.8: metadata API (`generateMetadata`, `robots.ts` rules) and JSON-LD script-tag pattern, confirmed against the v14.2.35 docs via context7. No new API surface beyond what the site already uses.
- bun test: built-in test runner, no dependency to add. `bun test` picks up `*.test.ts` files.
- No other libraries are introduced or upgraded.

## Risks

- `prebuild` lifecycle support: `bun run` executes `prebuild` before `build` like npm does; if the host running the build does not, `llms.txt` goes stale. Mitigation: verify during implementation that `bun run build` triggers the script; if not, chain it explicitly (`"build": "node tools/llms-gen.mjs && next build"`).
- JSON-LD validity with hand-written frontmatter text (quotes, angle brackets). Mitigation: all payloads pass through `JSON.stringify`, and unit tests include a description containing quotes and colons.
- Static export must still pass: every change is build-time only (no runtime fs, no dynamic server features). The final build check in verification covers this.
