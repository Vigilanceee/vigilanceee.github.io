<script setup>
import {useData} from 'vitepress'
import {computed} from 'vue'
import warp from '../../images/programming-model/warp.png'
import simt from '../../images/simt-core/01-one-loop.png'
defineProps({categories:Boolean})
const covers = { 'programming-model': warp, 'simt-core': simt }
const {theme} = useData()
const list = computed(()=>theme.value.articles)
const first = computed(()=>list.value[0])
const grouped = computed(()=> [...new Set(list.value.map(p=>p.category))].map(category=>({
  category,items:list.value.filter(p=>p.category===category)
})))
</script>

<template>
  <main class="journal">
    <template v-if="categories">
      <h1 class="catalog-title">文章分类</h1>
      <section v-for="group in grouped" :key="group.category" class="archive">
        <h2 :id="group.category">{{ group.category }} <span>{{ group.items.length }} 篇</span></h2>
        <a v-for="post in group.items" :key="post.slug" :href="post.url" class="entry">
          <span>{{ post.title }}</span><time :datetime="post.date">{{ post.date }}</time>
        </a>
      </section>
    </template>
    <template v-else-if="first">
      <div class="feature" :class="{'has-cover':covers[first.slug]}">
        <div class="lead-text">
          <div class="byline">
            <a :href="'/categories.html#'+encodeURIComponent(first.category)">{{ first.category }}</a>
            <time :datetime="first.date">{{first.date}}</time>
          </div>
          <h1><a :href="first.url">{{first.title}}</a></h1>
          <p v-if="first.description">{{first.description}}</p>
          <a :href="first.url" class="continue">阅读全文 <span aria-hidden="true">↗</span></a>
        </div>
        <a v-if="covers[first.slug]" :href="first.url" tabindex="-1" aria-hidden="true" class="cover"><img :src="covers[first.slug]" alt=""/></a>
      </div>
      <section v-if="first.sections.length" class="contents">
        <h2>本篇目录</h2>
        <ol>
          <li v-for="(s,index) of first.sections" :key="s.anchor">
            <a :href="first.url+'#'+s.anchor">
              <span class="ordinal">{{ String(s.number ?? index + 1).padStart(2, '0') }}</span>
              <span>{{ s.label }}</span>
            </a>
          </li>
        </ol>
      </section>
      <section v-if="list.length>1" class="archive">
        <h2>往期文章</h2>
        <a v-for="post in list.slice(1)" :key="post.slug" :href="post.url" class="entry">
          <span>{{ post.title }}</span><time :datetime="post.date">{{ post.date }}</time>
        </a>
      </section>
    </template>
  </main>
</template>
