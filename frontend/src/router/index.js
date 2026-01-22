import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  {
    path: '/',
    name: 'Dashboard',
    component: () => import('@/views/Dashboard.vue')
  },
  {
    path: '/commodities',
    name: 'Commodities',
    component: () => import('@/views/Commodities.vue')
  },
  {
    path: '/rewrites',
    name: 'Rewrites',
    component: () => import('@/views/Rewrites.vue')
  },
  {
    path: '/publish',
    name: 'Publish',
    component: () => import('@/views/Publish.vue')
  },
  {
    path: '/browser',
    name: 'Browser',
    component: () => import('@/views/Browser.vue')
  },
  {
    path: '/settings',
    name: 'Settings',
    component: () => import('@/views/Settings.vue')
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router
