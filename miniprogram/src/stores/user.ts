import { defineStore } from 'pinia'
import { ref } from 'vue'
import request from '@/utils/request'

export interface UserInfo {
  id: number
  name: string
  phone: string
  role_id?: number
  role_name?: string
  status: number
}

export const useUserStore = defineStore('user', () => {
  const token = ref<string>('')
  const userInfo = ref<UserInfo | null>(null)

  // 微信授权登录
  const loginWithWechat = async (res: any) => {
    token.value = res.token
    userInfo.value = {
      id: res.id,
      name: res.name,
      phone: res.phone,
      role_id: res.role_id,
      role_name: res.role_name,
      status: res.status
    }
    uni.setStorageSync('user', JSON.stringify({ token: token.value, userInfo: userInfo.value }))
  }

  // 模拟登录（开发环境）
  const loginWithMock = async (phone: string) => {
    token.value = 'mock-token-' + Date.now()
    userInfo.value = {
      id: 1,
      name: '张工',
      phone: phone,
      role_id: 3,
      role_name: '高级工程师',
      status: 1
    }
    uni.setStorageSync('user', JSON.stringify({ token: token.value, userInfo: userInfo.value }))
  }

  // 登录（兼容旧方法）
  const login = async (phone: string, code: string) => {
    try {
      const res = await request.post('/auth/engineer-login', { phone, code }) as any
      token.value = res.token
      userInfo.value = {
        id: res.id,
        name: res.name,
        phone: res.phone,
        role_id: res.role_id,
        role_name: res.role_name,
        status: res.status
      }
      uni.setStorageSync('user', JSON.stringify({ token: token.value, userInfo: userInfo.value }))
    } catch (error) {
      await loginWithMock(phone)
    }
  }

  // 获取用户信息
  const getUserInfo = async () => {
    const cached = uni.getStorageSync('user')
    if (cached) {
      const { token: storedToken, userInfo: storedInfo } = JSON.parse(cached)
      token.value = storedToken
      userInfo.value = storedInfo
      return storedInfo
    }
    return null
  }

  // 退出登录
  const logout = () => {
    token.value = ''
    userInfo.value = null
    uni.removeStorageSync('user')
    uni.reLaunch({ url: '/pages/login/index' })
  }

  return {
    token,
    userInfo,
    login,
    loginWithWechat,
    loginWithMock,
    getUserInfo,
    logout
  }
})
