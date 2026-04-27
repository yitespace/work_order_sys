import { defineStore } from 'pinia'
import { ref } from 'vue'
import router from '@/router'

export interface UserInfo {
  id: number
  username: string
  realName: string
  role: string
  avatar?: string
}

// 登录过期时间：8 小时（毫秒）
const TOKEN_EXPIRE = 8 * 60 * 60 * 1000

export const useUserStore = defineStore('user', () => {
  const token = ref<string>(localStorage.getItem('token') || '')
  const userInfo = ref<UserInfo | null>(
    localStorage.getItem('userInfo')
      ? JSON.parse(localStorage.getItem('userInfo')!)
      : null
  )
  const loginTime = ref<number>(
    parseInt(localStorage.getItem('loginTime') || '0', 10) || 0
  )

  // 检查是否已过期
  function isExpired(): boolean {
    // 如果没有 loginTime 说明是旧数据，一定过期
    if (!loginTime.value || loginTime.value <= 0) return true
    const now = Date.now()
    return now - loginTime.value > TOKEN_EXPIRE
  }

  // 检查过期并退出
  function checkExpireAndLogout() {
    if (isExpired()) {
      logout()
      router.push('/login')
      return true
    }
    return false
  }

  function setToken(newToken: string) {
    token.value = newToken
    localStorage.setItem('token', newToken)
    const now = Date.now()
    loginTime.value = now
    localStorage.setItem('loginTime', now.toString())
  }

  function setUserInfo(info: UserInfo) {
    userInfo.value = info
    localStorage.setItem('userInfo', JSON.stringify(info))
  }

  function logout() {
    token.value = ''
    userInfo.value = null
    loginTime.value = 0
    localStorage.removeItem('token')
    localStorage.removeItem('userInfo')
    localStorage.removeItem('loginTime')
  }

  return {
    token,
    userInfo,
    loginTime,
    isExpired,
    checkExpireAndLogout,
    setToken,
    setUserInfo,
    logout
  }
})
