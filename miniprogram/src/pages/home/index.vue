<template>
  <view class="home-page">
    <!-- 顶部横幅区域 -->
    <view class="banner">
      <view class="banner-bg">
        <view class="banner-circle circle-1"></view>
        <view class="banner-circle circle-2"></view>
        <view class="banner-circle circle-3"></view>
      </view>
      <view class="banner-content">
        <view class="welcome-text">
          <text class="greeting">{{ greeting }}</text>
          <text class="user-name">{{ userInfo ? userInfo.name : '工程师' }}</text>
        </view>
        <view class="banner-stats">
          <view class="banner-stat-item">
            <text class="banner-stat-value">{{ stats.total }}</text>
            <text class="banner-stat-label">累计工单</text>
          </view>
          <view class="banner-divider"></view>
          <view class="banner-stat-item">
            <text class="banner-stat-value">{{ stats.completed }}</text>
            <text class="banner-stat-label">已完成</text>
          </view>
        </view>
      </view>
      <button v-if="!userInfo" class="banner-login-btn" @click="goToLogin">
        <text class="login-btn-text">立即登录</text>
      </button>
    </view>

    <!-- 统计卡片组 -->
    <view class="stats-section">
      <!-- 第一行：待办事项 -->
      <view class="stats-row todo-row">
        <view class="todo-card" @click="handleTodayPendingClick">
          <view class="todo-icon-bg urgent">
            <text class="todo-icon">⏰</text>
          </view>
          <view class="todo-content">
            <text class="todo-count">{{ stats.todayPending }}</text>
            <text class="todo-label">今日待处理</text>
          </view>
          <view class="todo-arrow">
            <text class="arrow-text">›</text>
          </view>
        </view>
        <view class="todo-card" @click="handleTodayCompletedClick">
          <view class="todo-icon-bg success">
            <text class="todo-icon">✅</text>
          </view>
          <view class="todo-content">
            <text class="todo-count">{{ stats.todayCompleted }}</text>
            <text class="todo-label">今日已完成</text>
          </view>
          <view class="todo-arrow">
            <text class="arrow-text">›</text>
          </view>
        </view>
      </view>

      <!-- 第二行：时间维度统计 -->
      <view class="time-stats-card">
        <view class="time-stats-header">
          <text class="time-stats-title">时间统计</text>
        </view>
        <view class="time-stats-grid">
          <view class="time-stat-item">
            <view class="time-icon-wrapper today">
              <text class="time-icon">📅</text>
            </view>
            <text class="time-stat-value">{{ stats.today }}</text>
            <text class="time-stat-label">今日</text>
          </view>
          <view class="time-stat-divider"></view>
          <view class="time-stat-item">
            <view class="time-icon-wrapper week">
              <text class="time-icon">📆</text>
            </view>
            <text class="time-stat-value">{{ stats.week }}</text>
            <text class="time-stat-label">本周</text>
          </view>
          <view class="time-stat-divider"></view>
          <view class="time-stat-item">
            <view class="time-icon-wrapper month">
              <text class="time-icon">🗓️</text>
            </view>
            <text class="time-stat-value">{{ stats.month }}</text>
            <text class="time-stat-label">本月</text>
          </view>
        </view>
      </view>

      <!-- 第三行：工作状态 -->
      <view class="work-status-card" @click="handleTodayPendingClick">
        <view class="status-header">
          <view class="status-title-wrap">
            <text class="status-title">工作状态</text>
            <view class="status-badge">
              <text class="badge-text">{{ userInfo ? '工作中' : '未登录' }}</text>
            </view>
          </view>
          <text class="status-date">{{ currentDate }}</text>
        </view>
        <view class="status-progress">
          <view class="progress-item">
            <view class="progress-info">
              <text class="progress-label">处理中</text>
              <text class="progress-value">{{ stats.processing }} 单</text>
            </view>
            <view class="progress-bar-bg">
              <view class="progress-bar-fill processing" :style="{ width: getProgressPercent(stats.processing, stats.total) + '%' }"></view>
            </view>
          </view>
          <view class="progress-item">
            <view class="progress-info">
              <text class="progress-label">已完成</text>
              <text class="progress-value">{{ stats.completed }} 单</text>
            </view>
            <view class="progress-bar-bg">
              <view class="progress-bar-fill completed" :style="{ width: getProgressPercent(stats.completed, stats.total) + '%' }"></view>
            </view>
          </view>
        </view>
      </view>
    </view>

    <!-- 登录提示弹窗 -->
    <u-modal
      v-model="showLoginModal"
      title="提示"
      content="请先登录后查看完整数据"
      :show-cancel-button="true"
      cancel-text="稍后再说"
      confirm-text="去登录"
      @confirm="goToLogin"
    ></u-modal>
  </view>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { onPullDownRefresh, onShow } from '@dcloudio/uni-app'
import { useUserStore } from '@/stores/user'
import { getOrderList, type Order } from '@/api/order'

const userStore = useUserStore()
const userInfo = computed(() => userStore.userInfo)

const stats = reactive({
  total: 0,
  month: 0,
  week: 0,
  today: 0,
  pending: 0,
  todayPending: 0,
  todayCompleted: 0,
  completed: 0,
  processing: 0
})

const showLoginModal = ref(false)
const currentDate = ref('')
const todayPendingOrders = ref<Order[]>([])

// 问候语
const greeting = computed(() => {
  const hour = new Date().getHours()
  if (hour < 6) return '夜深了'
  if (hour < 9) return '早上好'
  if (hour < 12) return '上午好'
  if (hour < 14) return '中午好'
  if (hour < 18) return '下午好'
  if (hour < 22) return '晚上好'
  return '夜深了'
})

// 格式化当前日期
const formatDate = () => {
  const now = new Date()
  const month = now.getMonth() + 1
  const date = now.getDate()
  const days = ['日', '一', '二', '三', '四', '五', '六']
  const day = days[now.getDay()]
  return `${month}月${date}日 周${day}`
}

// 计算统计数据
const calculateStats = (orders: Order[]) => {
  const now = new Date()
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const weekStart = new Date(todayStart)
  weekStart.setDate(todayStart.getDate() - todayStart.getDay())
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)

  // 未完成状态列表
  const uncompletedStatuses = ['pending', 'assigned', 'processing', 'transferred']

  stats.total = orders.filter(o => o.engineer_id === userInfo.value?.id).length
  stats.today = orders.filter(o => {
    if (o.engineer_id !== userInfo.value?.id) return false
    const orderDate = new Date(o.created_at)
    return orderDate >= todayStart
  }).length
  stats.month = orders.filter(o => {
    if (o.engineer_id !== userInfo.value?.id) return false
    const orderDate = new Date(o.created_at)
    return orderDate >= monthStart
  }).length
  stats.week = orders.filter(o => {
    if (o.engineer_id !== userInfo.value?.id) return false
    const orderDate = new Date(o.created_at)
    return orderDate >= weekStart
  }).length
  stats.pending = orders.filter(o =>
    o.engineer_id === userInfo.value?.id && o.status === 'pending'
  ).length
  stats.todayPending = orders.filter(o => {
    if (o.engineer_id !== userInfo.value?.id) return false
    if (o.status !== 'pending') return false
    const orderDate = new Date(o.created_at)
    return orderDate >= todayStart
  }).length
  stats.todayCompleted = orders.filter(o => {
    if (o.engineer_id !== userInfo.value?.id) return false
    if (o.status !== 'completed') return false
    const orderDate = new Date(o.created_at)
    return orderDate >= todayStart
  }).length
  stats.completed = orders.filter(o =>
    o.engineer_id === userInfo.value?.id && o.status === 'completed'
  ).length
  stats.processing = orders.filter(o =>
    o.engineer_id === userInfo.value?.id && o.status === 'processing'
  ).length

  // 获取今日未完成工单列表（所有未完成状态的工单）
  todayPendingOrders.value = orders.filter(o => {
    if (o.engineer_id !== userInfo.value?.id) return false
    return uncompletedStatuses.includes(o.status)
  })
}

// 计算进度百分比
const getProgressPercent = (value: number, total: number) => {
  if (total === 0) return 0
  return Math.round((value / total) * 100)
}

// 加载统计数据
const loadStats = async () => {
  if (!userInfo.value) {
    stats.total = 0
    stats.month = 0
    stats.week = 0
    stats.today = 0
    stats.pending = 0
    stats.todayPending = 0
    stats.completed = 0
    stats.processing = 0
    return
  }

  try {
    const res = await getOrderList({ engineer_id: userInfo.value.id, limit: 500 })
    const orders: Order[] = Array.isArray(res) ? res : (res as any).list || []
    calculateStats(orders)
  } catch (error) {
    console.error('加载统计数据失败:', error)
  }
}

// 处理今日待处理点击
const handleTodayPendingClick = () => {
  if (!userInfo.value) {
    showLoginModal.value = true
    return
  }
  // 存储要切换的 tab 状态
  uni.setStorageSync('switchTab', 'pending')
  uni.switchTab({
    url: '/pages/index/index'
  })
}

// 处理今日已完成点击
const handleTodayCompletedClick = () => {
  if (!userInfo.value) {
    showLoginModal.value = true
    return
  }
  // 存储要切换的 tab 状态
  uni.setStorageSync('switchTab', 'completed')
  uni.switchTab({
    url: '/pages/index/index'
  })
}

// 去登录
const goToLogin = () => {
  uni.navigateTo({ url: '/pages/login/index' })
}

// 跳转到工单详情
const goToOrderDetail = (orderId: number) => {
  uni.navigateTo({ url: `/pages/order-detail/index?id=${orderId}` })
}

onMounted(() => {
  currentDate.value = formatDate()
  loadStats()
})

onShow(() => {
  if (userInfo.value) {
    loadStats()
  }
})

onPullDownRefresh(() => {
  loadStats().then(() => {
    uni.stopPullDownRefresh()
  })
})
</script>

<style lang="scss" scoped>
.home-page {
  min-height: 100vh;
  background-color: #f5f6f8;
  padding-bottom: 30px;
}

// 横幅区域
.banner {
  position: relative;
  margin: 0 16px 16px;
  background: linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%);
  border-radius: 20px;
  overflow: hidden;
  padding: 20px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
}

.banner-bg {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  overflow: hidden;
}

.banner-circle {
  position: absolute;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.05);

  &.circle-1 {
    width: 150px;
    height: 150px;
    top: -50px;
    right: -50px;
  }

  &.circle-2 {
    width: 100px;
    height: 100px;
    bottom: -30px;
    left: -30px;
  }

  &.circle-3 {
    width: 60px;
    height: 60px;
    top: 20px;
    left: 30%;
  }
}

.banner-content {
  position: relative;
  z-index: 1;
}

.welcome-text {
  margin-bottom: 16px;
}

.greeting {
  display: block;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.7);
  margin-bottom: 4px;
}

.user-name {
  display: block;
  font-size: 24px;
  font-weight: 600;
  color: #fff;
}

.banner-stats {
  display: flex;
  align-items: center;
  gap: 20px;
}

.banner-stat-item {
  display: flex;
  flex-direction: column;
}

.banner-stat-value {
  font-size: 28px;
  font-weight: 700;
  color: #fff;
  line-height: 1;
}

.banner-stat-label {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.6);
  margin-top: 4px;
}

.banner-divider {
  width: 1px;
  height: 40px;
  background: rgba(255, 255, 255, 0.2);
}

.banner-login-btn {
  position: absolute;
  top: 20px;
  right: 20px;
  background: rgba(255, 255, 255, 0.15);
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: 18px;
  padding: 6px 16px;
  z-index: 2;

  .login-btn-text {
    font-size: 13px;
    color: #fff;
  }
}

// 统计区域
.stats-section {
  padding: 0 16px;
}

// 待办卡片行
.todo-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin-bottom: 12px;
}

.todo-card {
  background: #fff;
  border-radius: 16px;
  padding: 16px;
  display: flex;
  align-items: center;
  gap: 12px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.04);
  transition: transform 0.15s;

  &:active {
    transform: scale(0.98);
  }
}

.todo-icon-bg {
  width: 44px;
  height: 44px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;

  &.urgent {
    background: linear-gradient(135deg, #ff6b6b 0%, #ee5a5a 100%);
  }

  &.normal {
    background: linear-gradient(135deg, #4dabf7 0%, #339af0 100%);
  }

  &.success {
    background: linear-gradient(135deg, #55efc4 0%, #00b894 100%);
  }
}

.todo-icon {
  font-size: 20px;
}

.todo-content {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.todo-count {
  font-size: 24px;
  font-weight: 700;
  color: #333;
  line-height: 1;
}

.todo-label {
  font-size: 12px;
  color: #999;
  margin-top: 4px;
}

.todo-arrow {
  display: flex;
  align-items: center;
  justify-content: center;
}

.arrow-text {
  font-size: 20px;
  color: #ccc;
  font-weight: 300;
}

// 时间统计卡片
.time-stats-card {
  background: #fff;
  border-radius: 16px;
  padding: 18px 16px;
  margin-bottom: 12px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.04);
  transition: transform 0.15s;

  &:active {
    transform: scale(0.98);
  }
}

.time-stats-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.time-stats-title {
  font-size: 15px;
  font-weight: 600;
  color: #333;
}

.time-stats-grid {
  display: grid;
  grid-template-columns: 1fr auto 1fr auto 1fr;
  align-items: center;
  gap: 8px;
}

.time-stat-item {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.time-icon-wrapper {
  width: 40px;
  height: 40px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 8px;

  &.today {
    background: linear-gradient(135deg, #ffeaa7 0%, #fdcb6e 100%);
  }

  &.week {
    background: linear-gradient(135deg, #74b9ff 0%, #0984e3 100%);
  }

  &.month {
    background: linear-gradient(135deg, #55efc4 0%, #00b894 100%);
  }
}

.time-icon {
  font-size: 18px;
}

.time-stat-value {
  font-size: 20px;
  font-weight: 700;
  color: #333;
  line-height: 1;
}

.time-stat-label {
  font-size: 12px;
  color: #999;
  margin-top: 4px;
}

.time-stat-divider {
  width: 1px;
  height: 30px;
  background: #eee;
}

// 工作状态卡片
.work-status-card {
  background: #fff;
  border-radius: 16px;
  padding: 18px 16px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.04);
  transition: transform 0.15s;

  &:active {
    transform: scale(0.98);
  }
}

.status-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.status-title-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
}

.status-title {
  font-size: 15px;
  font-weight: 600;
  color: #333;
}

.status-badge {
  background: #e8f5e9;
  border-radius: 10px;
  padding: 2px 8px;
}

.badge-text {
  font-size: 11px;
  color: #2e7d32;
  font-weight: 500;
}

.status-date {
  font-size: 12px;
  color: #999;
}

.status-progress {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.progress-item {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.progress-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.progress-label {
  font-size: 13px;
  color: #666;
}

.progress-value {
  font-size: 13px;
  font-weight: 600;
  color: #333;
}

.progress-bar-bg {
  height: 8px;
  background: #f0f0f0;
  border-radius: 4px;
  overflow: hidden;
}

.progress-bar-fill {
  height: 100%;
  border-radius: 4px;
  transition: width 0.3s ease;

  &.processing {
    background: linear-gradient(90deg, #4dabf7 0%, #339af0 100%);
  }

  &.completed {
    background: linear-gradient(90deg, #55efc4 0%, #00b894 100%);
  }
}

// 今日未完成工单列表
.today-tasks-card {
  background: #fff;
  border-radius: 16px;
  padding: 18px 16px;
  margin: 12px 16px 0;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.04);
}

.today-tasks-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.today-tasks-title {
  font-size: 15px;
  font-weight: 600;
  color: #333;
}

.today-tasks-count {
  font-size: 14px;
  color: #999;
}

.today-tasks-list {
}

.today-task-item {
  display: flex;
  align-items: center;
  padding: 12px 0;
  border-bottom: 1px solid #f0f0f0;

  &:last-child {
    border-bottom: none;
  }

  .task-main {
    flex: 1;
  }

  .task-title {
    display: block;
    font-size: 15px;
    font-weight: 500;
    color: #333;
    margin-bottom: 6px;
  }

  .task-meta {
    display: flex;
    gap: 12px;
    flex-wrap: wrap;
  }

  .meta-item {
    font-size: 12px;
    color: #999;
  }

  .task-arrow {
    font-size: 20px;
    color: #ccc;
    font-weight: 300;
    padding-left: 8px;
  }
}
</style>
