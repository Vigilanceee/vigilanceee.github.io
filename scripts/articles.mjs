import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import MarkdownIt from 'markdown-it'

const root = resolve(import.meta.dirname, '..')
const md = new MarkdownIt()
const posts = JSON.parse(readFileSync(resolve(root, 'posts.json'), 'utf8'))
const used = new Set(['categories', 'index', '404'])
export const anchor = text => text.trim().toLowerCase()
  .replace(/^(\d+(?:\.\d+)*)\.?\s+.+$/, (_, number) => 'section-' + number.replaceAll('.', '-'))
  .replace(/[^\p{L}\p{N}_-]+/gu, '-').replace(/^-|-$/g, '')

export const articles = posts.map(post => {
  const {slug, filename, date, category} = post
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || used.has(slug)) throw Error('请检查文章地址 ' + slug)
  if (!/^[^/\\]+\.md$/.test(filename) || used.has(filename) || /^(readme|roadmap|发布说明|index|categories)\.md$/i.test(filename)) throw Error('请检查文件名 ' + filename)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !category) throw Error('请检查发布日或分类 ' + filename)
  used.add(filename); used.add(slug)
  const source = readFileSync(resolve(root, filename), 'utf8')
  const tokens = md.parse(source, {})
  const cover = tokens
    .flatMap(token => token.children ?? [])
    .filter(token => token.type === 'image')
    .map(token => token.attrGet('src'))
    .find(src => src?.startsWith('images/'))
  const headings = level => tokens.flatMap((t, i) => t.type === 'heading_open' && t.tag === level ? [tokens[i+1].content] : [])
  const [title,...others] = headings('h1')
  if (!title || others.length) throw Error(filename + ' 应当恰好有一个一级标题')
  const sections = tokens.flatMap((token, index) => {
    if (token.type !== 'heading_open' || !['h2', 'h3'].includes(token.tag)) return []
    const name = tokens[index + 1].content
    const numbered = name.match(/^(\d+(?:\.\d+)*)\.?\s+(.+)$/)
    return [{ name, anchor: anchor(name), number: numbered?.[1], label: numbered?.[2] ?? name }]
  })
  if (new Set(sections.map(s=>s.anchor)).size !== sections.length) throw Error(filename+' 的章节锚点重复')
  return {...post, title, sections, cover: cover ? decodeURI(cover) : undefined, url: '/'+slug+'.html'}
}).sort((a,b) => b.date.localeCompare(a.date))
