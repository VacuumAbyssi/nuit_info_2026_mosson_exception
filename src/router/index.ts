import { createRouter, createWebHashHistory } from 'vue-router'
import PortalView from '@/views/PortalView.vue'

const router = createRouter({
  history: createWebHashHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'portal',
      component: PortalView,
    },
    {
      path: '/explorateur',
      redirect: '/explorateur/cockpit',
    },
    {
      path: '/explorateur/:tab(cockpit|carte|lunettes|checklist-qg)',
      name: 'explorer',
      component: () => import('@/views/ExplorerView.vue'),
    },
    {
      path: '/qg',
      name: 'qg',
      component: () => import('@/views/StarCommandView.vue'),
    },
    {
      path: '/system',
      name: 'system',
      component: () => import('@/views/DesignSystemView.vue'),
    },
    {
      path: '/debug-p2p',
      name: 'debug-p2p',
      component: () => import('@/views/P2pDebugView.vue'),
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/',
    },
  ],
})

export default router
