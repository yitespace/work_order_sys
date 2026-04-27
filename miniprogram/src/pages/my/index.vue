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
    </view>

    <!-- 统计数据 -->
    <view class="stats-row">
      <view class="stat-card">
        <text class="stat-value">{{ stats.todayPending }}</text>
        <text class="stat-label">今日待处理</text>
      </view>
      <view class="stat-card">
        <text class="stat-value">{{ stats.todayCompleted }}</text>
        <text class="stat-label">今日已完成</text>
      </view>
      <view class="stat-card">
        <text class="stat-value">{{ stats.total }}</text>
        <text class="stat-label">累计工单</text>
      </view>
    </view>

    <!-- 功能菜单 -->
    <view class="menu-section">
      <view class="menu-title">功能</view>
      <view class="menu-list">
        <view class="menu-item" @click="goToSchedule">
          <view class="menu-icon">📅</view>
          <text class="menu-text">我的排班</text>
          <u-icon name="arrow-right" size="16" color="#999"></u-icon>
        </view>
        <view class="menu-item" @click="goToProfile">
          <view class="menu-icon">👤</view>
          <text class="menu-text">编辑个人信息</text>
          <u-icon name="arrow-right" size="16" color="#999"></u-icon>
        </view>
      </view>
    </view>

    <!-- 退出登录按钮 -->
    <view class="logout-section">
      <button class="logout-btn" @click="handleLogout">退出登录</button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useUserStore } from '@/stores/user'
import { getOrderList, type Order } from '@/api/order'

const userStore = useUserStore()
const userInfo = computed(() => userStore.userInfo)

const stats = reactive({
  todayPending: 0,
  todayCompleted: 0,
  total: 0
})

// 加载统计数据
const loadStats = async () => {
  if (!userInfo.value) {
    stats.todayPending = 0
    stats.todayCompleted = 0
    stats.total = 0
    return
  }

  try {
    const res = await getOrderList({ engineer_id: userInfo.value.id, limit: 500 })
    const orders: Order[] = Array.isArray(res) ? res : (res as any).list || []
    const now = new Date()
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate())

    stats.total = orders.filter(o => o.engineer_id === userInfo.value?.id).length
    stats.todayPending = orders.filter(o => {
      const orderDate = new Date(o.created_at)
      return o.engineer_id === userInfo.value?.id && o.status === 'pending' && orderDate >= todayStart
    }).length
    stats.todayCompleted = orders.filter(o => {
      const orderDate = new Date(o.created_at)
      return o.engineer_id === userInfo.value?.id && o.status === 'completed' && orderDate >= todayStart
    }).length
  } catch (error) {
    console.error('加载统计失败:', error)
  }
}

// 跳转到排班页
const goToSchedule = () => {
  uni.navigateTo({ url: '/pages/schedule/index' })
}

// 跳转到个人信息编辑页
const goToProfile = () => {
  uni.navigateTo({ url: '/pages/profile/index' })
}

// 退出登录
const handleLogout = () => {
  uni.showModal({
    title: '确认退出',
    content: '确定要退出登录吗？',
    success: (res) => {
      if (res.confirm) {
        userStore.logout()
        uni.reLaunch({ url: '/pages/login/index' })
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

// 用户信息卡片
.user-card {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 24px 16px;
  margin-bottom: 12px;
}

.user-info {
  display: flex;
  align-items: center;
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

.avatar-img {
  width: 60px;
  height: 60px;
  border-radius: 50%;
  margin-right: 16px;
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

// 统计数据行
.stats-row {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 12px;
  padding: 0 16px;
  margin-bottom: 12px;
}

.stat-card {
  background: #fff;
  border-radius: 12px;
  padding: 20px 16px;
  display: flex;
  flex-direction: column;
  align-items: center;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
}

.stat-value {
  font-size: 28px;
  font-weight: bold;
  color: #409EFF;
  margin-bottom: 8px;
}

.stat-label {
  font-size: 12px;
  color: #999;
}

// 菜单区域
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

// 退出登录按钮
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
