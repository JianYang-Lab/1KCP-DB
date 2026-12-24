<script setup lang="ts">
import { RouterView, useRoute } from 'vue-router'
import { computed } from 'vue'
import Nav from './Common/Nav.vue'

const route = useRoute()
const isHome = computed(() => route.name === 'Home')
</script>

<template>
  <Nav />
  <div class="layout-shell min-h-screen" :class="isHome ? '' : 'pt-20'">
    <RouterView />
  </div>
</template>

<style scoped>
.layout-shell {
  background-color: var(--bg-base);
  color: var(--text-primary);
  transition: background-color 0.25s ease, color 0.25s ease;
}
</style>
