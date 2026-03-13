<template>
  <div class="dashboard">
    <!-- 欢迎语 -->
    <div class="welcome-section">
      <h2>早上好，{{ userStore.userInfo?.realName || '管理员' }}！</h2>
      <p class="welcome-text">今天也是高效工作的一天，加油！</p>
    </div>

    <!-- 数据统计卡片 -->
    <el-row :gutter="20" class="stats-cards">
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-content">
            <div class="stat-left">
              <span class="stat-label">待处理工单</span>
              <span class="stat-value">12</span>
              <span class="stat-trend">
                <el-icon><ArrowUp /></el-icon>
                较昨日 +3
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
              <span class="stat-value">8</span>
              <span class="stat-trend">
                <el-icon><ArrowDown /></el-icon>
                较昨日 -2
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
              <span class="stat-value">156</span>
              <span class="stat-trend">
                <el-icon><ArrowUp /></el-icon>
                较昨日 +18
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
              <span class="stat-value">24</span>
              <span class="stat-trend">
                <el-icon><User /></el-icon>
                今日值班 8 人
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
            <div class="progress-item">
              <div class="progress-label">
                <span class="dot" style="background: #409EFF"></span>
                待接单
              </div>
              <el-progress :percentage="25" :show-text="false" status="success" />
              <span class="progress-value">25 个</span>
            </div>
            <div class="progress-item">
              <div class="progress-label">
                <span class="dot" style="background: #67C23A"></span>
                处理中
              </div>
              <el-progress :percentage="40" :show-text="false" status="success" />
              <span class="progress-value">40 个</span>
            </div>
            <div class="progress-item">
              <div class="progress-label">
                <span class="dot" style="background: #E6A23C"></span>
                待验收
              </div>
              <el-progress :percentage="15" :show-text="false" status="warning" />
              <span class="progress-value">15 个</span>
            </div>
            <div class="progress-item">
              <div class="progress-label">
                <span class="dot" style="background: #F56C6C"></span>
                已超时
              </div>
              <el-progress :percentage="5" :show-text="false" status="exception" />
              <span class="progress-value">5 个</span>
            </div>
            <div class="progress-item">
              <div class="progress-label">
                <span class="dot" style="background: #909399"></span>
                已完成
              </div>
              <el-progress :percentage="100" :show-text="false" status="success" />
              <span class="progress-value">156 个</span>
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
            <el-button type="success" size="large" @click="goToPage('/engineers')">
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
          <el-table :data="recentOrders" style="width: 100%">
            <el-table-column prop="orderNo" label="工单编号" width="150" />
            <el-table-column prop="title" label="工单标题" min-width="200" />
            <el-table-column prop="status" label="状态" width="100">
              <template #default="{ row }">
                <el-tag :type="getStatusType(row.status)" size="small">{{ getStatusLabel(row.status) }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="engineerName" label="处理工程师" width="120" />
            <el-table-column prop="createdAt" label="创建时间" width="180" />
            <el-table-column label="操作" width="120" fixed="right">
              <template #default>
                <el-button type="primary" text size="small">查看详情</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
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

const router = useRouter()
const userStore = useUserStore()

// 模拟数据
const recentOrders = ref([
  { orderNo: 'WO20260312001', title: '机房空调故障维修', status: 'assigned', engineerName: '张工', createdAt: '2026-03-12 09:30:00' },
  { orderNo: 'WO20260312002', title: '办公区网络布线调整', status: 'processing', engineerName: '李工', createdAt: '2026-03-12 09:15:00' },
  { orderNo: 'WO20260312003', title: '服务器迁移服务', status: 'pending', engineerName: '-', createdAt: '2026-03-12 08:45:00' },
  { orderNo: 'WO20260312004', title: '会议室投影仪安装', status: 'completed', engineerName: '王工', createdAt: '2026-03-11 16:20:00' },
  { orderNo: 'WO20260312005', title: '门禁系统维护', status: 'completed', engineerName: '赵工', createdAt: '2026-03-11 14:10:00' },
])

const goToPage = (path: string) => {
  router.push(path)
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
