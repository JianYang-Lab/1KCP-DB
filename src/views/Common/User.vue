<script setup lang="ts">
import type { ItemType } from 'ant-design-vue'
import { Avatar, Menu } from 'ant-design-vue'
import { h, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useUserStore } from '@/stores'
import { IconKey, IconLogout } from '@/assets/icons'

const userStore = useUserStore()
const router = useRouter()

const { user, name, firstLetter } = storeToRefs(userStore)

const items: ItemType[] = reactive([
  {
    key: 'changePassword',
    label: 'Change Password',
    icon: h(IconKey, { class: 'w-4 h-4' }),
    onClick: () => router.push('/change'),
  },
  {
    key: 'logout',
    label: 'Logout',
    icon: h(IconLogout, { class: 'w-4 h-4' }),
    onClick: handleLogout,
  },
])

async function handleLogout() {
  userStore.signOut()
  await router.push('/home')
  location.reload()
}
</script>

<template>
  <div class="flex flex-col items-center pb-4">
    <Avatar size="large" class="bg-gradient-to-br from-[#0f766e] to-[#1e3a5f] text-white font-semibold">
      {{ firstLetter }}
    </Avatar>
    <span class="user-name mt-2 font-lexend font-bold">{{ name }}</span>
    <span class="user-email mt-1 text-xs">{{ user?.email }}</span>
  </div>
  <div class="user-menu-divider pt-2">
    <Menu
      class="!border-none !bg-transparent"
      mode="vertical"
      :items="items"
    />
  </div>
</template>

<style scoped>
.user-name {
  color: var(--text-heading);
}

.user-email {
  color: var(--text-muted);
}

.user-menu-divider {
  border-top: 1px solid var(--border-subtle);
}
</style>
