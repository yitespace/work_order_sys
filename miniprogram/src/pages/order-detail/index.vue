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
        <button v-if="canAccept" class="action-btn primary" @click="showAcceptConfirm">
          确认接单
        </button>
        <button v-if="canReject" class="action-btn danger" @click="showRejectConfirm">
          拒绝接单
        </button>
        <button v-if="canComplete" class="action-btn success" @click="handleComplete">
          完成工单
        </button>
        <button v-if="canTransfer" class="action-btn warning" @click="showTransferDialog">
          转派工单
        </button>
      </view>

      <!-- 处理记录 -->
      <view class="card" v-if="records.length > 0">
        <view class="card-title">处理记录</view>
        <view class="timeline">
          <view v-for="record in records" :key="record.id" class="timeline-item">
            <view class="timeline-dot"></view>
            <view class="timeline-content">
              <view class="record-header">
                <view class="record-action">{{ getActionLabel(record.action) }}</view>
                <view class="record-engineer" v-if="record.engineer_name">by {{ record.engineer_name }}</view>
              </view>
              <view class="record-content" v-if="record.content">{{ record.content }}</view>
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

    <!-- 拒绝原因输入弹窗 -->
    <view v-if="rejectDialogVisible" class="custom-modal" @click="rejectDialogVisible = false">
      <view class="modal-mask" @click="rejectDialogVisible = false"></view>
      <view class="modal-container" @click.stop>
        <view class="modal-header">拒绝接单</view>
        <view class="modal-body">
          <textarea
            v-model="rejectReason"
            placeholder="请输入拒绝原因（必填）"
            maxlength="200"
            class="reason-textarea"
            autofocus
          />
        </view>
        <view class="modal-footer">
          <button class="modal-btn cancel" @click="rejectDialogVisible = false">取消</button>
          <button class="modal-btn confirm" @click="handleReject">确定</button>
        </view>
      </view>
    </view>

      <!-- 转派工单弹窗 -->
      <view v-if="transferDialogVisible" class="custom-modal" @click="transferDialogVisible = false">
        <view class="modal-mask" @click="transferDialogVisible = false"></view>
        <view class="modal-container" @click.stop>
          <view class="modal-header">转派工单</view>
          <view class="modal-body">
            <picker
              mode="selector"
              :range="availableEngineers"
              :range-key="'name'"
              @change="handleEngineerChange"
            >
              <view class="picker-box">
                <text :class="{ placeholder: !selectedEngineerId }">{{ selectedEngineerName || '请选择新工程师' }}</text>
                <text class="arrow">▽</text>
              </view>
            </picker>
            <textarea
              v-model="transferReason"
              placeholder="请输入转派原因（可选）"
              maxlength="200"
              class="reason-textarea"
            />
          </view>
          <view class="modal-footer">
            <button class="modal-btn cancel" @click="transferDialogVisible = false">取消</button>
            <button class="modal-btn confirm" @click="handleTransfer">确定</button>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { useUserStore } from '@/stores/user'
import { getOrderDetail, acceptOrder, rejectOrder, completeOrder, addOrderRecord, transferOrder, getAvailableEngineers, type Order, type OrderRecord, type Engineer } from '@/api/order'

const userStore = useUserStore()
const userInfo = computed(() => userStore.userInfo)

const loading = ref(true)
const order = ref<Order | null>(null)
const records = ref<OrderRecord[]>([])
const recordContent = ref('')

// 弹窗相关
const rejectDialogVisible = ref(false)
const rejectReason = ref('')

// 是否显示操作按钮
const showActions = computed(() => {
  if (!order.value || !userInfo.value) return false
  return order.value.engineer_id === userInfo.value.id
})

// 是否可以接单（待接单状态且分配给当前用户）
const canAccept = computed(() => {
  return order.value?.status === 'pending' && order.value.engineer_id === userInfo.value?.id
})

// 是否可以拒绝（待接单状态且分配给当前用户）
const canReject = computed(() => {
  return order.value?.status === 'pending' && order.value.engineer_id === userInfo.value?.id
})

// 是否可以完成工单
const canComplete = computed(() => {
  return order.value?.status === 'processing' && order.value.engineer_id === userInfo.value?.id
})

// 是否可以添加记录（只有处理中的工单才能添加）
const canAddRecord = computed(() => {
  return order.value?.status === 'processing' && order.value?.engineer_id === userInfo.value?.id
})

// 是否可以转派工单（只有处理中的工单且当前工程师是接单工程师才能转派）
const canTransfer = computed(() => {
  return order.value?.status === 'processing' && order.value?.engineer_id === userInfo.value?.id
})

// 转派相关
const transferDialogVisible = ref(false)
const transferReason = ref('')
const selectedEngineerId = ref<number | null>(null)
const availableEngineers = ref<Engineer[]>([])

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
    processing: 'primary',
    completed: 'success',
    rejected: 'error',
    transferred: 'warning'
  }
  return types[status || 'pending'] || 'info'
}

// 获取状态标签
const getStatusLabel = (status?: string) => {
  const labels: Record<string, string> = {
    pending: '待接单',
    processing: '处理中',
    completed: '已完成',
    rejected: '已拒绝',
    transferred: '已转派'
  }
  return labels[status || 'pending'] || '未知'
}

// 获取选中工程师名称
const selectedEngineerName = computed(() => {
  if (!selectedEngineerId.value) return ''
  const engineer = availableEngineers.value.find(e => e.id === selectedEngineerId.value)
  return engineer ? engineer.name : ''
})

// 将操作类型英文转中文
const getActionLabel = (action: string) => {
  const labels: Record<string, string> = {
    'create': '创建工单',
    'assign': '分配工单',
    'accept': '接单',
    'reject': '拒绝接单',
    'transfer': '转派工单',
    'process': '处理记录',
    'complete': '完成工单'
  }
  return labels[action] || action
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

// 显示接单确认
const showAcceptConfirm = () => {
  uni.showModal({
    title: '确认接单',
    content: '确认要接取这个工单吗？',
    success: (res) => {
      if (res.confirm) {
        handleAccept()
      }
    }
  })
}

// 显示拒绝确认
const showRejectConfirm = () => {
  rejectReason.value = ''
  rejectDialogVisible.value = true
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

// 拒绝接单
const handleReject = async () => {
  if (!order.value) return

  if (!rejectReason.value || !rejectReason.value.trim()) {
    uni.showToast({ title: '请输入拒绝原因', icon: 'none' })
    return
  }

  try {
    uni.showLoading({ title: '提交中...' })
    await rejectOrder(order.value.id, rejectReason.value.trim())
    uni.hideLoading()
    uni.showToast({ title: '拒绝成功', icon: 'success' })
    rejectDialogVisible.value = false
    order.value.status = 'rejected'
    loadOrderDetail(order.value.id)
  } catch (error: any) {
    uni.hideLoading()
    uni.showToast({ title: error.message || '拒绝失败', icon: 'none' })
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

// 显示转派对话框
const showTransferDialog = async () => {
  // 加载可用工程师列表
  try {
    uni.showLoading({ title: '加载中...' })
    const res = await getAvailableEngineers()
    // 排除当前工程师
    availableEngineers.value = (res || []).filter(e => e.id !== userInfo.value?.id)
    uni.hideLoading()
    selectedEngineerId.value = null
    transferReason.value = ''
    transferDialogVisible.value = true
  } catch (error: any) {
    uni.hideLoading()
    uni.showToast({ title: error.message || '加载失败', icon: 'none' })
  }
}

// 选择工程师变化
const handleEngineerChange = (e: any) => {
  const index = e.detail.value
  if (index >= 0 && availableEngineers.value[index]) {
    selectedEngineerId.value = availableEngineers.value[index].id
  }
}

// 执行转派
const handleTransfer = async () => {
  if (!order.value) return
  if (!selectedEngineerId.value) {
    uni.showToast({ title: '请选择新工程师', icon: 'none' })
    return
  }

  try {
    uni.showLoading({ title: '转派中...' })
    await transferOrder(order.value.id, selectedEngineerId.value, transferReason.value.trim())
    uni.hideLoading()
    uni.showToast({ title: '转派成功', icon: 'success' })
    transferDialogVisible.value = false
    loadOrderDetail(order.value.id)
  } catch (error: any) {
    uni.hideLoading()
    uni.showToast({ title: error.message || '转派失败', icon: 'none' })
  }
}

onLoad((options) => {
  if (options.id) {
    const id = parseInt(options.id)
    loadOrderDetail(id)
  }
})
</script>

<style lang="scss" scoped>
.order-detail-page {
  min-height: 100vh;
  background: #f5f5f5;
  padding-bottom: 20px;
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
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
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
  gap: 10px;
  padding: 12px 0;

  .action-btn {
    flex: 1;
    height: 44px;
    border: none;
    border-radius: 8px;
    font-size: 15px;
    display: flex;
    align-items: center;
    justify-content: center;

    &.primary {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: #fff;
    }

    &.danger {
      background: #f5f5f5;
      color: #666;
    }

    &.success {
      background: linear-gradient(135deg, #67c23a 0%, #55b32a 100%);
      color: #fff;
    }

    &.warning {
      background: linear-gradient(135deg, #e6a23c 0%, #d39028 100%);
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

/* 自定义弹窗样式 */
.custom-modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
}

.modal-mask {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
}

.modal-container {
  position: relative;
  width: 85%;
  max-width: 400px;
  background: #fff;
  border-radius: 12px;
  overflow: hidden;
  animation: modalSlideIn 0.3s ease-out;
}

@keyframes modalSlideIn {
  from {
    opacity: 0;
    transform: translateY(-30px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.modal-header {
  padding: 16px;
  font-size: 16px;
  font-weight: 500;
  color: #333;
  text-align: center;
  border-bottom: 1px solid #f0f0f0;
}

.modal-body {
  padding: 20px 16px;
}

.modal-footer {
  display: flex;
  border-top: 1px solid #f0f0f0;
}

.modal-btn {
  flex: 1;
  height: 44px;
  border: none;
  background: #fff;
  font-size: 15px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0;
  border-radius: 0;

  &:first-child {
    border-right: 1px solid #f0f0f0;
    color: #666;
  }

  &:last-child {
    color: #409EFF;
    font-weight: 500;
  }

  &.cancel {
    color: #666;
  }

  &.confirm {
    color: #409EFF;
    font-weight: 500;
  }
}

.reason-textarea {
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

.picker-box {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  background: #fafafa;
  margin-bottom: 16px;
}

.picker-box .placeholder {
  color: #999;
}

.picker-box .arrow {
  color: #999;
  font-size: 16px;
}

.record-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
}

.record-engineer {
  font-size: 12px;
  color: #999;
}
</style>
