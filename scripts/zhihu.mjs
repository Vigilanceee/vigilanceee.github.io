import fs from 'node:fs'
import path from 'node:path'
import MarkdownIt from 'markdown-it'
import { articles } from './articles.mjs'

const root = fs.realpathSync(path.join(import.meta.dirname, '..'))
const md = new MarkdownIt({ html: false })
const { escapeHtml } = md.utils
const mime = { '.png': 'png', '.jpg': 'jpeg', '.jpeg': 'jpeg', '.webp': 'webp', '.gif': 'gif', '.svg': 'svg+xml' }

// Keep the Markdown portable and embed the very same images in the offline helper.
const image = md.renderer.rules.image
md.renderer.rules.image = (tokens, index, opts, env, renderer) => {
  const token = tokens[index]
  const src = token.attrGet('src')
  const file = decodeURIComponent(src.split(/[?#]/)[0])
  const type = mime[path.extname(file).toLowerCase()]
  if (!type || !file || file.startsWith('/') || /^[a-z]+:/i.test(file) || file.split('/').includes('..')) {
    throw new Error(`知乎导出需要本地图片，请使用相对路径：${src}`)
  }
  const input = fs.realpathSync(path.join(root, file))
  if (!input.startsWith(root + path.sep)) throw new Error(`配图超出项目目录：${src}`)
  const output = path.join(env.folder, file)
  fs.mkdirSync(path.dirname(output), { recursive: true })
  const bytes = fs.readFileSync(input)
  fs.writeFileSync(output, bytes)
  token.attrSet('src', 'data:image/' + type + ';base64,' + bytes.toString('base64'))
  return image(tokens, index, opts, env, renderer)
}

// Runs only on the local helper page. The article and the controls are separate.
function helper() {
  const title = document.querySelector('h1')
  const body = document.querySelector('article')
  const status = document.querySelector('[role=status]')
  let reset
  function notify(message) {
    clearTimeout(reset)
    status.textContent = message
    reset = setTimeout(() => { status.textContent = '' }, 5000)
  }
  async function copy(el, label) {
    try {
      if (el === title) await navigator.clipboard.writeText(el.textContent)
      else await navigator.clipboard.write([new ClipboardItem({
        'text/html': new Blob([el.innerHTML], { type: 'text/html' }),
        'text/plain': new Blob([el.innerText], { type: 'text/plain' })
      })])
    } catch {
      const range = document.createRange()
      range.selectNodeContents(el)
      const selection = window.getSelection()
      selection.removeAllRanges()
      selection.addRange(range)
      let copied = false
      try { copied = document.execCommand('copy') } catch {}
      if (!copied) return notify('已选中' + label + '，请按 ⌘C 或 Ctrl+C 复制。')
      selection.removeAllRanges()
    }
    notify(label + '已复制，请粘贴到知乎编辑器。')
  }
  document.querySelector('#copy-title').onclick = () => copy(title, '标题')
  document.querySelector('#copy-body').onclick = () => copy(body, '正文')
  async function asPng(img) {
    if (img.src.startsWith('data:image/png;base64,')) {
      const bytes = Uint8Array.from(atob(img.src.split(',')[1]), char => char.charCodeAt(0))
      return new Blob([bytes], { type: 'image/png' })
    }
    await img.decode()
    const canvas = document.createElement('canvas')
    canvas.width = img.naturalWidth
    canvas.height = img.naturalHeight
    canvas.getContext('2d').drawImage(img, 0, 0)
    return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(), 'image/png'))
  }
  const figures = [...body.querySelectorAll('img')]
  if (!figures.length) document.querySelector('aside').hidden = true
  figures.forEach((img, index) => {
    const number = String(index + 1).padStart(2, '0')
    const row = document.createElement('li')
    row.innerHTML = '<button class="jump"></button><button class="copy">复制</button><a>保存</a>'
    const jump = row.querySelector('.jump')
    jump.textContent = '图 ' + number
    jump.title = img.alt
    jump.onclick = () => img.scrollIntoView({ block: 'center' })
    const save = row.querySelector('a')
    save.download = 'figure-' + number + '.' + img.src.split(';')[0].slice(11).split('+')[0]
    save.href = img.src
    save.setAttribute('aria-label', '保存图 ' + number)
    const button = row.querySelector('.copy')
    button.setAttribute('aria-label', '复制图 ' + number)
    button.onclick = async () => {
      try {
        if (!navigator.clipboard?.write || !window.ClipboardItem) throw new Error()
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': asPng(img) })])
        notify('图 ' + number + ' 已复制。')
      } catch {
        notify('浏览器无法复制这张图，请点“保存”后上传。')
      }
    }
    document.querySelector('ol').append(row)
  })
}

function page(title, html) {
  const heading = escapeHtml(title)
  return `<!doctype html>
<html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer">
<title>知乎排版 · ${heading}</title>
<style>
*{box-sizing:border-box}body{margin:0;color:#21384a;background:white;font:16px/1.95 system-ui,"PingFang SC","Microsoft YaHei",sans-serif}
header{position:sticky;top:0;background:white;border-bottom:1px solid #dce6eb;z-index:1}
nav,main{margin:auto;max-width:1100px;padding:14px 24px;display:flex;align-items:center;gap:12px}
nav{flex-wrap:wrap}strong{color:#153348}nav strong{margin-right:auto;letter-spacing:.04em}
button,aside li a{font:inherit;font-size:14px;line-height:1.6;border-radius:7px;padding:7px 16px;border:1px solid #bad2d8;color:#126673;background:white;text-decoration:none;cursor:pointer}
button:hover,aside li a:hover{background:#e9f8f7}#copy-body{color:white;background:#086672;border-color:#086672}#copy-body:hover{background:#00505d}
main{align-items:start;gap:6%;padding-block:40px 80px}section{flex:1;min-width:0;max-width:750px;margin:auto}
aside{position:sticky;top:108px;width:218px;font-size:14px;color:#526977;max-height:calc(100vh - 125px);overflow:auto}
aside ol{padding:0}aside li{list-style:none}aside li{display:flex;gap:6px;align-items:center;padding:9px 0;border-top:1px solid #e0eaef}
aside li button,aside li a{padding:4px 10px}.jump{margin-right:auto;border:none;padding-left:0;font-weight:600}
[role=status]{position:fixed;bottom:12px;left:50%;transform:translateX(-50%);padding:9px 18px;background:#17364b;color:white;max-width:90%;width:max-content;border-radius:6px;font-size:14px;z-index:2}
[role=status]:empty{display:none}h1,h2,h3{line-height:1.5;color:#142f46;scroll-margin-top:90px}h1{font-size:clamp(24px,3.8vw,32px);margin:0 0 22px}h2{font-size:23px;margin:42px 0 12px}
article{overflow-wrap:anywhere}article a{color:#067581;text-underline-offset:3px}
img{display:block;margin:24px auto;max-width:100%}code{font:90%/1.7 ui-monospace,Menlo,Consolas,monospace;color:#174969;background:#edf4f7;padding:.1em .18em}
pre,blockquote{overflow:auto;background:#f4f8fa;margin:22px 0;padding:14px 18px;border-left:3px solid #92bdc3;line-height:1.6}pre code{padding:0;background:none}
hr{border:0;border-top:1px solid #dce6eb;margin:40px 0 20px}
@media(max-width:850px){main{flex-direction:column-reverse;padding:22px 18px;gap:12px}aside{width:100%;position:static;max-height:none}aside p{margin:3px 0}aside ol{display:flex;gap:4px 20px;flex-wrap:wrap}aside li{padding:5px 0}.jump{padding-right:4px}section{width:100%}nav{padding:10px 16px;gap:8px}nav button{padding:6px 10px}}
@media print{header,aside,[role=status]{display:none}main{display:block;padding:0}}
</style><body>
<header><nav><strong>知乎排版</strong><button id="copy-title">复制标题</button><button id="copy-body">复制正文</button></nav></header>
<main><section><h1>${heading}</h1><article>${html}</article></section>
<aside><strong>配图</strong><p>请分开粘贴标题和正文，核对配图与代码缩进。如有缺图，点图号定位，单独复制或保存后上传。</p><ol></ol></aside>
</main><div role="status" aria-live="polite"></div>
<script>(${helper.toString()})()</script></body></html>`
}

const selected = new Set(process.argv.slice(2))
for (const slug of selected) {
  if (!articles.some(a => a.slug === slug)) throw new Error('未找到文章 ' + slug)
}
for (const { filename, slug, title } of articles) {
  if (selected.size && !selected.has(slug)) continue
  if (!slug || slug.startsWith('.') || slug.includes('/')) throw new Error('无效的文章地址 ' + slug)
  const folder = path.join(root, 'zhihu', slug)
  const article = fs.readFileSync(path.join(root, filename), 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n')
    .replace(/^---[ \t]*\n[\s\S]*?\n---[ \t]*(?:\n|$)/, '').trimStart()
    .replace(/^#\s+[^\n]+(?:\n|$)/, '').trimStart()
  const html = md.render(article, { folder })
  fs.mkdirSync(folder, { recursive: true })
  fs.writeFileSync(path.join(folder, path.basename(filename)), article)
  fs.writeFileSync(path.join(folder, 'index.html'), page(title, html))
  // A .md import cannot upload relative image paths. Use identical images from the current Pages build.
  const assets = path.join(root, '.vitepress', 'dist', 'assets')
  const onlinePath = path.join(folder, '导入知乎.md')
  const references = fs.existsSync(assets) ? fs.readdirSync(assets).filter(f => /\.(png|jpe?g|gif|webp|svg)$/i.test(f)) : []
  let complete = true
  const online = article.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (tag, alt, src) => {
    const bytes = fs.readFileSync(path.join(folder, decodeURIComponent(src)))
    const name = references.find(f => fs.readFileSync(path.join(assets,f)).equals(bytes))
    if (!name) { complete = false; return tag }
    return '![](https://vigilanceee.github.io/assets/' + encodeURIComponent(name) + ')'
  })
  if (complete) fs.writeFileSync(onlinePath, online)
  else console.warn('请先运行 npm run release 以更新带站点图片的导入稿')
  console.log('知乎稿已生成', path.relative(root, folder) + '/index.html')
}
