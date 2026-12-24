<script setup lang="ts">
import { Avatar, Button, ConfigProvider, Menu, Popover, Tooltip, theme as antTheme } from 'ant-design-vue'
import { storeToRefs } from 'pinia'
import { computed, defineAsyncComponent } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useWindowScroll } from '@vueuse/core'
import { useAuthStore, useThemeStore, useUserStore, useViewNavStore } from '@/stores'

const Login = defineAsyncComponent(() => import('./Login.vue'))
const User = defineAsyncComponent(() => import('./User.vue'))

interface MenuItem {
  key: string
  label: string
  path: string
  recommended?: boolean
  children?: MenuItem[]
}

const menu: MenuItem[] = [
  {
    key: 'Home',
    path: '/home',
    label: 'Home',
  },
  {
    key: 'Variants',
    path: '/variants',
    label: 'Variants',
  },
  {
    key: 'Task',
    path: '/task',
    label: 'Imputation',
  },
  {
    key: 'eQTL',
    path: '/eqtls',
    label: 'eQTL',
  },
  {
    key: 'Download',
    path: '/download',
    label: 'Download',
  },
  {
    key: 'About',
    path: '/about',
    label: 'About',
  },
]

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const { token } = storeToRefs(authStore)
const userStore = useUserStore()
const { user, firstLetter, lastEmail } = storeToRefs(userStore)
const hasAccount = computed(() => !!lastEmail.value)
const viewNavStore = useViewNavStore()
const { showLogin } = storeToRefs(viewNavStore)
const themeStore = useThemeStore()
const { isDark } = storeToRefs(themeStore)

function openWindow(url: string) {
  window.open(url)
}

const isHome = computed(() => route.name === 'Home')
const { y } = useWindowScroll()
const onTop = computed(() => y.value < 10)
const isHeroTop = computed(() => isHome.value && onTop.value)

const routeNavKeyMap: Record<string, string> = {
  Eqtls: 'eQTL',
  EqtlPlot: 'eQTL',
  DataView: 'Variants',
}

const selectedKeys = computed(() => {
  const matchedName = route.matched[1]?.name as string | undefined
  if (!matchedName)
    return []
  return [routeNavKeyMap[matchedName] ?? matchedName]
})

const menuTheme = computed(() => ({
  algorithm: isDark.value ? antTheme.darkAlgorithm : antTheme.defaultAlgorithm,
  components: {
    Menu: isDark.value
      ? {
          colorItemText: 'rgba(226, 238, 255, 0.72)',
          colorItemTextHover: '#FFFFFF',
          colorItemTextSelected: '#5EEAD4',
          colorItemTextSelectedHorizontal: '#5EEAD4',
          colorActiveBarHeight: 2,
          colorActiveBarWidth: 28,
          colorSplit: 'transparent',
          colorItemBg: 'transparent',
          fontSize: 14,
          fontFamily: 'Lexend, Inter, Arial, sans-serif',
        }
      : {
          colorItemText: 'rgba(15, 23, 42, 0.68)',
          colorItemTextHover: '#0F172A',
          colorItemTextSelected: '#0F766E',
          colorItemTextSelectedHorizontal: '#0F766E',
          colorActiveBarHeight: 2,
          colorActiveBarWidth: 28,
          colorSplit: 'transparent',
          colorItemBg: 'transparent',
          fontSize: 14,
          fontFamily: 'Lexend, Inter, Arial, sans-serif',
        },
  },
}))
</script>

<template>
  <header
    class="nav fixed top-0 w-full flex justify-between items-center h-20 px-8 z-50 transition-all duration-300"
    :class="[
      isHeroTop ? 'nav-transparent' : 'nav-frosted',
      { 'download-nav': route.name === 'Download' },
    ]"
  >
    <div class="flex gap-6 items-center">
      <RouterLink to="/home" class="flex items-center group">
        <img
          src="/images/logo.svg"
          class="nav-logo w-[30px] h-[30px] mr-2.5 opacity-95 group-hover:opacity-100 transition-all"
          :class="{ 'brightness-0 invert': isDark }"
        >
        <h1 class="nav-brand font-Poppins font-bold tracking-tight text-[26px] leading-none m-0">
          1KCP
        </h1>
      </RouterLink>

      <ConfigProvider :theme="menuTheme">
        <Menu
          mode="horizontal"
          disabled-overflow
          :items="menu"
          class="nav-menu"
          :selected-keys="selectedKeys"
          @click="async ({ item }) => {
            const { path } = item as MenuItem
            if (route.path !== path) {
              if (path.startsWith('http'))
                openWindow(path)
              else
                await router.push(path)
            }
          }"
        />
      </ConfigProvider>
    </div>

    <div class="user flex gap-3 items-center">
      <Tooltip :title="isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'" placement="bottom">
        <button
          type="button"
          class="theme-toggle-btn"
          :aria-label="isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'"
          :aria-pressed="!isDark"
          @click="themeStore.toggleTheme()"
        >
          <svg
            v-if="isDark"
            class="theme-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2" />
            <path d="M12 20v2" />
            <path d="m4.93 4.93 1.41 1.41" />
            <path d="m17.66 17.66 1.41 1.41" />
            <path d="M2 12h2" />
            <path d="M20 12h2" />
            <path d="m6.34 17.66-1.41 1.41" />
            <path d="m19.07 4.93-1.41 1.41" />
          </svg>
          <svg
            v-else
            class="theme-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
          </svg>
        </button>
      </Tooltip>

      <template v-if="token">
        <div v-if="user">
          <Popover
            trigger="click"
            overlay-class-name="no-arrow"
            placement="bottomRight"
            :get-popup-container="(node) => node.parentElement as HTMLElement"
          >
            <template #content>
              <div class="w-[228px]">
                <User />
              </div>
            </template>
            <Avatar class="cursor-pointer nav-avatar">
              {{ firstLetter }}
            </Avatar>
          </Popover>
        </div>
      </template>
      <template v-else>
        <div :class="hasAccount ? 'order-last' : ''">
          <RouterLink to="/login/home">
            <Button
              :type="hasAccount ? 'primary' : 'text'"
              :class="hasAccount ? 'nav-btn-primary' : 'nav-btn-ghost'"
            >
              Login
            </Button>
          </RouterLink>
        </div>
        <div>
          <RouterLink to="/signup">
            <Button
              :type="hasAccount ? 'text' : 'primary'"
              :class="hasAccount ? 'nav-btn-ghost' : 'nav-btn-primary'"
            >
              Sign Up
            </Button>
          </RouterLink>
        </div>
      </template>
    </div>
  </header>

  <div>
    <Login v-if="showLogin" />
  </div>
</template>

<style scoped>
.nav-transparent {
  background: var(--nav-transparent-bg);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  border-bottom: 1px solid var(--nav-transparent-border);
}

.nav-frosted {
  background: var(--nav-frosted-bg);
  backdrop-filter: blur(16px) saturate(140%);
  -webkit-backdrop-filter: blur(16px) saturate(140%);
  border-bottom: 1px solid var(--nav-frosted-border);
}

.nav-brand {
  color: var(--text-heading);
  transition: color 0.25s ease;
}

.nav-menu {
  line-height: 76px;
  white-space: nowrap;
  background: transparent;
  border-bottom: none;
}

.theme-toggle-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 999px;
  background: var(--bg-subtle);
  border: 1px solid var(--border-color);
  color: var(--text-primary);
  cursor: pointer;
  transition: all 0.22s ease;
}

.theme-toggle-btn:hover {
  background: var(--accent-soft);
  border-color: var(--accent-border);
  color: var(--accent);
}

.theme-icon {
  width: 17px;
  height: 17px;
}

.nav-avatar {
  background: linear-gradient(135deg, #0f766e, #1e3a5f);
  color: #ffffff;
  font-weight: 600;
  border: 1px solid var(--accent-border);
}

.nav-btn-ghost {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  line-height: 1;
  color: var(--text-primary) !important;
  font-weight: 500;
  font-size: 14px;
  height: 36px;
  padding: 0 16px !important;
  border-radius: 999px;
  transition: all 0.25s ease !important;
}

.nav-btn-ghost:hover {
  color: var(--text-heading) !important;
  background: var(--bg-subtle-hover) !important;
}

.nav-btn-primary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  line-height: 1;
  background: var(--nav-primary-bg) !important;
  color: var(--nav-primary-text) !important;
  border: none !important;
  font-weight: 600;
  font-size: 14px;
  height: 36px;
  padding: 0 18px !important;
  border-radius: 999px;
  transition: all 0.25s ease !important;
}

.nav-btn-primary:hover,
.nav-btn-primary:focus {
  background: var(--nav-primary-hover-bg) !important;
  color: var(--nav-primary-hover-text) !important;
}

@media (max-width: 1023px) {
  .nav {
    min-width: 0;
    height: 72px;
    padding-inline: clamp(12px, 3vw, 24px);
    gap: 12px;
  }

  .nav-menu {
    min-width: 0 !important;
    line-height: 68px !important;
  }
}
</style>
