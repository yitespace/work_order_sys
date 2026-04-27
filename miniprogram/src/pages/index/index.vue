<template>
  <view class="order-list-page">
    <!-- 搜索栏 -->
    <view class="search-bar">
      <u-input
        v-model="searchKeyword"
        placeholder="搜索工单标题/客户名称"
        clearable
        @clear="handleSearchClear"
        @change="handleSearch"
      ></u-input>
    </view>

    <!-- 筛选栏 -->
    <view class="filter-bar">
      <scroll-view scroll-x class="tab-scroll">
        <view
          v-for="item in tabList"
          :key="item.value"
          class="tab-item"
          :class="{ active: currentTab === item.value }"
          @click="handleTabChange(item.value)"
        >
          {{ item.label }}
          <view v-if="item.count > 0" class="badge">{{ item.count }}</view>
        </view>
      </scroll-view>
    </view>

    <!-- 工单列表 -->
    <scroll-view
      scroll-y
      class="order-list-scroll"
      :refresher-enabled="true"
      :refresher-triggered="refreshing"
      @refresherrefresh="onRefresh"
      @scrolltolower="onReachBottom"
    >
      <view v-if="loading" class="loading">
        <u-loading mode="circle" size="40"></u-loading>
        <text class="loading-text">加载中...</text>
      </view>

      <view v-else-if="orderList.length === 0" class="empty">
        <u-empty mode="order" text="暂无工单"></u-empty>
      </view>

      <view v-else class="order-card" v-for="order in orderList" :key="order.id">
        <view class="card-header" @click="goToDetail(order.id)">
          <text class="order-no">{{ order.order_no }}</text>
          <u-tag :type="getStatusType(order.status)" size="small">
            {{ getStatusLabel(order.status) }}
          </u-tag>
        </view>

        <view class="card-title" @click="goToDetail(order.id)">{{ order.title }}</view>

        <view v-if="order.description" class="card-desc">{{ order.description }}</view>

        <view class="card-info">
          <view class="info-item">
            <u-icon name="location" size="16" color="#999"></u-icon>
            <text class="info-text">{{ order.location || '未指定地点' }}</text>
          </view>
          <view class="info-item">
            <u-icon name="clock" size="16" color="#999"></u-icon>
            <text class="info-text">{{ order.created_at }}</text>
          </view>
        </view>

        <view class="card-footer">
          <view class="contact-info" v-if="order.contact_name || order.contact_phone">
            <text class="contact-text">{{ order.contact_name || '' }} {{ order.contact_phone || '' }}</text>
          </view>
          <u-tag :type="getPriorityType(order.priority)" size="mini" shape="circle">
            {{ getPriorityLabel(order.priority) }}
          </u-tag>
        </view>

        <view class="action-bar">
          <button class="action-btn detail" @click="goToDetail(order.id)">查看详情</button>
          <template v-if="order.status === 'pending' && order.engineer_id === userInfo?.id">
            <button class="action-btn primary" @click="showAcceptConfirm(order.id)">接单</button>
            <button class="action-btn default" @click="showRejectConfirm(order.id)">拒绝</button>
          </template>
        </view>
      </view>

      <!-- 加载更多 -->
      <view v-if="orderList.length > 0 && !loading && hasMore" class="load-more">
        <u-loadmore :status="loadMoreStatus"></u-loadmore>
      </view>
    </scroll-view>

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
  </view>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { useUserStore } from '@/stores/user'
import { getMyOrders, acceptOrder, rejectOrder, type Order } from '@/api/order'

const userStore = useUserStore()
const userInfo = computed(() => userStore.userInfo)

const currentTab = ref<string>('all')
const searchKeyword = ref<string>('')

const tabList = reactive([
  { label: '全部', value: 'all', count: 0 },
  { label: '待接单', value: 'pending', count: 0 },
  { label: '处理中', value: 'processing', count: 0 },
  { label: '已完成', value: 'completed', count: 0 },
  { label: '已拒绝', value: 'rejected', count: 0 },
  { label: '已转派', value: 'transferred', count: 0 }
])

const orderList = ref<Order[]>([])
const loading = ref(false)
const page = ref(1)
const limit = 10
const hasMore = ref(true)

// 弹窗相关
const rejectDialogVisible = ref(false)
const rejectReason = ref('')
const currentOrderId = ref<number | null>(null)

// 处理首页传递的 tab 参数
onLoad((options) => {
  if (options.tab) {
    currentTab.value = options.tab
  }
})

const loadMoreStatus = computed(() => {
  if (loading.value) return 'loading'
  if (!hasMore.value) return 'noMore'
  return 'loadmore'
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

// 根据关键词和标签过滤
const getFilteredList = () => {
  let filtered = allOrders.value

  // 按状态过滤
  if (currentTab.value !== 'all') {
    filtered = filtered.filter(o => o.status === currentTab.value)
  }

  // 按关键词搜索（标题或客户名称）
  if (searchKeyword.value && searchKeyword.value.trim()) {
    const keyword = searchKeyword.value.trim().toLowerCase()
    filtered = filtered.filter(o => {
      const titleMatch = o.title && o.title.toLowerCase().includes(keyword)
      const customerMatch = o.customer_name && o.customer_name.toLowerCase().includes(keyword)
      return titleMatch || customerMatch
    })
  }

  return filtered
}

// 搜索关键词变化
const handleSearch = () => {
  page.value = 1
  orderList.value = []
  hasMore.value = true
  const filteredList = getFilteredList()
  orderList.value = filteredList.slice(0, page.value * limit)
}

// 清空搜索
const handleSearchClear = () => {
  searchKeyword.value = ''
  handleSearch()
}

// 切换标签
const handleTabChange = (value: string) => {
  currentTab.value = value
  page.value = 1
  orderList.value = []
  hasMore.value = true
  // 切换标签时只重新过滤显示，不重新获取数据
  const filteredList = getFilteredList()
  orderList.value = filteredList.slice(0, page.value * limit)
}

// 全部工单数据（用于计算各状态数量）
const allOrders = ref<Order[]>([])

// 加载工单列表
const loadOrderList = async () => {
  if (loading.value) return
  if (!userInfo.value) {
    uni.reLaunch({ url: '/pages/login/index' })
    return
  }

  loading.value = true
  try {
    const params: any = {
      page: page.value,
      limit: 500  // 获取全部工单用于统计
    }

    // 始终获取全部工单，前端过滤
    const res = await getMyOrders(userInfo.value.id, params)
    const newList = res?.list || []

    if (newList.length < 500) {
      hasMore.value = false
    }

    // 更新全部工单数据
    if (page.value === 1) {
      allOrders.value = newList
    } else {
      allOrders.value = [...allOrders.value, ...newList]
    }

    // 根据当前 tab 和搜索关键词过滤显示
    const filteredList = getFilteredList()

    // 分页显示
    orderList.value = filteredList.slice(0, page.value * limit)

    // 更新标签计数
    updateTabCounts()
  } catch (error: any) {
    uni.showToast({ title: error.message || '加载失败', icon: 'none' })
  } finally {
    loading.value = false
  }
}

// 更新标签计数
const updateTabCounts = () => {
  tabList[0].count = allOrders.value.length
  tabList[1].count = allOrders.value.filter(o => o.status === 'pending').length
  tabList[2].count = allOrders.value.filter(o => o.status === 'processing').length
  tabList[3].count = allOrders.value.filter(o => o.status === 'completed').length
  tabList[4].count = allOrders.value.filter(o => o.status === 'rejected').length
  tabList[5].count = allOrders.value.filter(o => o.status === 'transferred').length
}

// 显示接单确认框
const showAcceptConfirm = (id: number) => {
  currentOrderId.value = id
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

// 显示拒绝确认框
const showRejectConfirm = (id: number) => {
  currentOrderId.value = id
  rejectReason.value = ''
  rejectDialogVisible.value = true
}

// 接单
const handleAccept = async () => {
  if (!currentOrderId.value) return

  try {
    uni.showLoading({ title: '接单中...' })
    await acceptOrder(currentOrderId.value)
    uni.hideLoading()
    uni.showToast({ title: '接单成功', icon: 'success' })
    loadOrderList()
  } catch (error: any) {
    uni.hideLoading()
    uni.showToast({ title: error.message || '接单失败', icon: 'none' })
  }
}

// 拒绝接单
const handleReject = async () => {
  if (!currentOrderId.value) return

  if (!rejectReason.value || !rejectReason.value.trim()) {
    uni.showToast({ title: '请输入拒绝原因', icon: 'none' })
    return
  }

  try {
    uni.showLoading({ title: '提交中...' })
    await rejectOrder(currentOrderId.value, rejectReason.value.trim())
    uni.hideLoading()
    uni.showToast({ title: '拒绝成功', icon: 'success' })
    rejectDialogVisible.value = false
    loadOrderList()
  } catch (error: any) {
    uni.hideLoading()
    uni.showToast({ title: error.message || '拒绝失败', icon: 'none' })
  }
}

// 跳转到详情页
const goToDetail = (id: number) => {
  uni.navigateTo({ url: `/pages/order-detail/index?id=${id}` })
}

// 刷新状态
const refreshing = ref(false)

// 下拉刷新（scroll-view refresher）
const onRefresh = () => {
  refreshing.value = true
  page.value = 1
  orderList.value = []
  hasMore.value = true
  loadOrderList().then(() => {
    refreshing.value = false
  })
}

// 上拉加载更多（scroll-view scrolltolower）
const onReachBottom = () => {
  if (hasMore.value && !loading.value) {
    page.value++
    loadOrderList()
  }
}

// 处理首页传递的 tab 参数
let hasLoaded = false

// 页面显示时刷新列表（从详情页返回时自动刷新）
onShow(() => {
  const switchTab = uni.getStorageSync('switchTab')
  if (switchTab && ['pending', 'completed'].includes(switchTab)) {
    currentTab.value = switchTab
    uni.removeStorageSync('switchTab')
    console.log('从首页切换 tab:', switchTab)
  }

  // 每次页面显示时都刷新列表（从详情页返回时刷新）
  if (userInfo.value) {
    page.value = 1
    orderList.value = []
    hasMore.value = true
    loadOrderList()
  }
})

onMounted(() => {
  if (userInfo.value && !hasLoaded) {
    hasLoaded = true
    loadOrderList()
  }
})
</script>

<style lang="scss" scoped>
.order-list-page {
  min-height: 100vh;
  background: #f5f5f5;
  display: flex;
  flex-direction: column;
}

.search-bar {
  padding: 12px;
  background: #fff;
  border-bottom: 1px solid #eee;
  flex-shrink: 0;
}

.filter-bar {
  background: #fff;
  border-bottom: 1px solid #eee;
  flex-shrink: 0;
}

.tab-scroll {
  white-space: nowrap;
}

.tab-item {
  display: inline-flex;
  align-items: center;
  padding: 14px 20px;
  font-size: 15px;
  color: #666;
  position: relative;
  transition: all 0.3s;

  &.active {
    color: #409EFF;
    font-weight: 500;

    &::after {
      content: '';
      position: absolute;
      bottom: 0;
      left: 50%;
      transform: translateX(-50%);
      width: 30px;
      height: 3px;
      background: #409EFF;
      border-radius: 2px;
    }
  }
}

.badge {
  margin-left: 6px;
  background: #f56c6c;
  color: #fff;
  font-size: 10px;
  padding: 2px 6px;
  border-radius: 10px;
  min-width: 16px;
  text-align: center;
}

.order-list-scroll {
  flex: 1;
  height: 0;
  padding: 12px;
  box-sizing: border-box;
}

.loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 60px 0;
}

.loading-text {
  margin-top: 16px;
  color: #999;
  font-size: 14px;
}

.empty {
  padding: 100px 0;
}

.order-card {
  width: 100%;
  box-sizing: border-box;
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
  margin-bottom: 12px;
}

.order-no {
  font-size: 12px;
  color: #999;
}

.card-title {
  font-size: 16px;
  font-weight: 500;
  color: #333;
  margin-bottom: 8px;
}

.card-desc {
  font-size: 14px;
  color: #666;
  margin-bottom: 12px;
  line-height: 1.6;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.card-info {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  margin-bottom: 12px;
}

.info-item {
  display: flex;
  align-items: center;
  gap: 4px;
}

.info-text {
  font-size: 12px;
  color: #999;
}

.card-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 12px;
  border-top: 1px solid #f0f0f0;
}

.contact-info {
  flex: 1;
}

.contact-text {
  font-size: 12px;
  color: #666;
}

.action-bar {
  display: flex;
  gap: 10px;
  margin-top: 14px;
  padding-top: 14px;
  border-top: 1px solid #f0f0f0;
}

.action-btn {
  flex: 1;
  height: 38px;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f5f5f5;
  color: #666;

  &.detail {
    background: #e8f3ff;
    color: #409EFF;
  }

  &.primary {
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: #fff;
  }

  &.default {
    background: #f5f5f5;
    color: #666;
  }
}

.load-more {
  padding: 16px 0;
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
</style>
