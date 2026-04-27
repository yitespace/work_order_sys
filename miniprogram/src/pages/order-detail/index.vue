<template>
  <view class="order-detail-page">
    <view v-if="loading" class="loading">
      <u-loading mode="circle" size="40"></u-loading>
    </view>

    <view v-else-if="order" class="detail-content">
      <!-- 工单基本信息 -->
      <view class="card">
        <view class="card-header">
          <text class="card-title">工单信息</text>
          <u-tag :type="getStatusType(order.status)" size="small">
            {{ getStatusLabel(order.status) }}
          </u-tag>
        </view>

        <view class="info-row">
          <text class="label">工单编号</text>
          <text class="value">{{ order.order_no }}</text>
        </view>

        <view class="info-row">
          <text class="label">工单标题</text>
          <text class="value">{{ order.title }}</text>
        </view>

        <view class="info-row">
          <text class="label">优先级</text>
          <u-tag :type="getPriorityType(order.priority)" size="mini">
            {{ getPriorityLabel(order.priority) }}
          </u-tag>
        </view>

        <view class="info-row" v-if="order.category">
          <text class="label">分类</text>
          <text class="value">{{ order.category }}</text>
        </view>

        <view class="info-row" v-if="order.description">
          <text class="label">描述</text>
          <text class="value desc">{{ order.description }}</text>
        </view>

        <view class="info-row">
          <text class="label">地点</text>
          <text class="value">{{ order.location || '未指定' }}</text>
        </view>

        <view class="info-row" v-if="order.contact_name || order.contact_phone">
          <text class="label">联系人</text>
          <text class="value">{{ order.contact_name || '-' }} {{ order.contact_phone || '' }}</text>
        </view>

        <view class="info-row">
          <text class="label">创建时间</text>
          <text class="value">{{ order.created_at }}</text>
        </view>

        <view class="info-row" v-if="order.deadline">
          <text class="label">截止时间</text>
          <text class="value deadline">{{ order.deadline }}</text>
        </view>
      </view>

      <!-- 操作按钮 -->
      <view v-if="showActions" class="action-bar">
        <button v-if="canAccept" class="action-btn primary" @click="handleAccept">
          确认接单
        </button>
        <button v-if="canComplete" class="action-btn success" @click="handleComplete">
          完成工单
        </button>
      </view>

      <!-- 处理记录 -->
      <view class="card" v-if="records.length > 0">
        <view class="card-title">处理记录</view>
        <view class="timeline">
          <view v-for="record in records" :key="record.id" class="timeline-item">
            <view class="timeline-dot"></view>
            <view class="timeline-content">
              <view class="record-action">{{ record.action }}</view>
              <view class="record-content">{{ record.content }}</view>
              <view class="record-time">{{ record.created_at }}</view>
            </view>
          </view>
        </view>
      </view>

      <!-- 添加处理记录 -->
      <view v-if="canAddRecord" class="card">
        <view class="card-title">添加处理记录</view>
        <textarea
          v-model="recordContent"
          placeholder="请输入处理内容..."
          class="record-input"
          maxlength="500"
        />
        <button class="submit-btn" @click="handleAddRecord">提交记录</button>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { useUserStore } from '@/stores/user'
import { getOrderDetail, acceptOrder, completeOrder, addOrderRecord, type Order, type OrderRecord } from '@/api/order'

const userStore = useUserStore()
const userInfo = computed(() => userStore.userInfo)

const loading = ref(true)
const order = ref<Order | null>(null)
const records = ref<OrderRecord[]>([])
const recordContent = ref('')

const orderId = ref<number>()

// 是否显示操作按钮
const showActions = computed(() => {
  if (!order.value || !userInfo.value) return false
  // 只有分配给当前用户的工单才显示操作按钮
  return order.value.engineer_id === userInfo.value.id
})

// 是否可以接单
const canAccept = computed(() => {
  return order.value?.status === 'assigned' && order.value.engineer_id === userInfo.value?.id
})

// 是否可以完成工单
const canComplete = computed(() => {
  return order.value?.status === 'processing' && order.value.engineer_id === userInfo.value?.id
})

// 是否可以添加记录
const canAddRecord = computed(() => {
  return ['assigned', 'processing'].includes(order.value?.status || '') && order.value?.engineer_id === userInfo.value?.id
})

// 获取优先级类型
const getPriorityType = (priority?: string) => {
  const types: Record<string, any> = {
    urgent: 'error',
    high: 'warning',
    medium: 'primary',
    low: 'success'
  }
  return types[priority || 'medium'] || 'info'
}

// 获取优先级标签
const getPriorityLabel = (priority?: string) => {
  const labels: Record<string, string> = {
    urgent: '紧急',
    high: '高',
    medium: '中',
    low: '低'
  }
  return labels[priority || 'medium'] || '中'
}

// 获取状态类型
const getStatusType = (status?: string) => {
  const types: Record<string, any> = {
    pending: 'info',
    assigned: 'warning',
    processing: 'primary',
    completed: 'success',
    closed: 'error'
  }
  return types[status || 'pending'] || 'info'
}

// 获取状态标签
const getStatusLabel = (status?: string) => {
  const labels: Record<string, string> = {
    pending: '待接单',
    assigned: '已派单',
    processing: '处理中',
    completed: '已完成',
    closed: '已关闭'
  }
  return labels[status || 'pending'] || '未知'
}

// 加载工单详情
const loadOrderDetail = async (id: number) => {
  loading.value = true
  try {
    const res = await getOrderDetail(id)
    order.value = res as any
    records.value = (res as any).records || []
  } catch (error: any) {
    uni.showToast({ title: error.message || '加载失败', icon: 'none' })
  } finally {
    loading.value = false
  }
}

// 接单
const handleAccept = async () => {
  if (!order.value) return

  try {
    uni.showLoading({ title: '接单中...' })
    await acceptOrder(order.value.id)
    order.value.status = 'processing'
    uni.hideLoading()
    uni.showToast({ title: '接单成功', icon: 'success' })
    loadOrderDetail(order.value.id)
  } catch (error: any) {
    uni.hideLoading()
    uni.showToast({ title: error.message || '接单失败', icon: 'none' })
  }
}

// 完成工单
const handleComplete = async () => {
  if (!order.value) return

  uni.showModal({
    title: '确认完成',
    content: '确认要完成这个工单吗？',
    success: async (res) => {
      if (res.confirm) {
        try {
          uni.showLoading({ title: '提交中...' })
          await completeOrder(order.value.id, '工程师确认完成')
          order.value.status = 'completed'
          uni.hideLoading()
          uni.showToast({ title: '已完成', icon: 'success' })
          loadOrderDetail(order.value.id)
        } catch (error: any) {
          uni.hideLoading()
          uni.showToast({ title: error.message || '操作失败', icon: 'none' })
        }
      }
    }
  })
}

// 添加处理记录
const handleAddRecord = async () => {
  if (!recordContent.value.trim()) {
    uni.showToast({ title: '请输入处理内容', icon: 'none' })
    return
  }

  if (!order.value) return

  try {
    uni.showLoading({ title: '提交中...' })
    await addOrderRecord(order.value.id, 'process', recordContent.value.trim())
    recordContent.value = ''
    uni.hideLoading()
    uni.showToast({ title: '提交成功', icon: 'success' })
    loadOrderDetail(order.value.id)
  } catch (error: any) {
    uni.hideLoading()
    uni.showToast({ title: error.message || '提交失败', icon: 'none' })
  }
}

onLoad((options) => {
  if (options.id) {
    orderId.value = parseInt(options.id)
    loadOrderDetail(orderId.value)
  }
})
</script>

<style lang="scss" scoped>
.order-detail-page {
  min-height: 100vh;
  background: #f5f5f5;
}

.loading {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 100px 0;
}

.detail-content {
  padding: 12px;
}

.card {
  background: #fff;
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 12px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.card-title {
  font-size: 16px;
  font-weight: 500;
  color: #333;
}

.info-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 0;
  border-bottom: 1px solid #f0f0f0;

  &:last-child {
    border-bottom: none;
  }
}

.label {
  font-size: 14px;
  color: #999;
}

.value {
  font-size: 14px;
  color: #333;
  text-align: right;
  max-width: 60%;
}

.value.desc {
  text-align: left;
  max-width: 100%;
  line-height: 1.6;
}

.value.deadline {
  color: #f56c6c;
}

.action-bar {
  display: flex;
  gap: 12px;
  padding: 12px 0;

  .action-btn {
    flex: 1;
    height: 44px;
    border: none;
    border-radius: 8px;
    font-size: 16px;
    display: flex;
    align-items: center;
    justify-content: center;

    &.primary {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: #fff;
    }

    &.success {
      background: linear-gradient(135deg, #67c23a 0%, #55b32a 100%);
      color: #fff;
    }
  }
}

.timeline {
  .timeline-item {
    display: flex;
    position: relative;

    &:not(:last-child) {
      margin-bottom: 20px;
    }
  }

  .timeline-dot {
    width: 12px;
    height: 12px;
    border-radius: 50%;
    background: #409EFF;
    margin-right: 12px;
    flex-shrink: 0;
  }

  .timeline-content {
    flex: 1;
    background: #f9f9f9;
    border-radius: 8px;
    padding: 12px;
  }

  .record-action {
    font-size: 14px;
    font-weight: 500;
    color: #333;
    margin-bottom: 6px;
  }

  .record-content {
    font-size: 13px;
    color: #666;
    line-height: 1.6;
    margin-bottom: 6px;
  }

  .record-time {
    font-size: 12px;
    color: #999;
  }
}

.record-input {
  width: 100%;
  min-height: 100px;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  padding: 12px;
  font-size: 14px;
  line-height: 1.6;
  background: #fafafa;
  box-sizing: border-box;
}

.submit-btn {
  width: 100%;
  height: 44px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #fff;
  border: none;
  border-radius: 8px;
  font-size: 16px;
  margin-top: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>
