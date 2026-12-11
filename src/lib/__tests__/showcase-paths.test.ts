import { describe, expect, it } from 'vitest'

import {
  fileToSlug,
  resolveShowcaseLink,
  slugToHref,
} from '~/lib/showcase-paths'

const GITHUB = 'https://github.com/lewismorgan/lewis'
const SKILL = 'ai/skills/battlenet-api/SKILL.md'

describe('fileToSlug', () => {
  it('drops the .md extension', () => {
    expect(fileToSlug('ai/agents/tailwind-optimizer.agent.md')).toEqual([
      'ai',
      'agents',
      'tailwind-optimizer.agent',
    ])
  })

  it('maps a README to its folder', () => {
    expect(fileToSlug('ai/README.md')).toEqual(['ai'])
  })
})

describe('slugToHref', () => {
  it('prefixes the showcase route', () => {
    expect(slugToHref([])).toBe('/showcase')
    expect(slugToHref(['ai', 'agents'])).toBe('/showcase/ai/agents')
  })
})

describe('resolveShowcaseLink', () => {
  it('turns a relative markdown link into a site route', () => {
    expect(
      resolveShowcaseLink('skills/battlenet-api/SKILL.md', 'ai/README.md'),
    ).toBe('/showcase/ai/skills/battlenet-api/SKILL')
  })

  it('keeps the anchor on a markdown link', () => {
    expect(resolveShowcaseLink('../../README.md#using-them', SKILL)).toBe(
      '/showcase/ai#using-them',
    )
  })

  it('sends other files to GitHub', () => {
    expect(resolveShowcaseLink('./templates/dto.template.rs', SKILL)).toBe(
      `${GITHUB}/blob/main/showcase/ai/skills/battlenet-api/templates/dto.template.rs`,
    )
  })

  it('sends folders to GitHub', () => {
    expect(
      resolveShowcaseLink('skills/battlenet-api/templates', 'ai/README.md'),
    ).toBe(`${GITHUB}/tree/main/showcase/ai/skills/battlenet-api/templates`)
  })

  it('sends markdown outside showcase/ to GitHub', () => {
    expect(resolveShowcaseLink('../../CLAUDE.md', 'ai/README.md')).toBe(
      `${GITHUB}/blob/main/CLAUDE.md`,
    )
  })

  it('rejects a link that climbs out of the repository', () => {
    expect(resolveShowcaseLink('../../../secret', 'ai/README.md')).toBeNull()
  })

  it.each(['https://lewismorgan.dev', '#usage', '/showcase', 'mailto:a@b.co'])(
    'leaves %s unchanged',
    href => {
      expect(resolveShowcaseLink(href, SKILL)).toBe(href)
    },
  )
})
