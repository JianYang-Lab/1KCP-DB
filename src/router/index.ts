import type { App } from 'vue'
import type { RouteRecordRaw } from 'vue-router'
import { createRouter, createWebHistory } from 'vue-router'
import { useUserStore } from '@/stores'
import { useTaskAccessStore } from '@/stores/task-access'

// 路由配置数组
const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'Root',
    component: () => import('@/views/Layout.vue'),
    children: [
      {
        path: '/',
        name: 'Home',
        component: () => import('@/views/Home/Home.vue'),
      },
      {
        path: '/',
        redirect: '/home',
      },
      {
        path: '/home',
        name: 'Home',
        component: () => import('@/views/Home/Home.vue'),
      },
      {
        path: '/signup',
        name: 'Signup',
        component: () => import('@/views/User/SignUp.vue'),
        meta: { title: 'Sign Up' },
      },
      {
        path: '/login/:to',
        name: 'Login',
        component: () => import('@/views/Common/LoginPage.vue'),
        meta: { title: 'Login' },
      },
      {
        path: '/reset',
        name: 'SendResetEmail',
        component: () => import('@/views/User/SendResetEmail.vue'),
        meta: { title: 'Reset Password' },
      },
      {
        path: '/reset/:token',
        name: 'ResetPassword',
        component: () => import('@/views/User/ResetPassword.vue'),
        props: true,
        meta: { title: 'Reset Password' },
      },
      {
        path: '/change',
        name: 'ChangePassword',
        component: () => import('@/views/User/Change.vue'),
        meta: {
          title: 'Change Password',
          auth: true,
        },
      },
      {
        path: '/activate/:token',
        name: 'Activate',
        component: () => import('@/views/User/Activate.vue'),
        props: true,
        meta: {
          title: 'Activate User',
        },
      },
      {
        path: '/task',
        name: 'Task',
        component: () => import('@/views/Job/Layout.vue'),
        children: [
          {
            path: '',
            name: 'JobList',
            component: () => import('@/views/Job/List.vue'),
            meta: { title: 'Task List', auth: true },
          },
          {
            path: 'create',
            name: 'JobCreate',
            component: () => import('@/views/Job/Create/index.vue'),
            meta: { title: 'Create Task', auth: true },
          },
          {
            path: '/task/:id(\\d+)',
            name: 'JobDetail',
            props: true,
            component: () => import('@/views/Job/Detail/index.vue'),
            meta: {
              title: 'Task Log',
              auth: true,
            },
          },
        ],
      },
      {
        path: '/variants',
        name: 'Variants',
        component: () => import('@/views/Database/searchResult.vue'),
        meta: { title: 'Variants' },
      },
      {
        path: '/eqtls',
        name: 'Eqtls',
        component: () => import('@/views/Database/searchEqtl.vue'),
        meta: {
          title: 'Eqtls',
        },
      },
      {
        path: '/download',
        name: 'Download',
        component: () => import('@/views/Download/index.vue'),
        meta: { title: 'Download' },
      },
      {
        path: '/dataView/:variant_id',
        name: 'DataView',
        props: true,
        component: () => import('@/views/Database/dataView.vue'),
        meta: { title: 'Data View' },
      },
      {
        path: '/about',
        name: 'About',
        props: true,
        component: () => import('@/views/Document/About/about.vue'),
        meta: { title: 'About' },
      },
      {
        path: '/EqtlPlot/:gene_id',
        name: 'EqtlPlot',
        props: true,
        components: {
          default: () => import('@/views/Database/EqtlPlot.vue'),
        },
        meta: {
          title: 'EqtlPlot',
        },
      },
    ],
  },
]

export const router = createRouter({
  history: createWebHistory('/1kcp/'),
  routes,
  scrollBehavior(to, from) {
    if (to.name === 'Download' && from.name === 'Download')
      return false
    return { left: 0, top: 0 }
  },
})

router.beforeEach(async (to, from, next) => {
  if (to.meta.title) {
    document.title = `${to.meta.title} - 1kcp`
  }
  else {
    document.title = '1kcp'
  }

  const userStore = useUserStore()

  if (!userStore.user && userStore.token) {
    try {
      await userStore.getProfile()
    }
    catch (e) {
      console.error('Failed to fetch user profile:', e)
    }
  }

  if (to.meta.auth && !userStore.user) {
    return next({ name: 'Login', params: { to: to.path.slice(1) } })
  }

  if (to.matched.some(record => record.name === 'Task')) {
    const permitted = await useTaskAccessStore().refresh()
    if (to.name === 'JobCreate' && !permitted)
      return next({ name: 'JobList' })
  }

  next()
})

export async function setupRouter(app: App) {
  app.use(router)
  await router.isReady()
}
