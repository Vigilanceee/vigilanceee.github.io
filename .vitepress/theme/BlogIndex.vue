<script setup>
import { useData } from 'vitepress'
import { computed } from 'vue'

defineProps({ categories: Boolean })

const covers = import.meta.glob('../../images/**/*.{png,jpg,jpeg,webp,svg,avif}', {
  eager: true,
  import: 'default',
  query: '?url'
})
const { theme } = useData()
const list = computed(() => theme.value.articles)
const cards = computed(() => list.value.map(post => ({
  ...post,
  coverUrl: covers['../../' + post.cover]
})))
const grouped = computed(() => [...new Set(list.value.map(post => post.category))].map(category => ({
  category,
  items: list.value.filter(post => post.category === category)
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
    <template v-else>
      <h1 class="catalog-title">所有文章</h1>
      <div v-if="cards.length" class="post-grid">
        <article v-for="post in cards" :key="post.slug" class="post-card">
          <div class="byline">
            <a :href="'/categories.html#' + encodeURIComponent(post.category)">{{ post.category }}</a>
            <time :datetime="post.date">{{ post.date }}</time>
          </div>
          <h2><a :href="post.url">{{ post.title }}</a></h2>
          <p v-if="post.description">{{ post.description }}</p>
          <div v-if="post.coverUrl" class="post-cover">
            <img :src="post.coverUrl" alt="" loading="lazy">
          </div>
        </article>
      </div>
      <p v-else class="empty-journal">还没有发布文章。</p>
    </template>
  </main>
</template>
