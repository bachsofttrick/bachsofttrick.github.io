import Link from 'next/link'
import { MDXRemote } from 'next-mdx-remote/rsc'
import { highlight } from 'sugar-high'
import React from 'react'
import '@/app/styles/mdx.css'
import { Quote } from './extra'
import Carousel from './ImageCarousel'

function Table({ data }: { data: { headers: any[], rows: any[] }}) {
  let headers = data.headers.map((header, index) => (
    <th key={index}>{header}</th>
  ))
  let rows = data.rows.map((row, index) => (
    <tr key={index}>
      {row.map((cell, cellIndex) => (
        <td key={cellIndex}>{cell}</td>
      ))}
    </tr>
  ))

  return (
    <table className='m-4'>
      <thead>
        <tr>{headers}</tr>
      </thead>
      <tbody>{rows}</tbody>
    </table>
  )
}

function YoutubeEmbed({videoId, link}: {videoId?: string, link?: string}) {
  const href = videoId ? `https://youtube.com/embed/${videoId}` : link
  return (
    <div className="flex justify-center my-4">
      <iframe width="560" height="315" src={href} title="YouTube video player" allow="accelerometer; autoplay;
      clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share;"
      referrerPolicy="strict-origin-when-cross-origin" allowFullScreen/>
    </div>
  )
}

function ElementInTwoCols({left, right}: {left: React.ReactNode, right: React.ReactNode}) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div>{left}</div>
      <div>{right}</div>
    </div>
  )
}

function DoubleYtEmbed({vid1, vid2}: {vid1: string, vid2: string}) {
  return (
    <ElementInTwoCols 
      left={
        <YoutubeEmbed videoId={vid1} />
      } right={
        <YoutubeEmbed videoId={vid2} />
      }
    /> 
  )
}

function CustomLink(props: { href: string, children: any }) {
  let href = props.href

  if (href.startsWith('/')) {
    return (
      <Link {...props}>
        {props.children}
      </Link>
    )
  }

  if (href.startsWith('#')) {
    return <a {...props} />
  }

  // Add youtube video
  if (href.startsWith('https://www.youtube.com/embed') || href.startsWith('https://youtube.com/embed')) {
    return <YoutubeEmbed link={href}></YoutubeEmbed>
  }

  return <a target="_blank" rel="noopener noreferrer" {...props} />
}

type GalleryConfig = {
  folder: string,
  imgs: string[],
  className?: string,
  gridColumns?: number
};

function Gallery({folder, imgs, className, gridColumns}: GalleryConfig) {
  const actualFolder = folder ? '/images/' + folder + '/' : '';
  if (gridColumns && gridColumns > 0) {
    return (
      <p className={`grid grid-cols-1 md:grid-cols-${gridColumns} gap-4`}>
        {imgs.map((src) => <img key={src} src={actualFolder + src} />)}
      </p>
    )
  }
  return (
    <p className={className ?? 'image-container'}>
      {imgs.map((src) => <img key={src} src={actualFolder + src} />)}
    </p>
  )
}

function Image(props = {
  src: '', alt: ''
}) {
  // Deprecated, use Gallery component instead
  // if (props.alt.includes('gallery')) {
  //   const imgs = props.src.split(',')
  //   const result = (<Gallery imgs={imgs} />)
  //   return result
  // }

  return (
    <p className='flex justify-center'>
      <img {...props} />
    </p>
  )
}

function Code({ children, ...props }) {
  let codeHTML = highlight(children)
  return <code dangerouslySetInnerHTML={{ __html: codeHTML }} {...props} />
}

export function slugify(str: string) {
  return str
    .toString()
    .toLowerCase()
    .trim() // Remove whitespace from both ends of a string
    .replace(/\s+/g, '-') // Replace spaces with -
    .replace(/&/g, '-and-') // Replace & with 'and'
    .replace(/[^\w\-]+/g, '') // Remove all non-word characters except for -
    .replace(/\-\-+/g, '-') // Replace multiple - with single -
}

function createHeading(level: number, type = '') {
  let className;
  switch (type) {
    case 'resume':
      className = 'flex justify-center'
      break;
    default:
      break;
  }

  const Heading = ({ children }) => {
    let slug = slugify(children)
    return React.createElement(
      `h${level}`,
      { id: slug,
        className
      },
      [
        React.createElement('a', {
          href: `#${slug}`,
          key: `link-${slug}`,
          className: 'anchor',
        }),
      ],
      children
    )
  }

  Heading.displayName = `Heading${level}`

  return Heading
}

function Summary({ children }: { children?: React.ReactNode }) {
  return (
    <div className="summary">
      <p className="summary-label">TL;DR</p>
      <p>{children}</p>
    </div>
  )
}

// Add more components here
let components = {
  h1: createHeading(1),
  h2: createHeading(2),
  h3: createHeading(3),
  h4: createHeading(4),
  h5: createHeading(5),
  h6: createHeading(6),
  img: Image,
  a: CustomLink,
  code: Code,
  Table,
  YoutubeEmbed,
  DoubleYtEmbed,
  Gallery,
  Quote,
  Carousel,
  ElementInTwoCols,
  Summary,
}

export function CustomMDX(props: { type?: string, source: string, components?: any }) {
  switch (props.type) {
    case 'resume':
      components.h4 = createHeading(4, props.type)
      break;
    default:
      break;
  }
  return (
    <MDXRemote
      {...props}
      components={{ ...components, ...(props.components || {}) }}
    />
  )
}
