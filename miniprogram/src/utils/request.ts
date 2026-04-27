import Request from 'luch-request'

const http = new Request({
  baseURL: '/api',
  timeout: 10000,
  header: {
    'Content-Type': 'application/json'
  }
})

// 请求拦截器
http.interceptors.request.use((config) => {
  const userStore = uni.getStorageSync('user')
  const token = userStore ? JSON.parse(userStore).token : null

  if (token) {
    config.header.Authorization = `Bearer ${token}`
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
