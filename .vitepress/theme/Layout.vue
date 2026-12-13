<script setup>
import DefaultTheme from 'vitepress/theme'
import { computed } from 'vue'
import { useData } from 'vitepress'
const {theme,frontmatter} = useData()
const post = computed(()=>theme.value.articles.find(p=>p.slug===frontmatter.value.post))
const adjacent = computed(()=>theme.value.articles.filter(p=>p.category===post.value?.category&&p.slug!==post.value?.slug))
</script>

<template>
  <DefaultTheme.Layout>
    <template #doc-before>
      <div v-if="post" class="byline">
        <a :href="'/categories.html#'+encodeURIComponent(post.category)">{{ post.category }}</a>
        <time :datetime="post.date">{{ post.date }}</time>
      </div>
    </template>
    <template #doc-after>
      <nav v-if="post" class="more-notes">
        <a href="/">← 所有文章</a>
        <a v-if="adjacent.length" :href="adjacent[0].url">{{ adjacent[0].title }} →</a>
      </nav>
    </template>
  </DefaultTheme.Layout>
</template>
