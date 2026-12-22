# Tooling & Build

Development tools, CLI utilities, and deployment pipeline.

## Location

```
tools/
├── new-post.mjs          # CLI to scaffold new blog posts
├── resize-image.mjs      # CLI to batch resize images
├── gallery-gen.mjs       # CLI to generate Gallery/Carousel MDX tag from image directory
├── llms-gen.mjs          # CLI to generate llms.txt / llms-full.txt for AI discovery
└── template.md           # Markdown template for new posts

package.json             # Scripts and dependencies
next.config.js           # Next.js configuration
postcss.config.js        # Tailwind CSS configuration
tsconfig.json            # TypeScript configuration
app/declarations.d.ts    # TypeScript CSS module declarations
```

## Entry Points

- `package.json` scripts section (bun commands)
- `tools/new-post.mjs` — Manual invocation: `bun run newpost <category> <title>`
- `tools/resize-image.mjs` — Manual invocation: `bun run image`
- `tools/gallery-gen.mjs` — Manual invocation: `node tools/gallery-gen.mjs <category> <date> [-c] [-g]`
- `tools/llms-gen.mjs` — Automatic via the `prebuild` script on every `bun run build`; also manual: `bun run llms`

## Architecture / Key Components

### New Post Scaffolding (`tools/new-post.mjs`)

**Purpose**: Create a new blog post file with correct frontmatter and folder structure.

**Invocation**:
```bash
bun run newpost <category> <title>
# Example: bun run newpost t "My Tech Post"
```

**Category Shortcuts** (from `config.json`):
- `t` → Tech
- `c` → Cooking
- `l` → Life
- `p` → Photography
- `f` → Film

**Folder Structure**:
- Categories must exist in `config.json.tools.newPost`
- Creates directory: `app/blog/posts/[Category]/[YY]/`
- Year folder auto-created based on current date

**File Naming**:
- Base filename: `YYMMDD.md` (e.g., `251128.md`)
- If base exists, increments: `YYMMDD-1.md`, `YYMMDD-2.md`, etc.
- Order field incremented accordingly

**Frontmatter Template**:
```markdown
---
title: {title}
publishedAt: {YYYY-MM-DD}
order: {auto-incremented}
hidden: false
# description:
# keywords:
---

<!-- <Summary>One-sentence answer to the post title goes here.</Summary> -->
```

The commented `description:`/`keywords:` lines and the `<Summary>` example come from `tools/template.md`; uncomment them to set an explicit SEO description, keywords, and a TL;DR callout.

**Key Functions**:
- `getValueFromConfig(key)` — Maps category shortcut (t, c, l, p, f) to full name
- `checkFolderPath(dirPath)` — Creates directory if not exists
- `getTodayDate(fullDate)` — Returns current date as YYMMDD or YYYY-MM-DD
- `getNextOrderNumber()` — Scans existing files, determines next order number
- `createMarkdownFile(title, order)` — Reads template.md, replaces placeholders, writes file

**Logic Flow**:
1. Parse arguments: category shortcut, title
2. Look up full category name in config
3. Get today's date in YYMMDD format
4. Create year folder if not exists
5. Check for existing files: base name, then numbered variants
6. Determine next order number
7. Create template content with placeholders filled
8. Write to file

### Gallery Tag Generator (`tools/gallery-gen.mjs`)

**Purpose**: Generate a `<Gallery>` or `<Carousel>` MDX tag from images in a post's public image directory and append it to the post file.

**Invocation**:
```bash
node tools/gallery-gen.mjs <category> <date> [-c] [-g]
# Example (gallery with grid columns): node tools/gallery-gen.mjs t 260508 -g
# Example (carousel):                  node tools/gallery-gen.mjs c 251126 -c
```

**Flags**:
- `-c` — Output a `<Carousel>` tag instead of `<Gallery>`
- `-g` — Add `gridColumns={N}` to the `<Gallery>` tag (N = number of files found)

**Behavior**:
1. Resolves category shortcut via `config.json` (same shortcuts as `new-post.mjs`)
2. Reads image filenames from `public/images/blog/[category]/[year]/[date]/`
3. Sorts filenames alphabetically, excludes dotfiles
4. Builds tag using `folder='blog/[category]/[year]/[date]'` and plain filenames in `imgs`
5. Appends the tag to `app/blog/posts/[category]/[year]/[date].md`

**Output format**:
```mdx
<Gallery folder='blog/Tech/26/260508' imgs={['img1.jpg', 'img2.jpg']} gridColumns={2}/>
<Carousel folder='blog/Cooking/25/251126' imgs={['img1.jpg', 'img2.jpg']}/>
```

### LLMs.txt Generator (`tools/llms-gen.mjs`)

**Purpose**: Generate `public/llms.txt` (curated: recent N posts per category) and `public/llms-full.txt` (exhaustive: all posts) so AI assistants can discover and cite the site. Both files are written on every run; the tool is wired as the `prebuild` script, so `bun run build` regenerates both before `next build`. Both files deploy automatically since Next.js copies `public/` to `build/`.

**Invocation**:
```bash
bun run build   # prebuild runs the generator automatically (writes both files)
bun run llms    # manual run (also writes both files)
```
The old `--full` flag is gone; there are no flags.

**Configuration** (from `config.json` `tools.llms`):
- `output`: `"public/llms.txt"` — curated file path
- `fullOutput`: `"public/llms-full.txt"` — exhaustive file path
- `descLength`: 160 — one-line summary length per post
- `postsPerCategory`: 10 — recent posts shown per category in curated file

**Behavior**:
1. Reads `baseUrl` from `app/sitemap.ts` (single source of truth, regex-parsed)
2. Walks `app/blog/posts/[Category]/[YY]/[slug].md`, parses frontmatter, skips `hidden: true`
3. Sorts by `publishedAt` descending; per-post summaries prefer the frontmatter `description` and fall back to a stripped-markdown one-line summary
4. Emits header from `config.json` (`personalSummary`, `contactInfo`), one section per category, footer pointing to `sitemap.xml` and `rss.xml`
5. Writes both files on every run: curated `llms.txt` (capped at `postsPerCategory` per category) and exhaustive `llms-full.txt`

### Image Resizing (`tools/resize-image.mjs`)
**Purpose**: Batch resize images to standard height (720px) for blog posts.

**Invocation**:
```bash
bun run image
```

**Configuration** (from `config.json`):
- `extToLook`: ["jpg", "jpeg", "png"] — file types to process
- `dirToLook`: "./temp/" — input directory
- `resizedHeight`: 720 — target height in pixels

**Behavior**:
- Scans `./temp/` for image files with matching extensions
- Resizes each to 720px height (width auto-scaled to maintain aspect ratio)
- Outputs resized image back to `./temp/` (overwrites or creates new)
- Uses `sharp` library for image processing

**Use Case**:
- Download/export images from phone or camera
- Drop in `./temp/` folder
- Run `bun run image` to batch resize
- Move resized images to `public/images/blog/[category]/[year]/[slug]/`

### Configuration Files

**package.json**:
```json
{
  "private": true,
  "homepage": "https://bachsofttrick.github.io/",
  "scripts": {
    "predeploy": "bun run build",
    "deploy": "gh-pages -d build --nojekyll",
    "dev": "next dev",
    "prebuild": "node tools/llms-gen.mjs",
    "build": "next build",
    "start": "next start",
    "image": "node ./tools/resize-image.mjs",
    "newpost": "node ./tools/new-post.mjs",
    "llms": "node tools/llms-gen.mjs",
    "galleryg": "node tools/gallery-gen.mjs",
    "spell": "cspell"
  }
}
```

**Scripts**:
- `dev` — Start dev server on :3000
- `prebuild` — Hook that runs before `build`; regenerates `public/llms.txt` and `public/llms-full.txt`
- `build` — Compile Next.js to static output in `build/` (llms generation runs first via prebuild)
- `start` — Run static server (rarely used)
- `predeploy` — Hook that runs before `deploy` (runs build first)
- `deploy` — Push `build/` folder to `gh-pages` branch via `gh-pages` library
- `image` — Run image resize tool
- `newpost` — Run new post scaffolding tool
- `llms` — Run llms.txt generator manually (same as prebuild)
- `galleryg` — Run gallery tag generator tool
- `spell` — Run cspell spell check

**Unit tests**: `app/blog/seo.test.ts` (17 tests, Bun test runner) covers the SEO helpers; run with `bun test`. `@types/bun` is the devDependency backing the test types.

**next.config.js**:
```javascript
{
  output: 'export',           // Static export (no Node.js runtime)
  distDir: 'build',           // Output to build/ instead of .next/
  webpack(config) {
    config.resolve.fallback = {
      fs: false               // Disable fs module in client (build-time only)
    };
    return config;
  }
}
```

**Key Setting**: `output: 'export'` makes Next.js compile to static HTML (suitable for GitHub Pages). No server runtime.

**tsconfig.json**:
```json
{
  "compilerOptions": {
    "target": "es2015",
    "strict": false,
    "strictNullChecks": true,
    "baseUrl": ".",
    "paths": { "@/*": ["./*"] }
  }
}
```

**TypeScript Settings**:
- Global strict mode OFF (`strict: false`)
- But null checks ON (`strictNullChecks: true`)
- `baseUrl: "."` allows `@/` alias imports

**postcss.config.js**:
```javascript
module.exports = {
  plugins: {
    '@tailwindcss/postcss': {},
  },
};
```

**Tailwind Integration**: Uses Tailwind CSS v4 alpha with new `@tailwindcss/postcss` plugin.

## Data Flow

**Development Workflow**:
1. `bun install` — Install dependencies
2. `bun run dev` — Start dev server with hot reload
3. Edit markdown files, components, styles
4. Changes visible immediately in browser

**New Post Creation**:
1. `bun run newpost t "My Title"` — Scaffolds file at correct path
2. Edit `app/blog/posts/Tech/25/YYMMDD.md`
3. Add images to `public/images/blog/Tech/25/YYMMDD/`
4. Commit and push

**Image Preparation**:
1. Export/download images from phone, camera, screenshot tools
2. Drop in `./temp/` folder
3. `bun run image` — Batch resize to 720px height
4. Move from `./temp/` to `public/images/blog/[category]/[year]/[slug]/`
5. Reference in markdown: `![alt](/images/blog/.../image.jpg)`

**Build & Deployment**:
1. `bun run predeploy` → `bun run build` (if run directly, else automatic)
2. `prebuild` runs `tools/llms-gen.mjs`, regenerating `public/llms.txt` and `public/llms-full.txt`
3. Next.js reads all markdown files, pre-renders routes via `generateStaticParams`
4. Output: `build/` folder with static HTML, CSS, JS
5. `bun run deploy` → `gh-pages -d build` pushes to GitHub Pages branch
6. GitHub Pages serves from `https://bachsofttrick.github.io/`

## Dependencies

**Core**:
- `next@^14.2.8` — React framework with App Router
- `react@18.2.0`, `react-dom@18.2.0` — UI library
- `typescript@5.3.3` — Type checking

**Build & Styling**:
- `tailwindcss@4.0.0-alpha.13` — Utility CSS framework
- `@tailwindcss/postcss@4.0.0-alpha.13` — Tailwind CSS v4 plugin for PostCSS
- `postcss@^8.4.35` — CSS transformer

**Content**:
- `next-mdx-remote@^4.4.1` — Server-side MDX rendering
- `sugar-high@^0.6.0` — Syntax highlighting for code blocks

**UI & Fonts**:
- `geist@1.2.2` — Geist Sans and Geist Mono fonts
- `@mui/material@^6.0.2` — Material-UI components (Pagination, Select, etc.)
- `@emotion/react@^11.13.3`, `@emotion/styled@^11.13.0` — MUI styling deps

**Image Processing**:
- `sharp@^0.34.5` — Image resizing library (CLI tool)

**Testing**:
- `@types/bun@^1.5.0` (devDependency) — Types for the Bun test runner used by `app/blog/seo.test.ts` (`bun test`)

**Deployment**:
- `gh-pages@^6.3.0` — Publish `build/` to GitHub Pages branch

**Analytics**:
- `@next/third-parties@^16.0.0` — Google Analytics integration

## Patterns & Conventions

**CLI Tool Style**:
- Both tools are `.mjs` (ES modules)
- Structured with named functions (not classes)
- File system operations at runtime (tools, not Next.js build)
- Error handling: simple console.error + process.exit(1)

**Template Approach**:
- New post tool reads `tools/template.md`, replaces placeholders
- Enables quick post scaffolding without hardcoding template in JS

**Config-Driven**:
- Category shortcuts, image resize height, max description length all in `config.json`
- Changes to config require rebuild (Next.js imports at build time)
- Tools read config dynamically at runtime

**Deployment Pipeline**:
- `prebuild` hook regenerates `llms.txt`/`llms-full.txt` before every build, so new posts ship to AI indexes without remembering to run the tool manually
- `predeploy` hook ensures build runs before deploy
- `--nojekyll` flag tells GitHub Pages to serve files as-is (no Jekyll processing)
- All build artifacts in `build/` folder (gitignored in source)

## Gotchas & Non-Obvious Logic

**Build-Time Only File Access**:
- `app/blog/utils.ts` uses `fs` module to read markdown at build time
- Next.js automatically strips `fs` usage from client bundle
- `next.config.js` has fallback for fs: false (webpack safety)
- At runtime (GitHub Pages), no file system available; all content pre-rendered as HTML

**Order Numbering**:
- `getNextOrderNumber()` scans files for `YYMMDD-N.md` pattern
- Base file `YYMMDD.md` is NOT renamed to `YYMMDD-1.md` (that line is commented out)
- So if multiple posts exist, order starts at 2, not 1 (if base file exists)
- Logic may seem backwards; intentional design (preserves base file naming)

**Category Shortcut Mapping**:
- Tool reads config to map single-letter shortcuts to category names
- If shortcut not in config, tool exits with error
- No validation of category name (assumes valid folder names in config)

**Image Path Convention**:
- Resize tool reads from `./temp/` but doesn't auto-organize by category/date
- Manual step required: move resized images to correct `public/images/blog/` subfolder
- Prevents accidental overwrites but adds friction

**Tailwind CSS v4 Alpha**:
- Project uses alpha version of Tailwind CSS v4 (may have breaking changes)
- Uses new `@tailwindcss/postcss` plugin instead of traditional config file
- No `tailwind.config.js` in project (config may be in postcss plugin or global CSS)

**GitHub Pages Subpath vs Root**:
- `package.json` homepage: `https://bachsofttrick.github.io/` (root)
- Not deployed to subdirectory like `bachsofttrick.github.io/portfolio/`
- Important for Next.js basePath setting (not configured, so defaults to /)

## Open Questions

- Why template.md is separate file instead of hardcoded string in new-post.mjs
- Whether image resize tool should auto-organize output by date or category
- Whether Tailwind v4 alpha stability is acceptable for production site
- Why category folders aren't auto-created if missing (requires manual mkdir)
- Whether new post tool should validate title uniqueness or slug conflicts
