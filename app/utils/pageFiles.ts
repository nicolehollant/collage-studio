import type { EditorElement, EditorPage, Project } from '~/types/project'

export const slugify = (name: string) =>
  (name || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'page'

// filename for an exported page: index.html for the first page, suffixed
// when the slug is "index" or collides with an earlier page (archive's fname)
export function pageFileName(project: Project, page: EditorPage): string {
  const index = project.pages.indexOf(page)
  const slug = slugify(page.name)
  if (index === 0) return 'index.html'
  if (slug === 'index' || project.pages.some((q, j) => j < index && slugify(q.name) === slug))
    return `${slug}-${index}.html`
  return `${slug}.html`
}

// filename for an exported image asset, shared by HTML + ZIP generation
export const assetFileName = (el: EditorElement) => el.name.replace(/[\\/:*?"<>|]/g, '_') || el.id
