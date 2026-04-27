<template>
  <div class="stats-view">
    <!-- 时间筛选 -->
    <el-card shadow="never" class="filter-card">
      <el-form :inline="true">
        <el-form-item label="时间范围">
          <el-date-picker
            v-model="dateRange"
            type="daterange"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            value-format="YYYY-MM-DD"
            style="width: 240px"
            @change="handleDateChange"
          />
        </el-form-item>
        <el-form-item label="统计维度">
          <el-select v-model="trendType" placeholder="请选择" style="width: 120px" @change="loadTrendStats">
            <el-option label="按天" value="day" />
            <el-option label="按周" value="week" />
            <el-option label="按月" value="month" />
          </el-select>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 核心指标卡片 -->
    <el-row :gutter="16" class="stats-cards">
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-content">
            <div class="stat-icon" style="background: linear-gradient(135deg, #667eea, #764ba2)">
              <el-icon :size="32"><Document /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-label">工单总数</div>
              <div class="stat-value">{{ statsData.total || 0 }}</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-content">
            <div class="stat-icon" style="background: linear-gradient(135deg, #f093fb, #f5576c)">
              <el-icon :size="32"><CircleCheck /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-label">完成率</div>
              <div class="stat-value">{{ calculateCompletionRate }}%</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-content">
            <div class="stat-icon" style="background: linear-gradient(135deg, #4facfe, #00f2fe)">
              <el-icon :size="32"><Timer /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-label">平均完成时长</div>
              <div class="stat-value">{{ statsData.avgCompletionHours || 0 }}h</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-content">
            <div class="stat-icon" style="background: linear-gradient(135deg, #a8edea, #fed6e3)">
              <el-icon :size="32"><PieChart /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-label">按时完成率</div>
              <div class="stat-value">{{ statsData.onTimeRate || 0 }}%</div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 图表区域 -->
    <el-row :gutter="16">
      <el-col :span="12">
        <el-card shadow="never" class="chart-card">
          <template #header>
            <div class="card-header">
              <span>工单趋势</span>
            </div>
          </template>
          <div ref="trendChartRef" class="chart-container" style="height: 300px;"></div>
        </el-card>
      </el-col>
      <el-col :span="12">
        <el-card shadow="never" class="chart-card">
          <template #header>
            <div class="card-header">
              <span>工单状态分布</span>
            </div>
          </template>
          <div ref="statusChartRef" class="chart-container" style="height: 300px;"></div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="16" style="margin-top: 16px;">
      <el-col :span="12">
        <el-card shadow="never" class="chart-card">
          <template #header>
            <div class="card-header">
              <span>优先级分布</span>
            </div>
          </template>
          <div ref="priorityChartRef" class="chart-container" style="height: 300px;"></div>
        </el-card>
      </el-col>
      <el-col :span="12">
        <el-card shadow="never" class="chart-card">
          <template #header>
            <div class="card-header">
              <span>工程师工作量排行</span>
            </div>
          </template>
          <div ref="engineerChartRef" class="chart-container" style="height: 300px;"></div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 工程师工作量表格 -->
    <el-card shadow="never" class="table-card" style="margin-top: 16px;">
      <template #header>
        <div class="card-header">
          <span>工程师工作量详情</span>
        </div>
      </template>
      <el-table :data="engineerWorkloadList" style="width: 100%">
        <el-table-column prop="engineer_name" label="工程师" width="120" />
        <el-table-column prop="role_name" label="角色" width="120" />
        <el-table-column prop="total_count" label="总工单数" width="100" sortable />
        <el-table-column prop="completed_count" label="已完成" width="100" sortable>
          <template #default="{ row }">
            <el-tag type="success">{{ row.completed_count }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="pending_count" label="待处理" width="100" sortable>
          <template #default="{ row }">
            <el-tag type="warning">{{ row.pending_count }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="avg_hours" label="平均完成时长 (h)" width="120" sortable />
        <el-table-column label="完成率" width="100">
          <template #default="{ row }">
            <el-progress
              :percentage="calculateEngineerRate(row)"
              :color="getProgressColor(calculateEngineerRate(row))"
            />
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, nextTick } from 'vue'
import * as echarts from 'echarts'
import type { EChartsOption } from 'echarts'
import { Document, CircleCheck, Timer, PieChart } from '@element-plus/icons-vue'
import {
  getOrderStats,
  getTrendStats,
  getEngineerWorkload,
  getCategoryStats
} from '@/api/stats'

const dateRange = ref<string[]>([])
const trendType = ref<'day' | 'week' | 'month'>('day')

const statsData = ref<{
  total: number
  status: Record<string, number>
  priority: Record<string, number>
  engineer: Array<{ engineer_name: string; count: number }>
  onTimeRate: number
  avgCompletionHours: number
}>({
  total: 0,
  status: {} as Record<string, number>,
  priority: {} as Record<string, number>,
  engineer: [],
  onTimeRate: 0,
  avgCompletionHours: 0
})

const engineerWorkloadList = ref<Array<{
  id: number
  engineer_name: string
  role_name?: string
  total_count: number
  completed_count: number
  pending_count: number
  avg_hours: number
}>>([])

const trendChartRef = ref<HTMLElement>()
const statusChartRef = ref<HTMLElement>()
const priorityChartRef = ref<HTMLElement>()
const engineerChartRef = ref<HTMLElement>()

let trendChart: echarts.ECharts | null = null
let statusChart: echarts.ECharts | null = null
let priorityChart: echarts.ECharts | null = null
let engineerChart: echarts.ECharts | null = null

// 计算完成率
const calculateCompletionRate = computed(() => {
  const status = statsData.value.status
  const total = statsData.value.total
  if (total === 0) return 0
  const completed = status.completed || 0
  return ((completed / total) * 100).toFixed(1)
})

// 计算工程师完成率
const calculateEngineerRate = (row: any) => {
  if (row.total_count === 0) return 0
  return Math.round((row.completed_count / row.total_count) * 100)
}

// 获取进度条颜色
const getProgressColor = (percentage: number) => {
  if (percentage >= 80) return '#67c23a'
  if (percentage >= 60) return '#e6a23c'
  return '#f56c6c'
}

const handleDateChange = () => {
  loadAllStats()
}

// 加载所有统计数据
const loadAllStats = async () => {
  const [startDate, endDate] = dateRange.value || []
  const params = {
    start_date: startDate || getDefaultStartDate(),
    end_date: endDate || getDefaultEndDate()
  }

  await Promise.all([
    loadOrderStats(params),
    loadTrendStats(params),
    loadEngineerWorkload(params)
  ])
}

// 加载工单统计数据
const loadOrderStats = async (params: any) => {
  try {
    const res = await getOrderStats(params)
    statsData.value = res
    nextTick(() => {
      initStatusChart()
      initPriorityChart()
    })
  } catch (error) {
    console.error('加载工单统计数据失败:', error)
  }
}

// 加载趋势数据
const loadTrendStats = async (params?: any) => {
  try {
    const [startDate, endDate] = dateRange.value || []
    const queryParam = {
      start_date: startDate || getDefaultStartDate(),
      end_date: endDate || getDefaultEndDate(),
      type: trendType.value
    }

    const res = await getTrendStats(queryParam)

    nextTick(() => {
      initTrendChart(res)
    })
  } catch (error) {
    console.error('加载趋势数据失败:', error)
  }
}

// 加载工程师工作量
const loadEngineerWorkload = async (params: any) => {
  try {
    const res = await getEngineerWorkload(params)
    engineerWorkloadList.value = res

    nextTick(() => {
      initEngineerChart(res)
    })
  } catch (error) {
    console.error('加载工程师工作量失败:', error)
  }
}

// 初始化趋势图表
const initTrendChart = (data: any) => {
  if (!trendChartRef.value) return

  trendChart = echarts.init(trendChartRef.value)

  const createdDates = data.created?.map((item: any) => item.date) || []
  const createdCounts = data.created?.map((item: any) => item.count) || []
  const completedDates = data.completed?.map((item: any) => item.date) || []
  const completedCounts = data.completed?.map((item: any) => item.count) || []

  const option: EChartsOption = {
    tooltip: {
      trigger: 'axis'
    },
    legend: {
      data: ['创建工单', '完成工单'],
      bottom: 0
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '15%',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: createdDates
    },
    yAxis: {
      type: 'value'
    },
    series: [
      {
        name: '创建工单',
        type: 'line',
        smooth: true,
        data: createdCounts,
        itemStyle: { color: '#409EFF' },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(64, 158, 255, 0.3)' },
            { offset: 1, color: 'rgba(64, 158, 255, 0.01)' }
          ])
        }
      },
      {
        name: '完成工单',
        type: 'line',
        smooth: true,
        data: completedCounts,
        itemStyle: { color: '#67c23a' },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(103, 194, 58, 0.3)' },
            { offset: 1, color: 'rgba(103, 194, 58, 0.01)' }
          ])
        }
      }
    ]
  }

  trendChart.setOption(option)
}

// 初始化状态图表
const initStatusChart = () => {
  if (!statusChartRef.value) return

  statusChart = echarts.init(statusChartRef.value)

  const statusMap: Record<string, string> = {
    pending: '待接单',
    assigned: '已派单',
    processing: '处理中',
    completed: '已完成',
    closed: '已关闭'
  }

  const statusColors: Record<string, string> = {
    pending: '#909399',
    assigned: '#e6a23c',
    processing: '#409eff',
    completed: '#67c23a',
    closed: '#f56c6c'
  }

  const data = Object.entries(statsData.value.status).map(([key, value]) => ({
    name: statusMap[key] || key,
    value: value,
    itemStyle: { color: statusColors[key] || '#909399' }
  }))

  const option: EChartsOption = {
    tooltip: {
      trigger: 'item'
    },
    legend: {
      orient: 'vertical',
      left: 'left',
      top: 'middle'
    },
    series: [
      {
        type: 'pie',
        radius: '60%',
        data: data,
        emphasis: {
          itemStyle: {
            shadowBlur: 10,
            shadowOffsetX: 0,
            shadowColor: 'rgba(0, 0, 0, 0.5)'
          }
        },
        label: {
          formatter: '{b}: {c} ({d}%)'
        }
      }
    ]
  }

  statusChart.setOption(option)
}

// 初始化优先级图表
const initPriorityChart = () => {
  if (!priorityChartRef.value) return

  priorityChart = echarts.init(priorityChartRef.value)

  const priorityMap: Record<string, string> = {
    low: '低',
    medium: '中',
    high: '高',
    urgent: '紧急'
  }

  const priorityColors: Record<string, string> = {
    low: '#909399',
    medium: '#409eff',
    high: '#e6a23c',
    urgent: '#f56c6c'
  }

  const data = Object.entries(statsData.value.priority).map(([key, value]) => ({
    name: priorityMap[key] || key,
    value: value,
    itemStyle: { color: priorityColors[key] || '#909399' }
  }))

  const option: EChartsOption = {
    tooltip: {
      trigger: 'item'
    },
    legend: {
      orient: 'vertical',
      left: 'left',
      top: 'middle'
    },
    series: [
      {
        type: 'pie',
        radius: ['40%', '70%'],
        data: data,
        emphasis: {
          itemStyle: {
            shadowBlur: 10,
            shadowOffsetX: 0,
            shadowColor: 'rgba(0, 0, 0, 0.5)'
          }
        }
      }
    ]
  }

  priorityChart.setOption(option)
}

// 初始化工程师工作量图表
const initEngineerChart = (data: any[]) => {
  if (!engineerChartRef.value) return

  engineerChart = echarts.init(engineerChartRef.value)

  const top10 = data.slice(0, 10)
  const names = top10.map(item => item.engineer_name)
  const totals = top10.map(item => item.total_count)
  const completed = top10.map(item => item.completed_count)

  const option: EChartsOption = {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' }
    },
    legend: {
      data: ['总工单', '已完成'],
      bottom: 0
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '15%',
      containLabel: true
    },
    xAxis: {
      type: 'value'
    },
    yAxis: {
      type: 'category',
      data: names.reverse()
    },
    series: [
      {
        name: '总工单',
        type: 'bar',
        data: totals.reverse(),
        itemStyle: { color: '#409EFF' }
      },
      {
        name: '已完成',
        type: 'bar',
        data: completed.reverse(),
        itemStyle: { color: '#67c23a' }
      }
    ]
  }

  engineerChart.setOption(option)
}

// 获取默认开始日期（最近 30 天）
const getDefaultStartDate = () => {
  const date = new Date()
  date.setDate(date.getDate() - 30)
  return date.toISOString().split('T')[0]
}

// 获取默认结束日期（今天）
const getDefaultEndDate = () => {
  return new Date().toISOString().split('T')[0]
}

// 窗口大小变化时重新渲染图表
const handleResize = () => {
  trendChart?.resize()
  statusChart?.resize()
  priorityChart?.resize()
  engineerChart?.resize()
}

onMounted(() => {
  // 设置默认日期范围为最近 30 天
  const end = (getDefaultEndDate() || new Date().toISOString().split('T')[0]) as string
  const start = (getDefaultStartDate() || end) as string
  dateRange.value = [start, end]

  loadAllStats()
  window.addEventListener('resize', handleResize)
})
</script>

<style scoped>
.stats-view {
  padding: 0;
}

.filter-card {
  margin-bottom: 16px;
}

.filter-card :deep(.el-card__body) {
  padding: 16px 20px;
}

.stats-cards {
  margin-bottom: 16px;
}

.stat-card {
  border-radius: 12px;
  overflow: hidden;
}

.stat-card :deep(.el-card__body) {
  padding: 0;
}

.stat-content {
  display: flex;
  align-items: center;
  padding: 20px;
}

.stat-icon {
  width: 64px;
  height: 64px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  margin-right: 16px;
}

.stat-info {
  flex: 1;
}

.stat-label {
  font-size: 14px;
  color: #909399;
  margin-bottom: 8px;
}

.stat-value {
  font-size: 28px;
  font-weight: 600;
  color: #303133;
}

.chart-card {
  border-radius: 12px;
}

.chart-card :deep(.el-card__header) {
  padding: 16px 20px;
  border-bottom: 1px solid #ebeef5;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-header span {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}

.chart-container {
  padding: 16px;
}

.table-card {
  border-radius: 12px;
}

.table-card :deep(.el-card__header) {
  padding: 16px 20px;
}
</style>
