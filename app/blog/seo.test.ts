import { describe, expect, test } from 'bun:test'
import {
  buildBlogPostingJsonLd,
  buildBreadcrumbJsonLd,
  buildWebsiteJsonLd,
  getSeoDescription,
  getSeoKeywords,
} from './seo'
import { getPostDescription, type MDXData } from './utils'

const siteUrl = 'https://bachsofttrick.github.io'
const fallbackImage = `${siteUrl}/images/portrait.png`

function makePost(
  overrides: {
    metadata?: Partial<MDXData['metadata']>
    content?: string
    category?: string
    slug?: string
  } = {},
): MDXData {
  return {
    metadata: {
      title: 'Unit testing the SEO helpers',
      publishedAt: '2026-01-01T10:00:00',
      hidden: false,
      order: 1,
      ...overrides.metadata,
    },
    slug: overrides.slug ?? 'seo-helpers',
    category: overrides.category ?? 'Tech',
    content: overrides.content ?? 'Short plain intro used as the auto description.',
  }
}

describe('getSeoDescription', () => {
  test('returns the frontmatter description verbatim after trimming', () => {
    const post = makePost({
      metadata: { description: '  A hand written summary with detail.  ' },
    })
    expect(getSeoDescription(post, 40)).toBe('A hand written summary with detail.')
  })

  test('falls back to auto truncated content for a whitespace-only description', () => {
    const post = makePost({ metadata: { description: '   ' } })
    expect(getSeoDescription(post, 40)).toBe(getPostDescription(post.content, 40))
    expect(getSeoDescription(post, 40).endsWith('...')).toBe(true)
  })

  test('falls back to auto truncated content when the description is absent', () => {
    const post = makePost()
    expect(getSeoDescription(post, 200)).toBe(getPostDescription(post.content, 200))
    expect(getSeoDescription(post, 200)).toBe(post.content)
  })

  test('respects the maxLength truncation of getPostDescription in the fallback', () => {
    const longContent =
      'This is a long paragraph of plain text that definitely exceeds the thirty character limit set for truncation.'
    const post = makePost({ content: longContent })
    const result = getSeoDescription(post, 30)
    expect(result).toBe(getPostDescription(longContent, 30))
    expect(result.endsWith('...')).toBe(true)
    expect(result.length).toBeLessThanOrEqual(33)
  })

  test('keeps a description containing colons and double quotes intact', () => {
    // The frontmatter parser preserves inner colons and quotes after unescaping
    const parsedDescription = 'Parsing "bun test": colons and "quotes" survive: end'
    const post = makePost({ metadata: { description: parsedDescription } })
    expect(getSeoDescription(post, 40)).toBe(parsedDescription)
  })
})

describe('getSeoKeywords', () => {
  test('parses comma separated keywords with trimming and drops empty entries', () => {
    const post = makePost({ metadata: { keywords: 'bun, seo , ,  json-ld ' } })
    expect(getSeoKeywords(post)).toEqual(['bun', 'seo', 'json-ld'])
  })

  test('falls back to the auto list for an input of only commas and spaces', () => {
    const post = makePost({ metadata: { keywords: ' , , , ' } })
    expect(getSeoKeywords(post)).toEqual([
      'Tech',
      'Brian Phan',
      'blog',
      'Unit testing the SEO helpers',
    ])
  })

  test('falls back to the auto list when keywords are absent', () => {
    const post = makePost()
    expect(getSeoKeywords(post)).toEqual([
      'Tech',
      'Brian Phan',
      'blog',
      'Unit testing the SEO helpers',
    ])
  })
})

describe('buildBlogPostingJsonLd', () => {
  const options = { maxDescriptionLength: 40, fallbackImage }

  test('uses updatedAt as dateModified when present', () => {
    const post = makePost({ metadata: { updatedAt: '2026-06-15T08:00:00' } })
    const jsonLd = buildBlogPostingJsonLd(post, options)
    expect(jsonLd.dateModified).toBe('2026-06-15T08:00:00')
    expect(jsonLd.datePublished).toBe('2026-01-01T10:00:00')
  })

  test('falls back to publishedAt for dateModified when updatedAt is absent', () => {
    const post = makePost()
    const jsonLd = buildBlogPostingJsonLd(post, options)
    expect(jsonLd.dateModified).toBe('2026-01-01T10:00:00')
  })

  test('uses post images when the content has markdown images', () => {
    const post = makePost({
      content:
        'Intro line.\n\n![alt](/images/blog/Tech/26/260101/img.png)\n\nClosing line.',
    })
    const jsonLd = buildBlogPostingJsonLd(post, options)
    expect(jsonLd.image).toEqual([
      `${siteUrl}/images/blog/Tech/26/260101/img.png`,
    ])
  })

  test('uses the fallback image when the post has no images', () => {
    const post = makePost({ content: 'No images in this body text.' })
    const jsonLd = buildBlogPostingJsonLd(post, options)
    expect(jsonLd.image).toEqual([fallbackImage])
  })

  test('identifies Brian Phan as author and publisher with the site URL', () => {
    const jsonLd = buildBlogPostingJsonLd(makePost(), options)
    const person = { '@type': 'Person', name: 'Brian Phan', url: siteUrl }
    expect(jsonLd.author).toEqual(person)
    expect(jsonLd.publisher).toEqual(person)
  })

  test('points mainEntityOfPage at the absolute post URL', () => {
    const jsonLd = buildBlogPostingJsonLd(makePost(), options)
    expect(jsonLd.mainEntityOfPage).toBe(`${siteUrl}/blog/Tech/seo-helpers`)
  })

  test('carries the resolved description and keywords', () => {
    const post = makePost({
      metadata: {
        description: 'Explicit summary for the structured data.',
        keywords: 'bun, testing',
      },
    })
    const jsonLd = buildBlogPostingJsonLd(post, options)
    expect(jsonLd.description).toBe('Explicit summary for the structured data.')
    expect(jsonLd.keywords).toEqual(['bun', 'testing'])
    expect(jsonLd.headline).toBe('Unit testing the SEO helpers')
    expect(jsonLd['@type']).toBe('BlogPosting')
    expect(jsonLd['@context']).toBe('https://schema.org')
  })
})

describe('buildBreadcrumbJsonLd', () => {
  test('emits 1-based positions in order with names and absolute URLs', () => {
    const post = makePost()
    const jsonLd = buildBreadcrumbJsonLd([
      { name: 'Home', url: siteUrl },
      { name: 'Blog', url: `${siteUrl}/blog` },
      { name: post.category, url: `${siteUrl}/blog/${post.category}` },
      { name: post.metadata.title, url: `${siteUrl}/blog/${post.category}/${post.slug}` },
    ])
    expect(jsonLd['@type']).toBe('BreadcrumbList')
    expect(jsonLd.itemListElement).toEqual([
      { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
      { '@type': 'ListItem', position: 2, name: 'Blog', item: `${siteUrl}/blog` },
      { '@type': 'ListItem', position: 3, name: 'Tech', item: `${siteUrl}/blog/Tech` },
      {
        '@type': 'ListItem',
        position: 4,
        name: 'Unit testing the SEO helpers',
        item: `${siteUrl}/blog/Tech/seo-helpers`,
      },
    ])
  })
})

describe('buildWebsiteJsonLd', () => {
  test('uses the given name, the site base URL, and the Person publisher', () => {
    const jsonLd = buildWebsiteJsonLd({ name: "Brian Phan's blog" })
    expect(jsonLd['@context']).toBe('https://schema.org')
    expect(jsonLd['@type']).toBe('WebSite')
    expect(jsonLd.name).toBe("Brian Phan's blog")
    expect(jsonLd.url).toBe(siteUrl)
    expect(jsonLd.publisher).toEqual({
      '@type': 'Person',
      name: 'Brian Phan',
      url: siteUrl,
    })
  })
})
