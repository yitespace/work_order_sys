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
      <view class="login-header-text">
        <text class="tips-title">欢迎使用工单系统</text>
        <text class="tips-desc">请使用用户名和密码登录</text>
      </view>

      <view class="login-form">
        <view class="form-item">
          <text class="form-label">用户名</text>
          <input
            class="form-input"
            v-model="formData.username"
            type="text"
            placeholder="请输入用户名"
          />
        </view>
        <view class="form-item">
          <text class="form-label">密码</text>
          <input
            class="form-input"
            v-model="formData.password"
            type="password"
            placeholder="请输入密码"
          />
        </view>
        <button class="login-btn" @click="handleLogin">
          登录
        </button>
      </view>

      <view class="tips">
        <text class="tip-text">用户名和密码由管理员在后台设置</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { reactive } from 'vue'
import { useUserStore } from '@/stores/user'

const userStore = useUserStore()

const formData = reactive({
  username: '',
  password: ''
})

// 处理登录
const handleLogin = async () => {
  if (!formData.username || !formData.password) {
    uni.showToast({ title: '请输入用户名和密码', icon: 'none' })
    return
  }

  try {
    uni.showLoading({ title: '登录中...' })

    // 调用统一登录接口（自动识别管理员/工程师）
    await userStore.miniLogin(formData.username, formData.password)

    uni.hideLoading()
    uni.showToast({ title: '登录成功', icon: 'success' })

    setTimeout(() => {
      uni.switchTab({ url: '/pages/home/index' })
    }, 500)
  } catch (error: any) {
    uni.hideLoading()
    console.error('登录失败:', error)
    uni.showToast({
      title: error.message || '登录失败，请检查用户名和密码',
      icon: 'none'
    })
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
  margin-bottom: 40px;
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

.login-header-text {
  text-align: center;
  margin-bottom: 32px;
}

.tips-title {
  display: block;
  font-size: 20px;
  font-weight: 500;
  color: #333;
  margin-bottom: 8px;
}

.tips-desc {
  display: block;
  font-size: 14px;
  color: #999;
}

.login-form {
  padding: 0 8px;

  .form-item {
    margin-bottom: 24px;

    .form-label {
      display: block;
      font-size: 14px;
      color: #666;
      margin-bottom: 8px;
    }

    .form-input {
      width: 100%;
      box-sizing: border-box;
      height: 48px;
      padding: 0 12px;
      background: #f5f5f5;
      border-radius: 8px;
      font-size: 16px;
      border: 1px solid #e0e0e0;
    }
  }

  .login-btn {
    width: 100%;
    height: 50px;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: #fff;
    border: none;
    border-radius: 8px;
    font-size: 18px;
    font-weight: 500;
    margin-top: 16px;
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
