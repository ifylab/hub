// SPDX-License-Identifier: Apache-2.0
// A photo with its caption: a <picture> whose sources (AVIF, WebP) the site's image
// pipeline makes, over an <img> that always carries its width, height and alt, so the
// box is reserved before the image loads. The caption is set in the label face. Other
// attributes go on the <figure>.
import type { HTMLAttributes, ReactNode } from 'react'
import styles from './Figure.module.css'

export interface FigureSource {
  /** MIME type, e.g. 'image/avif'. */
  type: string
  srcSet: string
}

export interface FigureProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
  src: string
  width: number
  height: number
  alt: string
  srcSet?: string
  sources?: FigureSource[]
  sizes?: string
  caption?: ReactNode
  loading?: 'lazy' | 'eager'
  className?: string
}

export function Figure({
  src,
  width,
  height,
  alt,
  srcSet,
  sources = [],
  sizes,
  caption,
  loading = 'lazy',
  className,
  ...rest
}: FigureProps) {
  return (
    <figure className={[styles.figure, className].filter(Boolean).join(' ')} {...rest}>
      <picture>
        {sources.map((s) => (
          <source key={s.type} type={s.type} srcSet={s.srcSet} sizes={sizes} />
        ))}
        <img
          className={styles.img}
          src={src}
          srcSet={srcSet}
          sizes={sizes}
          width={width}
          height={height}
          alt={alt}
          loading={loading}
          decoding="async"
        />
      </picture>
      {caption ? <figcaption className={styles.caption}>{caption}</figcaption> : null}
    </figure>
  )
}
