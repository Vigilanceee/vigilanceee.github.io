import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs'
import {articles} from './articles.mjs'
const [slug, title, category, description = ''] = process.argv.slice(2)
if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug||'') || !title || !category || ['index','categories','404'].includes(slug) || articles.some(a=>a.slug===slug)) {
  console.error('用法 npm run new -- 英文短地址 "文章标题" "分类" "文章摘要"。短地址须唯一。')
  process.exit(1)
}
const filename=slug+'.md'
if (existsSync(filename)) throw Error('已有同名文件 '+filename)
const date = new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Hong_Kong'}).format(new Date())
const posts=JSON.parse(readFileSync('posts.json','utf8'))
posts.unshift({ filename,slug,date,category,description })
mkdirSync('images/'+slug,{recursive:true})
writeFileSync(filename, '# '+title+'\n\n## 1. \n\n', {flag:'wx'})
writeFileSync('posts.json',JSON.stringify(posts,null,2)+'\n')
console.log('请编辑 '+filename+'，插图放在 images/'+slug+'/ 下。向 main 推送前请更新 posts.json 中的摘要和日期。')
