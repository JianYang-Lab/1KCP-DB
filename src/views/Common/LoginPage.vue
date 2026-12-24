<script setup lang="ts">
import PangenomeField from '../Home/PangenomeField.vue'
import Login from './Login.vue'
</script>

<template>
  <div class="auth-stage">
    <PangenomeField :progress="0.15" />
    <div class="auth-vignette" aria-hidden="true" />
    <Login />
  </div>
</template>

<style scoped>
.auth-stage {
  position: relative;
  width: 100%;
  min-height: calc(100vh - 80px);
  background: var(--bg-base);
}

.auth-vignette {
  position: fixed;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  background: var(--auth-vignette);
}
</style>
