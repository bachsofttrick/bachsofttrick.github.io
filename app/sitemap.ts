import fs from 'fs'
import path from 'path'
import { execFileSync } from 'child_process'
import { getSortedBlogPosts, getPostLastModified } from 'app/blog/utils';
import type { MetadataRoute } from 'next';

export const baseUrl = 'https://bachsofttrick.github.io'

function today(): string {
  return new Date().toISOString().split('T')[0]
}

function toISODate(value?: string): string {
  if (!value) return today()
  const d = new Date(value.includes('T') ? value : `${value}T00:00:00Z`)
  if (isNaN(d.getTime())) return today()
  return d.toISOString().split('T')[0]
}

// Content files change independently of the build, so ask git when each last changed.
// Falls back to the file mtime when the build runs without git history.
function getFileChangedAt(relativePath: string): string {
  try {
    const committedAt = execFileSync('git', ['log', '-1', '--format=%cs', '--', relativePath], {
      cwd: process.cwd(),
      encoding: 'utf-8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim()
    if (committedAt) return toISODate(committedAt)
  } catch {
    // git missing or not a repository, use mtime below
  }

  try {
    return toISODate(fs.statSync(path.join(process.cwd(), relativePath)).mtime.toISOString())
  } catch {
    return today()
  }
}

function getNewestDate(dates: string[]): string {
  if (dates.length === 0) return today()
  return dates.reduce((newest, date) => (date > newest ? date : newest))
}

export default function sitemap(): MetadataRoute.Sitemap {
  const posts = getSortedBlogPosts()

  const blogs = posts.map((post) => {
    return {
      url: `${baseUrl}/blog/${post.category}/${post.slug}`,
      lastModified: toISODate(getPostLastModified(post)),
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    }
  })

  // Dates come from the content each route renders, not the build date
  const newestPost = getNewestDate(posts.map((post) => toISODate(getPostLastModified(post))))
  const lastModifiedByPath: Record<string, string> = {
    '': getNewestDate([getFileChangedAt('config.json'), newestPost]),
    '/blog': newestPost,
    '/about': getFileChangedAt('app/about/resume.md'),
    '/projects': getFileChangedAt('app/projects/projects.md'),
  }

  const routes: Array<{ path: string; changeFrequency: 'weekly' | 'monthly'; priority: number }> = [
    { path: '', changeFrequency: 'weekly', priority: 1 },
    { path: '/blog', changeFrequency: 'weekly', priority: 0.9 },
    { path: '/about', changeFrequency: 'monthly', priority: 0.8 },
    { path: '/projects', changeFrequency: 'monthly', priority: 0.8 },
  ]

  const staticRoutes = routes.map((route) => ({
    url: `${baseUrl}${route.path}`,
    lastModified: lastModifiedByPath[route.path],
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }))

  return [...staticRoutes, ...blogs]
}
