import { getPostDescription, getPostLastModified, extractPostImages, type MDXData } from './utils'
import { baseUrl } from 'app/sitemap'

const siteAuthor = {
  '@type': 'Person',
  name: 'Brian Phan',
  url: baseUrl,
}

// Prefer an explicit frontmatter description, fall back to auto-truncated content
export function getSeoDescription(post: MDXData, maxLength: number): string {
  const explicit = post.metadata.description?.trim()
  if (explicit) return explicit
  return getPostDescription(post.content, maxLength)
}

// Prefer comma-separated frontmatter keywords, fall back to the auto list
export function getSeoKeywords(post: MDXData): string[] {
  const parsed = post.metadata.keywords
    ? post.metadata.keywords
        .split(',')
        .map((keyword) => keyword.trim())
        .filter((keyword) => keyword.length > 0)
    : []
  if (parsed.length > 0) return parsed
  return [post.category, 'Brian Phan', 'blog', post.metadata.title]
}

export type BlogPostingJsonLdOptions = {
  maxDescriptionLength: number
  fallbackImage: string
}

export function buildBlogPostingJsonLd(post: MDXData, options: BlogPostingJsonLdOptions) {
  const url = `${baseUrl}/blog/${post.category}/${post.slug}`
  const images = extractPostImages(post.content, baseUrl)

  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.metadata.title,
    description: getSeoDescription(post, options.maxDescriptionLength),
    datePublished: post.metadata.publishedAt,
    dateModified: getPostLastModified(post),
    author: siteAuthor,
    publisher: siteAuthor,
    mainEntityOfPage: url,
    image: images.length > 0 ? images : [options.fallbackImage],
    keywords: getSeoKeywords(post),
  }
}

export type BreadcrumbItem = {
  name: string
  url: string
}

export function buildBreadcrumbJsonLd(items: BreadcrumbItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  }
}

export type WebsiteJsonLdOptions = {
  name: string
}

export function buildWebsiteJsonLd(options: WebsiteJsonLdOptions) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: options.name,
    url: baseUrl,
    publisher: siteAuthor,
  }
}
