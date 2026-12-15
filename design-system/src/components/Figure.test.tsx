// SPDX-License-Identifier: Apache-2.0
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import { Figure } from './Figure'

afterEach(cleanup)

describe('Figure', () => {
  it('reserves the image box and offers each source format', () => {
    const { container } = render(
      <Figure
        src="/a.jpg"
        width={1600}
        height={900}
        alt="The stage screen"
        srcSet="/a-800.jpg 800w, /a-1600.jpg 1600w"
        sizes="100vw"
        sources={[
          { type: 'image/avif', srcSet: '/a-800.avif 800w' },
          { type: 'image/webp', srcSet: '/a-800.webp 800w' },
        ]}
        caption="Slide: A Speaker, Company"
      />,
    )
    const img = screen.getByRole('img', { name: 'The stage screen' })
    expect(img).toHaveAttribute('width', '1600')
    expect(img).toHaveAttribute('height', '900')
    expect(img).toHaveAttribute('loading', 'lazy')
    expect(img).toHaveAttribute('sizes', '100vw')
    const types = [...container.querySelectorAll('source')].map((s) => s.getAttribute('type'))
    expect(types).toEqual(['image/avif', 'image/webp'])
    expect(container.querySelector('figcaption')).toHaveTextContent('Slide: A Speaker, Company')
  })

  it('leaves the caption out when there is none', () => {
    const { container } = render(<Figure src="/a.jpg" width={4} height={3} alt="A photo" />)
    expect(container.querySelector('figcaption')).toBeNull()
    expect(container.querySelector('source')).toBeNull()
  })

  it('puts other attributes on the figure', () => {
    const { container } = render(
      <Figure src="/a.jpg" width={4} height={3} alt="A photo" data-shown="" style={{ flexGrow: 1.5 }} />,
    )
    const figure = container.querySelector('figure')!
    expect(figure).toHaveAttribute('data-shown', '')
    expect(figure.style.flexGrow).toBe('1.5')
  })
})
