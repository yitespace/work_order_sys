<script setup lang="ts">
import { onLaunch, onShow, onHide } from '@dcloudio/uni-app'
import { useUserStore } from '@/stores/user'

onLaunch(() => {
  console.log('App Launch')
  // 检查登录状态（只获取缓存，不强制跳转）
  const userStore = useUserStore()
  const expired = userStore.getUserInfo()
  // 如果已经过期，检查后会自动退出登录并跳转到登录页
  if (userStore.token && userStore.checkExpireAndLogout()) {
    // 已经过期，checkExpireAndLogout 已经处理了跳转
    return
  }
})

onShow(() => {
  console.log('App Show')
  // 每次显示都检查过期
  const userStore = useUserStore()
  if (userStore.token) {
    userStore.checkExpireAndLogout()
  }
})

onHide(() => {
  console.log('App Hide')
})
</script>

<style lang="scss">
@import 'uview-plus/theme.scss';

page {
  background-color: #f5f5f5;
  font-size: 14px;
  line-height: 1.5;
}

/* 通用样式 */
.container {
  padding: 12px;
}

.card {
  background: #fff;
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 12px;
}

.btn-primary {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #fff;
  border: none;
  border-radius: 8px;
}

.text-primary {
  color: #409EFF;
}

.text-warning {
  color: #E6A23C;
}

.text-success {
  color: #67C23A;
}

.text-danger {
  color: #F56C6C;
}

.text-info {
  color: #909399;
}
</style>
