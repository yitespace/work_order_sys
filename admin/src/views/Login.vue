<template>
  <div class="login-container">
    <!-- 左侧装饰区 -->
    <div class="login-banner">
      <div class="banner-content">
        <div class="banner-icon">
          <el-icon :size="80"><Document /></el-icon>
        </div>
        <h1 class="banner-title">工单管理系统</h1>
        <p class="banner-desc">高效、专业、便捷的运维工单管理平台</p>
        <div class="banner-features">
          <div class="feature-item">
            <el-icon><CircleCheck /></el-icon>
            <span>工单全流程管理</span>
          </div>
          <div class="feature-item">
            <el-icon><User /></el-icon>
            <span>工程师智能调度</span>
          </div>
          <div class="feature-item">
            <el-icon><DataAnalysis /></el-icon>
            <span>多维度数据分析</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 右侧登录区 -->
    <div class="login-form-container">
      <div class="login-form-box">
        <div class="form-header">
          <h2>欢迎登录</h2>
          <p>请使用您的账号登录系统</p>
        </div>

        <el-form
          ref="formRef"
          :model="loginForm"
          :rules="rules"
          class="login-form"
          @keyup.enter="handleLogin"
        >
          <el-form-item prop="username">
            <el-input
              v-model="loginForm.username"
              placeholder="请输入用户名"
              size="large"
              clearable
            >
              <template #prefix>
                <el-icon><User /></el-icon>
              </template>
            </el-input>
          </el-form-item>

          <el-form-item prop="password">
            <el-input
              v-model="loginForm.password"
              type="password"
              placeholder="请输入密码"
              size="large"
              show-password
            >
              <template #prefix>
                <el-icon><Lock /></el-icon>
              </template>
            </el-input>
          </el-form-item>

          <el-form-item>
            <div class="form-options">
              <el-checkbox>记住密码</el-checkbox>
              <el-link type="primary" :underline="false">忘记密码？</el-link>
            </div>
          </el-form-item>

          <el-form-item>
            <el-button
              type="primary"
              size="large"
              :loading="loading"
              class="login-btn"
              @click="handleLogin"
            >
              {{ loading ? '登录中...' : '登 录' }}
            </el-button>
          </el-form-item>
        </el-form>

        <div class="form-tips">
          <el-alert
            title="默认账号"
            type="info"
            :closable="false"
            show-icon
          >
            <template #default>
              <div class="account-info">
                <span>用户名：</span>
                <el-tag size="small" effect="plain">admin</el-tag>
                <span style="margin-left: 12px;">密码：</span>
                <el-tag size="small" effect="plain">admin123</el-tag>
              </div>
            </template>
          </el-alert>
        </div>
      </div>

      <!-- 页脚 -->
      <div class="login-footer">
        <p>© 2026 工单管理系统。All rights reserved.</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import { User, Lock, Document, CircleCheck, DataAnalysis } from '@element-plus/icons-vue'
import { useUserStore } from '@/stores/user'
import { login } from '@/api/auth'

const router = useRouter()
const userStore = useUserStore()
const formRef = ref<FormInstance>()
const loading = ref(false)

const loginForm = reactive({
  username: '',
  password: ''
})

const rules: FormRules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码长度至少 6 位', trigger: 'blur' }
  ]
}

const handleLogin = async () => {
  if (!formRef.value) return

  await formRef.value.validate(async (valid) => {
    if (!valid) return

    loading.value = true
    try {
      const res = await login({
        username: loginForm.username,
        password: loginForm.password
      })

      userStore.setToken(res.token)
      userStore.setUserInfo(res.user)

      ElMessage.success('登录成功')
      router.push('/')
    } catch (error) {
      console.error('登录失败:', error)
    } finally {
      loading.value = false
    }
  })
}
</script>

<style scoped>
.login-container {
  min-height: 100vh;
  display: flex;
  background: #fff;
}

/* 左侧装饰区 */
.login-banner {
  flex: 1;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px;
  position: relative;
  overflow: hidden;
}

.login-banner::before {
  content: '';
  position: absolute;
  top: -50%;
  left: -50%;
  width: 200%;
  height: 200%;
  background: radial-gradient(circle, rgba(255,255,255,0.1) 0%, transparent 70%);
  animation: pulse 15s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% { transform: scale(1) rotate(0deg); }
  50% { transform: scale(1.1) rotate(180deg); }
}

.banner-content {
  position: relative;
  z-index: 1;
  color: #fff;
  text-align: center;
}

.banner-icon {
  width: 140px;
  height: 140px;
  margin: 0 auto 32px;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  backdrop-filter: blur(10px);
}

.banner-title {
  font-size: 42px;
  font-weight: 700;
  margin-bottom: 16px;
  text-shadow: 0 2px 20px rgba(0, 0, 0, 0.2);
}

.banner-desc {
  font-size: 18px;
  opacity: 0.9;
  margin-bottom: 48px;
}

.banner-features {
  display: flex;
  flex-direction: column;
  gap: 16px;
  align-items: center;
}

.feature-item {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 16px;
  background: rgba(255, 255, 255, 0.15);
  padding: 12px 24px;
  border-radius: 50px;
  backdrop-filter: blur(10px);
}

.feature-item .el-icon {
  font-size: 20px;
}

/* 右侧登录区 */
.login-form-container {
  width: 520px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  padding: 40px;
}

.login-form-box {
  width: 100%;
  max-width: 400px;
}

.form-header {
  margin-bottom: 40px;
}

.form-header h2 {
  font-size: 32px;
  color: #303133;
  margin-bottom: 12px;
  font-weight: 600;
}

.form-header p {
  font-size: 14px;
  color: #909399;
  margin: 0;
}

.login-form {
  margin-bottom: 24px;
}

.form-options {
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.login-btn {
  width: 100%;
  height: 50px;
  font-size: 16px;
  font-weight: 600;
  letter-spacing: 4px;
  background: linear-gradient(135deg, #667eea, #764ba2);
  border: none;
}

.login-btn:hover {
  opacity: 0.9;
  transform: translateY(-2px);
  box-shadow: 0 8px 20px rgba(102, 126, 234, 0.4);
}

.form-tips {
  margin-bottom: 24px;
}

.account-info {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.account-info .el-tag {
  font-family: monospace;
}

/* 页脚 */
.login-footer {
  position: absolute;
  bottom: 24px;
  text-align: center;
}

.login-footer p {
  font-size: 12px;
  color: #c0c4cc;
  margin: 0;
}

/* 响应式适配 */
@media screen and (max-width: 900px) {
  .login-banner {
    display: none;
  }

  .login-form-container {
    width: 100%;
  }
}
</style>
