<template>
  <view class="my-page">
    <!-- 用户信息卡片 -->
    <view class="user-card">
      <view class="user-info">
        <view class="avatar">
          <text class="avatar-text">{{ userInfo?.name?.charAt(0) || '工' }}</text>
        </view>
        <view class="user-detail">
          <text class="user-name">{{ userInfo?.name || '工程师' }}</text>
          <text class="user-role">{{ userInfo?.role_name || '工程师' }}</text>
        </view>
      </view>
      <view class="user-stats">
        <view class="stat-item">
          <text class="stat-value">{{ stats.pending }}</text>
          <text class="stat-label">待处理</text>
        </view>
        <view class="stat-item">
          <text class="stat-value">{{ stats.processing }}</text>
          <text class="stat-label">处理中</text>
        </view>
        <view class="stat-item">
          <text class="stat-value">{{ stats.completed }}</text>
          <text class="stat-label">已完成</text>
        </view>
      </view>
    </view>

    <!-- 功能菜单 -->
    <view class="menu-section">
      <view class="menu-title">快捷功能</view>
      <view class="menu-list">
        <view class="menu-item" @click="goToPage('/pages/index/index?status=assigned')">
          <view class="menu-icon">📋</view>
          <text class="menu-text">我的工单</text>
          <u-icon name="arrow-right" size="16" color="#999"></u-icon>
        </view>
        <view class="menu-item" @click="goToPage('/pages/index/index?status=completed')">
          <view class="menu-icon">✅</view>
          <text class="menu-text">已完成</text>
          <u-icon name="arrow-right" size="16" color="#999"></u-icon>
        </view>
      </view>
    </view>

    <view class="menu-section">
      <view class="menu-title">其他</view>
      <view class="menu-list">
        <view class="menu-item" @click="contactSupport">
          <view class="menu-icon">📞</view>
          <text class="menu-text">联系客服</text>
          <u-icon name="arrow-right" size="16" color="#999"></u-icon>
        </view>
        <view class="menu-item" @click="showAbout = true">
          <view class="menu-icon">ℹ️</view>
          <text class="menu-text">关于我们</text>
          <u-icon name="arrow-right" size="16" color="#999"></u-icon>
        </view>
      </view>
    </view>

    <!-- 退出登录按钮 -->
    <view class="logout-section">
      <button class="logout-btn" @click="handleLogout">退出登录</button>
    </view>

    <!-- 关于弹窗 -->
    <u-modal
      v-model="showAbout"
      title="关于工单系统"
      :content="'工单系统工程师端 v1.0.0\n\n为工程师提供便捷的工单处理服务'"
      :show-cancel-button="false"
    ></u-modal>
  </view>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useUserStore } from '@/stores/user'
import { getOrderList, type Order } from '@/api/order'

const userStore = useUserStore()
const userInfo = computed(() => userStore.userInfo)

const stats = reactive({
  pending: 0,
  processing: 0,
  completed: 0
})

const showAbout = ref(false)

// 加载统计数据
const loadStats = async () => {
  try {
    const res = await getOrderList({ engineer_id: userInfo.value?.id, limit: 100 })
    const orders: Order[] = Array.isArray(res) ? res : (res as any).list || []

    stats.pending = orders.filter(o => o.status === 'assigned' && o.engineer_id === userInfo.value?.id).length
    stats.processing = orders.filter(o => o.status === 'processing').length
    stats.completed = orders.filter(o => o.status === 'completed').length
  } catch (error) {
    console.error('加载统计失败:', error)
  }
}

// 跳转页面
const goToPage = (url: string) => {
  uni.switchTab({
    url,
    fail: () => {
      uni.navigateTo({ url })
    }
  })
}

// 联系客服
const contactSupport = () => {
  uni.makePhoneCall({
    phoneNumber: '400-123-4567'
  })
}

// 退出登录
const handleLogout = () => {
  uni.showModal({
    title: '确认退出',
    content: '确定要退出登录吗？',
    success: (res) => {
      if (res.confirm) {
        userStore.logout()
      }
    }
  })
}

onMounted(() => {
  loadStats()
})
</script>

<style lang="scss" scoped>
.my-page {
  min-height: 100vh;
  background: #f5f5f5;
  padding-bottom: 24px;
}

.user-card {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 24px 16px 16px;
  margin-bottom: 12px;
}

.user-info {
  display: flex;
  align-items: center;
  margin-bottom: 24px;
}

.avatar {
  width: 60px;
  height: 60px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.2);
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 16px;
}

.avatar-text {
  font-size: 28px;
  font-weight: bold;
  color: #fff;
}

.user-detail {
  flex: 1;
}

.user-name {
  display: block;
  font-size: 20px;
  font-weight: 500;
  color: #fff;
  margin-bottom: 6px;
}

.user-role {
  display: block;
  font-size: 14px;
  color: rgba(255, 255, 255, 0.8);
}

.user-stats {
  display: flex;
  background: rgba(255, 255, 255, 0.15);
  border-radius: 12px;
  padding: 16px;
}

.stat-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.stat-value {
  font-size: 24px;
  font-weight: bold;
  color: #fff;
  margin-bottom: 6px;
}

.stat-label {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.8);
}

.menu-section {
  margin-bottom: 12px;
}

.menu-title {
  font-size: 14px;
  color: #999;
  padding: 12px 16px 8px;
}

.menu-list {
  background: #fff;
}

.menu-item {
  display: flex;
  align-items: center;
  padding: 16px;
  border-bottom: 1px solid #f0f0f0;

  &:last-child {
    border-bottom: none;
  }
}

.menu-icon {
  font-size: 20px;
  margin-right: 12px;
}

.menu-text {
  flex: 1;
  font-size: 15px;
  color: #333;
}

.logout-section {
  padding: 24px 16px;
}

.logout-btn {
  width: 100%;
  height: 44px;
  background: #fff;
  color: #f56c6c;
  border: 1px solid #f56c6c;
  border-radius: 8px;
  font-size: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>
