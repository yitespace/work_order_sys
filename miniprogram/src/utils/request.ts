import Request from 'luch-request'
import { useUserStore } from '@/stores/user'

// 线上环境 API 地址
const http = new Request({
  baseURL: 'https://workorderapi.zhuangrongjian.space/api',
  timeout: 10000,
  header: {
    'Content-Type': 'application/json'
  }
})

// 请求拦截器
http.interceptors.request.use((config) => {
  const userStore = useUserStore()
  // 检查登录过期
  if (userStore.token && userStore.checkExpireAndLogout()) {
    // luch-request 需要返回 Promise.reject 来终止请求
    return Promise.reject(new Error('登录已过期，请重新登录'))
  }
  if (userStore.token) {
    config.header.Authorization = `Bearer ${userStore.token}`
  }
  return config
})

// 响应拦截器
http.interceptors.response.use((response) => {
  const res = response.data as any

  if (res.code !== 200) {
    // 401 token 过期
    if (res.code === 401) {
      uni.removeStorageSync('user')
      uni.reLaunch({ url: '/pages/login/index' })
    }
    return Promise.reject(new Error(res.message || '请求失败'))
  }

  return res.data || res
})

export default http
