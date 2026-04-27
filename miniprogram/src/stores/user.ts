import { defineStore } from 'pinia'
import { ref } from 'vue'
import request from '@/utils/request'

// 登录过期时间：8 小时（毫秒）
const TOKEN_EXPIRE = 8 * 60 * 60 * 1000

export interface UserInfo {
  id: number
  name: string
  phone: string
  wechat_openid?: string
  avatar?: string
  skill_tags?: string
  role_id?: number
  role_name?: string
  status: number
  // 用户类型：admin-管理员 engineer-工程师
  user_type?: 'admin' | 'engineer'
}

export const useUserStore = defineStore('user', () => {
  const token = ref<string>('')
  const userInfo = ref<UserInfo | null>(null)
  const loginTime = ref<number>(0)

  // 检查是否已过期
  function isExpired(): boolean {
    // 如果没有 loginTime 说明是旧数据，一定过期
    if (!loginTime.value || loginTime.value <= 0) return true
    const now = Date.now()
    return now - loginTime.value > TOKEN_EXPIRE
  }

  // 检查过期并退出
  function checkExpireAndLogout(): boolean {
    if (isExpired()) {
      logout()
      return true
    }
    return false
  }

  // 统一小程序登录（自动识别管理员/工程师）
  const miniLogin = async (username: string, password: string) => {
    const res = await request.post('/auth/mini-login', {
      username,
      password
    }) as any

    token.value = res.token
    userInfo.value = {
      id: res.id,
      name: res.name,
      phone: res.phone,
      wechat_openid: res.wechat_openid,
      avatar: res.avatar,
      skill_tags: res.skill_tags,
      role_id: res.role_id,
      role_name: res.role_name,
      status: res.status,
      user_type: res.user_type
    }
    loginTime.value = Date.now()
    uni.setStorageSync('user', JSON.stringify({
      token: token.value,
      userInfo: userInfo.value,
      loginTime: loginTime.value
    }))
  }

  // 用户名密码登录（保留兼容）
  const loginWithUsernamePassword = async (username: string, password: string) => {
    const res = await request.post('/auth/engineer-login', {
      username,
      password
    }) as any

    token.value = res.data?.token || res.token
    userInfo.value = {
      id: res.data?.id || res.id,
      name: res.data?.name || res.name,
      phone: res.data?.phone || res.phone,
      wechat_openid: res.data?.wechat_openid || res.wechat_openid,
      avatar: res.data?.avatar || res.avatar,
      skill_tags: res.data?.skill_tags || res.skill_tags,
      role_id: res.data?.role_id || res.role_id,
      role_name: res.data?.role_name || res.role_name,
      status: res.data?.status || res.status,
      user_type: 'engineer'
    }
    loginTime.value = Date.now()
    uni.setStorageSync('user', JSON.stringify({
      token: token.value,
      userInfo: userInfo.value,
      loginTime: loginTime.value
    }))
  }

  // 微信授权登录（保留兼容）
  const loginWithWechat = async (res: any) => {
    token.value = res.data?.token || res.token
    userInfo.value = {
      id: res.data?.id || res.id,
      name: res.data?.name || res.name,
      phone: res.data?.phone || res.phone,
      wechat_openid: res.data?.wechat_openid || res.wechat_openid,
      avatar: res.data?.avatar || res.avatar,
      skill_tags: res.data?.skill_tags || res.skill_tags,
      role_id: res.data?.role_id || res.role_id,
      role_name: res.data?.role_name || res.role_name,
      status: res.data?.status || res.status,
      user_type: res.data?.user_type || res.user_type || 'engineer'
    }
    loginTime.value = Date.now()
    uni.setStorageSync('user', JSON.stringify({
      token: token.value,
      userInfo: userInfo.value,
      loginTime: loginTime.value
    }))
  }

  // 获取用户信息
  const getUserInfo = async () => {
    const cached = uni.getStorageSync('user')
    if (cached) {
      const { token: storedToken, userInfo: storedInfo, loginTime: storedTime } = JSON.parse(cached)
      token.value = storedToken
      userInfo.value = storedInfo
      loginTime.value = storedTime || 0
      // 检查是否过期
      if (checkExpireAndLogout()) {
        return null
      }
      return storedInfo
    }
    return null
  }

  // 微信授权登录（保留兼容）
  const loginWithWechat = async (res: any) => {
    token.value = res.data?.token || res.token
    userInfo.value = {
      id: res.data?.id || res.id,
      name: res.data?.name || res.name,
      phone: res.data?.phone || res.phone,
      wechat_openid: res.data?.wechat_openid || res.wechat_openid,
      avatar: res.data?.avatar || res.avatar,
      skill_tags: res.data?.skill_tags || res.skill_tags,
      role_id: res.data?.role_id || res.role_id,
      role_name: res.data?.role_name || res.role_name,
      status: res.data?.status || res.status,
      user_type: res.data?.user_type || res.user_type || 'engineer'
    }
    loginTime.value = Date.now()
    uni.setStorageSync('user', JSON.stringify({
      token: token.value,
      userInfo: userInfo.value,
      loginTime: loginTime.value
    }))
  }

  // 更新用户信息
  const updateUserInfo = (info: Partial<UserInfo>) => {
    if (userInfo.value) {
      userInfo.value = { ...userInfo.value, ...info }
      uni.setStorageSync('user', JSON.stringify({
        token: token.value,
        userInfo: userInfo.value,
        loginTime: loginTime.value
      }))
    }
  }

  // 退出登录
  const logout = () => {
    token.value = ''
    userInfo.value = null
    loginTime.value = 0
    uni.removeStorageSync('user')
    uni.reLaunch({ url: '/pages/login/index' })
  }

  return {
    token,
    userInfo,
    loginTime,
    isExpired,
    checkExpireAndLogout,
    miniLogin,
    loginWithUsernamePassword,
    loginWithWechat,
    getUserInfo,
    updateUserInfo,
    logout
  }
})
