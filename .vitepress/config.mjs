import {defineConfig} from 'vitepress'
import {readdirSync} from 'node:fs'
import {articles, anchor} from '../scripts/articles.mjs'

const included = new Set(['index.md','categories.md', ...articles.map(p => p.filename)])
const host='https://vigilanceee.github.io'
export default defineConfig({
  lang:'zh-CN', title:'Vigilanceee', description:'Vigilanceee 的技术笔记',
  base:'/', cleanUrls:false,
  // Only explicitly registered root articles go to the blog and local search.
  srcExclude:['*/**',...readdirSync('.').filter(f=>f.endsWith('.md') && !included.has(f))],
  rewrites:Object.fromEntries(articles.map(p=>[p.filename,p.slug+'.md'])),
  head:[['link',{rel:'icon',href:'/mark.svg',type:'image/svg+xml'}]],
  sitemap:{hostname:host},
  markdown:{anchor:{slugify:anchor}, languageAlias:{ptx:'asm'}},
  transformPageData(page) {
    const post = articles.find(p=>p.filename===page.relativePath || p.slug+'.md'===page.relativePath)
    if (!post) return
    page.description = post.description || post.title
    page.frontmatter.head = [
      ['link',{rel:'canonical',href:host+post.url}],
      ['meta',{property:'og:title',content:post.title}],
      ['meta',{property:'og:description',content:page.description}],
      ['meta',{property:'og:type',content:'article'}]
    ]
    page.frontmatter.post=post.slug
  },
  themeConfig:{
    articles, logo:'/mark.svg',siteTitle:'Vigilanceee',
    nav:[{text:'文章',link:'/',activeMatch:'^/(index(\\.html)?)?$'},{text:'分类',link:'/categories.html'}],
    socialLinks:[{icon:'github',link:'https://github.com/Vigilanceee',ariaLabel:'GitHub 主页'}],
    sidebar:false, outline:{level:[2,3],label:'文章目录'}, returnToTopLabel:'返回顶部',
    lightModeSwitchTitle:'切换到浅色',darkModeSwitchTitle:'切换到深色',darkModeSwitchLabel:'外观',
    sidebarMenuLabel:'目录',skipToContentLabel:'跳到正文',docFooter:{prev:'上一篇',next:'下一篇'},
    search:{provider:'local',options:{translations:{button:{buttonText:'搜索',buttonAriaLabel:'搜索文章'},
      modal:{backButtonTitle:'返回',displayDetails:'显示详情',resetButtonTitle:'清空',noResultsText:'没有找到相关文章',footer:{selectText:'选择',navigateText:'切换',closeText:'关闭'}}}}},
    notFound:{title:'页面不存在',quote:'这个地址没有文章。',linkText:'返回文章列表',linkLabel:'返回首页'},
  }
})
