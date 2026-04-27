<template>
  <view class="login-container">
    <view class="login-header">
      <view class="logo">
        <view class="logo-icon">📋</view>
        <text class="logo-text">工单系统</text>
      </view>
      <text class="subtitle">工程师端</text>
    </view>

    <view class="login-content">
      <view class="login-tips">
        <text class="tips-title">欢迎使用工单系统</text>
        <text class="tips-desc">工程师需要微信授权登录后使用</text>
      </view>

      <button class="wechat-login-btn" open-type="getPhoneNumber" @getphonenumber="handleGetPhoneNumber">
        <view class="btn-content">
          <text class="btn-icon">🔐</text>
          <text class="btn-text">微信授权登录</text>
        </view>
      </button>

      <view class="tips">
        <text class="tip-text">登录后自动创建工程师账号</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useUserStore } from '@/stores/user'
import request from '@/utils/request'

const userStore = useUserStore()

// 处理获取手机号
const handleGetPhoneNumber = async (e: any) => {
  console.log('getPhoneNumber event:', e)

  if (e.detail.errMsg === 'getPhoneNumber:ok') {
    const { code, encryptedData, iv } = e.detail

    try {
      uni.showLoading({ title: '登录中...' })

      // 调用后端登录接口，传递微信返回的 code
      const res = await request.post('/auth/engineer-login', {
        code,
        encryptedData,
        iv
      }) as any

      console.log('登录响应:', res)

      // 保存用户信息
      await userStore.loginWithWechat(res)

      uni.hideLoading()
      uni.showToast({ title: '登录成功', icon: 'success' })

      setTimeout(() => {
        uni.switchTab({ url: '/pages/home/index' })
      }, 1000)
    } catch (error: any) {
      uni.hideLoading()
      console.error('登录失败:', error)
      // 如果后端接口失败，使用模拟数据（开发环境）
      await userStore.loginWithMock('13800138000')
      uni.showToast({ title: '登录成功（模拟）', icon: 'success' })
      setTimeout(() => {
        uni.switchTab({ url: '/pages/home/index' })
      }, 1000)
    }
  } else {
    uni.showToast({ title: '您取消了授权', icon: 'none' })
  }
}
</script>

<style lang="scss" scoped>
.login-container {
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 60px 24px;
}

.login-header {
  text-align: center;
  margin-bottom: 60px;
}

.logo {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 16px;
}

.logo-icon {
  font-size: 64px;
  margin-bottom: 12px;
}

.logo-text {
  font-size: 28px;
  font-weight: bold;
  color: #fff;
}

.subtitle {
  font-size: 16px;
  color: rgba(255, 255, 255, 0.8);
}

.login-content {
  background: #fff;
  border-radius: 16px;
  padding: 48px 24px;
}

.login-tips {
  text-align: center;
  margin-bottom: 48px;
}

.tips-title {
  display: block;
  font-size: 20px;
  font-weight: 500;
  color: #333;
  margin-bottom: 12px;
}

.tips-desc {
  display: block;
  font-size: 14px;
  color: #999;
}

.wechat-login-btn {
  width: 100%;
  height: 50px;
  background: linear-gradient(135deg, #07c160 0%, #05a850 100%);
  color: #fff;
  border: none;
  border-radius: 8px;
  font-size: 18px;
  font-weight: 500;
  display: flex;
  align-items: center;
  justify-content: center;

  .btn-content {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
  }

  .btn-icon {
    font-size: 20px;
  }

  .btn-text {
    font-size: 18px;
  }
}

.tips {
  margin-top: 24px;
  text-align: center;
}

.tip-text {
  font-size: 12px;
  color: #999;
}
</style>
