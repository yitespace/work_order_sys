import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'
import { useUserStore } from '@/stores/user'

const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/Login.vue')
  },
  {
    path: '/',
    name: 'Layout',
    component: () => import('@/layouts/MainLayout.vue'),
    redirect: '/dashboard',
    children: [
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: () => import('@/views/Dashboard.vue'),
        meta: { title: '工作台' }
      },
      {
        path: 'orders',
        name: 'Orders',
        component: () => import('@/views/orders/OrderList.vue'),
        meta: { title: '工单管理' }
      },
      {
        path: 'engineers',
        name: 'Engineers',
        redirect: '/engineers/list',
        meta: { title: '工程师管理' },
        children: [
          {
            path: 'list',
            name: 'EngineerList',
            component: () => import('@/views/engineers/EngineerList.vue'),
            meta: { title: '工程师列表' }
          },
          {
            path: 'role',
            name: 'EngineerRole',
            component: () => import('@/views/engineers/EngineerRole.vue'),
            meta: { title: '角色配置' }
          }
        ]
      },
      {
        path: 'schedule',
        name: 'Schedule',
        component: () => import('@/views/schedule/ScheduleCalendar.vue'),
        meta: { title: '排班管理' }
      },
      {
        path: 'system',
        name: 'System',
        redirect: '/system/account',
        meta: { title: '系统管理' },
        children: [
          {
            path: 'account',
            name: 'SystemAccount',
            component: () => import('@/views/system/AccountManage.vue'),
            meta: { title: '账号管理' }
          },
          {
            path: 'role',
            name: 'SystemRole',
            component: () => import('@/views/system/RoleManage.vue'),
            meta: { title: '角色管理' }
          }
        ]
      },
      {
        path: 'customers',
        name: 'Customers',
        component: () => import('@/views/customers/CustomerList.vue'),
        meta: { title: '客户管理' }
      },
      {
        path: 'stats',
        name: 'Stats',
        component: () => import('@/views/stats/StatsView.vue'),
        meta: { title: '统计分析' }
      }
    ]
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// 路由守卫
router.beforeEach((to, from, next) => {
  const userStore = useUserStore()
  const token = userStore.token

  // 检查登录过期
  if (token && userStore.checkExpireAndLogout()) {
    return
  }

  if (to.path !== '/login' && !token) {
    next('/login')
  } else if (to.path === '/login' && token) {
    next('/')
  } else {
    next()
  }
})

export default router
