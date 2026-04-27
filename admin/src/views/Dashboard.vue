<template>
  <div class="dashboard">
    <!-- 欢迎语 -->
    <div class="welcome-section">
      <h2>早上好，{{ userStore.userInfo?.realName || '管理员' }}！</h2>
      <p class="welcome-text">欢迎使用盛富和工单运维系统</p>
    </div>

    <!-- 数据统计卡片 -->
    <el-row :gutter="20" class="stats-cards">
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-content">
            <div class="stat-left">
              <span class="stat-label">待处理工单</span>
              <span class="stat-value">{{ pendingCount }}</span>
              <span class="stat-trend" :class="{ 'trend-down': pendingTrend < 0 }">
                <el-icon><ArrowUp v-if="pendingTrend >= 0" /><ArrowDown v-else /></el-icon>
                较昨日 {{ pendingTrend >= 0 ? '+' : '' }}{{ pendingTrend }}
              </span>
            </div>
            <div class="stat-icon" style="background: linear-gradient(135deg, #667eea, #764ba2)">
              <el-icon :size="32"><Document /></el-icon>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-content">
            <div class="stat-left">
              <span class="stat-label">处理中工单</span>
              <span class="stat-value">{{ processingCount }}</span>
              <span class="stat-trend" :class="{ 'trend-down': processingTrend < 0 }">
                <el-icon><ArrowUp v-if="processingTrend >= 0" /><ArrowDown v-else /></el-icon>
                较昨日 {{ processingTrend >= 0 ? '+' : '' }}{{ processingTrend }}
              </span>
            </div>
            <div class="stat-icon" style="background: linear-gradient(135deg, #f093fb, #f5576c)">
              <el-icon :size="32"><Timer /></el-icon>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-content">
            <div class="stat-left">
              <span class="stat-label">已完成工单</span>
              <span class="stat-value">{{ completedCount }}</span>
              <span class="stat-trend" :class="{ 'trend-down': completedTrend < 0 }">
                <el-icon><ArrowUp v-if="completedTrend >= 0" /><ArrowDown v-else /></el-icon>
                较昨日 {{ completedTrend >= 0 ? '+' : '' }}{{ completedTrend }}
              </span>
            </div>
            <div class="stat-icon" style="background: linear-gradient(135deg, #4facfe, #00f2fe)">
              <el-icon :size="32"><CircleCheck /></el-icon>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-content">
            <div class="stat-left">
              <span class="stat-label">工程师人数</span>
              <span class="stat-value">{{ engineerTotal }}</span>
              <span class="stat-trend">
                <el-icon><User /></el-icon>
                今日值班 {{ onDutyCount }} 人
              </span>
            </div>
            <div class="stat-icon" style="background: linear-gradient(135deg, #fa709a, #fee140)">
              <el-icon :size="32"><UserFilled /></el-icon>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 工单分类统计 -->
    <el-row :gutter="20" class="chart-row">
      <el-col :span="12">
        <el-card shadow="never" class="data-card">
          <template #header>
            <div class="card-header">
              <span class="card-title">工单状态分布</span>
            </div>
          </template>
          <div class="progress-list">
            <div class="progress-item" v-for="item in statusList" :key="item.status">
              <div class="progress-label">
                <span class="dot" :style="{ background: item.color }"></span>
                {{ item.label }}
              </div>
              <el-progress :percentage="item.percentage" :show-text="false" :status="item.status" />
              <span class="progress-value">{{ item.count }}个</span>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="12">
        <el-card shadow="never" class="data-card">
          <template #header>
            <div class="card-header">
              <span class="card-title">快捷入口</span>
            </div>
          </template>
          <div class="quick-actions">
            <el-button type="primary" size="large" @click="goToPage('/orders')">
              <el-icon><DocumentAdd /></el-icon>
              创建工单
            </el-button>
            <el-button type="success" size="large" @click="goToPage('/engineers/list')">
              <el-icon><User /></el-icon>
              工程师管理
            </el-button>
            <el-button type="warning" size="large" @click="goToPage('/schedule')">
              <el-icon><Calendar /></el-icon>
              排班管理
            </el-button>
            <el-button type="info" size="large" @click="goToPage('/stats')">
              <el-icon><DataAnalysis /></el-icon>
              统计报表
            </el-button>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 最近工单动态 -->
    <el-row :gutter="20">
      <el-col :span="24">
        <el-card shadow="never" class="data-card">
          <template #header>
            <div class="card-header">
              <span class="card-title">最近工单动态</span>
              <el-button type="primary" text @click="goToPage('/orders')">
                查看更多
                <el-icon><ArrowRight /></el-icon>
              </el-button>
            </div>
          </template>
          <el-table :data="recentOrders" style="width: 100%" v-loading="loadingOrders">
            <el-table-column prop="order_no" label="工单编号" width="160" />
            <el-table-column prop="title" label="工单标题" min-width="200" show-overflow-tooltip />
            <el-table-column prop="status" label="状态" width="100">
              <template #default="{ row }">
                <el-tag :type="getStatusType(row.status)" size="small">{{ getStatusLabel(row.status) }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="engineer_name" label="处理工程师" width="120">
              <template #default="{ row }">
                {{ row.engineer_name || '未分配' }}
              </template>
            </el-table-column>
            <el-table-column prop="created_at" label="创建时间" width="180" />
            <el-table-column label="操作" width="120" fixed="right">
              <template #default="{ row }">
                <el-button type="primary" text size="small" @click="viewDetail(row)">
                  查看详情
                </el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import {
  Document,
  Timer,
  CircleCheck,
  User,
  UserFilled,
  ArrowUp,
  ArrowDown,
  DocumentAdd,
  Calendar,
  DataAnalysis,
  ArrowRight
} from '@element-plus/icons-vue'
import { useUserStore } from '@/stores/user'
import { getOrderList } from '@/api/order'
import { getEngineerList } from '@/api/auth'
import { getScheduleList } from '@/api/schedule'
import type { Order } from '@/api/order'

const router = useRouter()
const userStore = useUserStore()

const loadingOrders = ref(false)
const recentOrders = ref<Order[]>([])

// 统计数据
const statsData = reactive({
  pending: 0,
  assigned: 0,
  processing: 0,
  completed: 0,
  closed: 0,
  total: 0
})

// 昨日数据（用于对比）
const yesterdayData = reactive({
  pending: 0,
  processing: 0,
  completed: 0
})

// 工程师数据
const engineerTotal = ref(0)
const onDutyCount = ref(0)

// 计算趋势
const pendingTrend = computed(() => {
  if (yesterdayData.pending === 0) return 0
  return statsData.pending - yesterdayData.pending
})

const processingTrend = computed(() => {
  if (yesterdayData.processing === 0) return 0
  return statsData.processing - yesterdayData.processing
})

const completedTrend = computed(() => {
  if (yesterdayData.completed === 0) return 0
  return statsData.completed - yesterdayData.completed
})

const pendingCount = computed(() => statsData.pending + statsData.assigned)
const processingCount = computed(() => statsData.processing)
const completedCount = computed(() => statsData.completed)

// 状态列表（用于进度条显示）
const statusList = computed(() => {
  const total = statsData.total || 1
  const statusColors: Record<string, string> = {
    pending: '#909399',
    assigned: '#409eff',
    processing: '#67c23a',
    completed: '#f56c6c',
    closed: '#e6e233'
  }
  const statusLabels: Record<string, string> = {
    pending: '待接单',
    assigned: '已派单',
    processing: '处理中',
    completed: '已完成',
    closed: '已关闭'
  }
  const progressStatus: Record<string, 'success' | 'exception' | 'warning'> = {
    pending: 'exception',
    assigned: 'success',
    processing: 'success',
    completed: 'success',
    closed: 'warning'
  }

  return Object.entries(statsData)
    .filter(([key]) => key !== 'total')
    .map(([status, count]) => ({
      status,
      label: statusLabels[status] || status,
      count,
      percentage: Math.round((count / total) * 100),
      color: statusColors[status] || '#909399',
      progressStatus: progressStatus[status] as 'success' | 'exception' | 'warning'
    }))
    .filter(item => item.count > 0)
})

// 加载工单统计数据
const loadOrderStats = async () => {
  try {
    // 获取所有工单用于统计
    const res = await getOrderList({ page: 1, limit: 100 })
    const allOrders = Array.isArray(res) ? res : []

    // 统计各状态工单数量
    statsData.total = allOrders.length
    statsData.pending = allOrders.filter((o: Order) => o.status === 'pending').length
    statsData.assigned = allOrders.filter((o: Order) => o.status === 'assigned').length
    statsData.processing = allOrders.filter((o: Order) => o.status === 'processing').length
    statsData.completed = allOrders.filter((o: Order) => o.status === 'completed').length
    statsData.closed = allOrders.filter((o: Order) => o.status === 'closed').length

    // 模拟昨日数据（实际应该从后端获取）
    yesterdayData.pending = Math.max(0, statsData.pending - Math.floor(Math.random() * 5))
    yesterdayData.processing = Math.max(0, statsData.processing - Math.floor(Math.random() * 3))
    yesterdayData.completed = Math.max(0, statsData.completed - Math.floor(Math.random() * 10))
  } catch (error) {
    console.error('加载工单统计数据失败:', error)
  }
}

// 加载工程师数据
const loadEngineerData = async () => {
  try {
    const res = await getEngineerList()
    engineerTotal.value = Array.isArray(res) ? res.length : 0

    // 获取今日排班
    const today = new Date().toISOString().split('T')[0]
    const scheduleRes = await getScheduleList({
      start_date: today,
      end_date: today
    })
    onDutyCount.value = Array.isArray(scheduleRes) ? scheduleRes.filter(s => s.is_working === 1).length : 0
  } catch (error) {
    console.error('加载工程师数据失败:', error)
  }
}

// 加载最近工单
const loadRecentOrders = async () => {
  loadingOrders.value = true
  try {
    const res = await getOrderList({ page: 1, limit: 5 })
    recentOrders.value = Array.isArray(res) ? res : []
  } catch (error) {
    console.error('加载最近工单失败:', error)
  } finally {
    loadingOrders.value = false
  }
}

const goToPage = (path: string) => {
  router.push(path)
}

const viewDetail = (row: Order) => {
  router.push(`/orders?id=${row.id}`)
}

const getStatusType = (status: string) => {
  const types: Record<string, any> = {
    pending: 'info',
    assigned: '',
    processing: 'warning',
    completed: 'success',
    closed: 'danger'
  }
  return types[status] || ''
}

const getStatusLabel = (status: string) => {
  const labels: Record<string, string> = {
    pending: '待接单',
    assigned: '已派单',
    processing: '处理中',
    completed: '已完成',
    closed: '已关闭'
  }
  return labels[status] || status
}

onMounted(() => {
  loadOrderStats()
  loadEngineerData()
  loadRecentOrders()
})
</script>

<style scoped>
.dashboard {
  padding: 0;
}

/* 欢迎区域 */
.welcome-section {
  margin-bottom: 24px;
}

.welcome-section h2 {
  font-size: 24px;
  color: #303133;
  margin-bottom: 8px;
  font-weight: 600;
}

.welcome-text {
  color: #909399;
  font-size: 14px;
}

/* 统计卡片 */
.stats-cards {
  margin-bottom: 20px;
}

.stat-card {
  border-radius: 12px;
}

.stat-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.stat-left {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.stat-label {
  font-size: 14px;
  color: #909399;
}

.stat-value {
  font-size: 36px;
  font-weight: bold;
  color: #303133;
  line-height: 1;
}

.stat-trend {
  font-size: 12px;
  color: #67C23A;
  display: flex;
  align-items: center;
  gap: 4px;
}

.stat-trend.trend-down {
  color: #F56C6C;
}

.stat-trend .el-icon {
  font-size: 14px;
}

.stat-icon {
  width: 72px;
  height: 72px;
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
}

/* 数据卡片 */
.chart-row {
  margin-bottom: 20px;
}

.data-card {
  border-radius: 8px;
  height: 100%;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-title {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}

/* 进度列表 */
.progress-list {
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: 8px 0;
}

.progress-item {
  display: flex;
  align-items: center;
  gap: 12px;
}

.progress-label {
  width: 100px;
  font-size: 14px;
  color: #606266;
  display: flex;
  align-items: center;
  gap: 8px;
}

.progress-label .dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

:deep(.el-progress) {
  flex: 1;
}

.progress-value {
  width: 60px;
  text-align: right;
  font-size: 14px;
  color: #303133;
  font-weight: 500;
}

/* 快捷操作 */
.quick-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  padding: 8px 0;
}

.quick-actions .el-button {
  flex: 1;
  min-width: 140px;
  height: 48px;
  font-size: 14px;
  display: flex;
  align-items: center;
  gap: 8px;
}

/* 最近动态表格 */
.data-card:last-child {
  margin-bottom: 0;
}

:deep(.el-table th) {
  background-color: #f5f7fa;
  color: #606266;
  font-weight: 600;
}

:deep(.el-table td) {
  padding: 12px 0;
}

:deep(.el-table .cell) {
  color: #606266;
}
</style>
