import { getSortedBlogPosts, getPostLastModified, getAboutPosts, getProjectPosts } from 'app/blog/utils';
import type { MetadataRoute } from 'next';

export const baseUrl = 'https://bachsofttrick.github.io'

function toISODate(value?: string): string | null {
  if (!value) return null
  const d = new Date(value.includes('T') ? value : `${value}T00:00:00Z`)
  if (isNaN(d.getTime())) return null
  return d.toISOString().split('T')[0]
}

function getNewestDate(dates: Array<string | null>): string | null {
  const valid = dates.filter((date): date is string => Boolean(date))
  if (valid.length === 0) return null
  return valid.reduce((newest, date) => (date > newest ? date : newest))
}

export default function sitemap(): MetadataRoute.Sitemap {
  const posts = getSortedBlogPosts()

  const blogs = posts.map((post) => {
    return {
      url: `${baseUrl}/blog/${post.category}/${post.slug}`,
      lastModified: toISODate(getPostLastModified(post)) ?? undefined,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    }
  })

  const newestPost = getNewestDate(posts.map((post) => toISODate(getPostLastModified(post))))
  const aboutUpdatedAt = toISODate(getAboutPosts()[0]?.metadata.updatedAt)
  const projectsUpdatedAt = toISODate(getProjectPosts()[0]?.metadata.updatedAt)

  const routes: Array<{ path: string; lastModified: string | null; changeFrequency: 'weekly' | 'monthly'; priority: number }> = [
    { path: '', lastModified: newestPost, changeFrequency: 'weekly', priority: 1 },
    { path: '/blog', lastModified: newestPost, changeFrequency: 'weekly', priority: 0.9 },
    { path: '/about', lastModified: aboutUpdatedAt, changeFrequency: 'monthly', priority: 0.8 },
    { path: '/projects', lastModified: projectsUpdatedAt, changeFrequency: 'monthly', priority: 0.8 },
  ]

  const staticRoutes = routes.map((route) => ({
    url: `${baseUrl}${route.path}`,
    lastModified: route.lastModified ?? undefined,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }))

  return [...staticRoutes, ...blogs]
}
