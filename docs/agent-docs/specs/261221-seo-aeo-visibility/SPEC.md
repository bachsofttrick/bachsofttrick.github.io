# Spec: SEO and AEO visibility improvements

Status: verified
Request: "Help me improve my blog site visibility through SEO and AEO. You have access to the development site on localhost:3000, and Chrome for viewing it."

## Overview

The site already has a baseline SEO layer (sitemap, robots.txt, canonical URLs, OpenGraph/Twitter cards, Person and BlogPosting JSON-LD, RSS). Search snippets and AI answer engines still get weak material: meta descriptions are mid-sentence auto-truncations, the BlogPosting schema lacks dates and publisher, there is no breadcrumb or website schema, and AI crawlers get no explicit policy. This feature upgrades that layer so search engines and answer engines (ChatGPT, Perplexity, Claude, AI Overviews) can index, quote, and cite the site accurately.

## User Stories

- As a blog author, I want to hand-write a post's description and keywords, so that search snippets show a deliberate summary instead of truncated body text.
- As a search engine, I want complete BlogPosting, BreadcrumbList, and WebSite structured data, so that I can index the site with correct dates, authorship, and hierarchy.
- As an AI answer engine, I want llms.txt and an explicit crawler policy, so that I can discover, read, and cite the site's content.
- As a blog author, I want a supported convention for answer-style summary blocks in new posts, so that AI engines quote text I chose, not arbitrary fragments.

## Acceptance Criteria

- AC-1: A post whose frontmatter contains `description` uses that exact text as the meta description, OpenGraph description, Twitter description, RSS description, and BlogPosting JSON-LD description. Posts without the field keep the existing auto-truncated behavior.
- AC-2: A post whose frontmatter contains `keywords` (comma-separated) uses those keywords for the page metadata keywords and the BlogPosting JSON-LD `keywords`. Posts without the field keep the existing auto-generated keywords.
- AC-3: Every blog post page's BlogPosting JSON-LD includes `dateModified` (from `updatedAt`, falling back to `publishedAt`), a `publisher` object identifying Brian Phan and the site URL, and an `image` that falls back to the default portrait when the post has no images.
- AC-4: Every blog post page emits a BreadcrumbList JSON-LD with the chain Home > Blog > Category > Post, using absolute URLs.
- AC-5: The home page emits WebSite JSON-LD with the site name, URL, and a reference to the Person schema already published in the root layout.
- AC-6: robots.txt explicitly allows known AI/answer-engine crawlers (at minimum: GPTBot, OAI-SearchBot, ChatGPT-User, ClaudeBot, Claude-Web, anthropic-ai, PerplexityBot, Google-Extended, Applebot, Applebot-Extended, meta-externalagent, Bytespider) in addition to the existing allow-all rule, and keeps the sitemap link.
- AC-7: Running the site build regenerates both `public/llms.txt` and `public/llms-full.txt` automatically; the generated files use a post's frontmatter `description` when present (auto-summary otherwise), and both files end up in the static build output.
- AC-8: New posts can include a visible answer-style summary block near the top of the content via a supported MDX convention; the `newpost` scaffold template includes a ready-to-use placeholder for it, and the blog author docs describe the convention.
- AC-9: Existing behavior is preserved: hidden posts stay excluded from sitemap, RSS, and llms.txt; the static export build passes; all previously emitted URLs remain unchanged.

## Edge Cases

- Post without `description` or `keywords` frontmatter: behaves exactly as today (auto-truncated description, auto-generated keywords).
- Frontmatter value containing colons (for example a URL in `description`): the parser must keep the full value, not truncate at the first colon.
- Post with no images: BlogPosting JSON-LD and OG tags fall back to the default portrait image, as OG already does.
- Frontmatter `keywords` given as a comma-separated string: parsed into a list, trimmed, empty entries dropped.
- llms generation failure during build: the build fails loudly rather than silently shipping a stale file.

## Non-Goals

- Rewriting or retrofitting existing posts' content (summary blocks are for new posts only).
- Site search functionality or a SearchAction schema (blog filtering is client-side only).
- Auto-generated OG banner images.
- Analytics or Google Analytics changes.
- Multilingual or hreflang support.
- Sitemap image extensions.
- Full-text RSS feed content (`content:encoded`); the feed keeps description-only items.

## Open Questions

None blocking.
