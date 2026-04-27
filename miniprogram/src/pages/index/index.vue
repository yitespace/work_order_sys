<template>
  <view class="order-list-page">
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
    <view class="order-list">
      <view v-if="loading" class="loading">
        <u-loading mode="circle" size="40"></u-loading>
        <text class="loading-text">加载中...</text>
      </view>

      <view v-else-if="orderList.length === 0" class="empty">
        <u-empty mode="order" text="暂无工单"></u-empty>
      </view>

      <view v-else class="order-card" v-for="order in orderList" :key="order.id" @click="goToDetail(order.id)">
        <view class="card-header">
          <text class="order-no">{{ order.order_no }}</text>
          <u-tag :type="getPriorityType(order.priority)" size="mini" shape="circle">
            {{ getPriorityLabel(order.priority) }}
          </u-tag>
        </view>

        <view class="card-title">{{ order.title }}</view>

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
          <u-tag :type="getStatusType(order.status)" size="small">
            {{ getStatusLabel(order.status) }}
          </u-tag>
        </view>

        <view v-if="order.status === 'assigned' && order.engineer_id === userInfo?.id" class="action-btns">
          <button class="action-btn primary" @click.stop="handleAccept(order.id)">接单</button>
        </view>
      </view>
    </view>

    <!-- 加载更多 -->
    <view v-if="orderList.length > 0 && !loading && hasMore" class="load-more">
      <u-loadmore :status="loadMoreStatus"></u-loadmore>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { onPullDownRefresh, onReachBottom } from '@dcloudio/uni-app'
import { useUserStore, type UserInfo } from '@/stores/user'
import { getOrderList, getMyOrders, type Order } from '@/api/order'

const userStore = useUserStore()
const userInfo = computed(() => userStore.userInfo)

const currentTab = ref<string>('all')

const tabList = reactive([
  { label: '全部', value: 'all', count: 0 },
  { label: '待接单', value: 'pending', count: 0 },
  { label: '已派单', value: 'assigned', count: 0 },
  { label: '处理中', value: 'processing', count: 0 },
  { label: '已完成', value: 'completed', count: 0 }
])

const orderList = ref<Order[]>([])
const loading = ref(false)
const page = ref(1)
const limit = 10
const hasMore = ref(true)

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

// 切换标签
const handleTabChange = (value: string) => {
  currentTab.value = value
  page.value = 1
  orderList.value = []
  hasMore.value = true
  loadOrderList()
}

// 加载工单列表
const loadOrderList = async () => {
  if (loading.value) return

  loading.value = true
  try {
    const params: any = {
      page: page.value,
      limit
    }

    // 如果是"已派单"，只加载分配给当前用户的工单
    if (currentTab.value === 'assigned') {
      params.engineer_id = userInfo.value?.id
    }

    // 其他状态筛选
    if (currentTab.value !== 'all') {
      params.status = currentTab.value
    }

    const res = await getOrderList(params)
    const newList = Array.isArray(res) ? res : (res.list || [])

    if (newList.length < limit) {
      hasMore.value = false
    }

    orderList.value = page.value === 1 ? newList : [...orderList.value, ...newList]

    // 更新标签计数
    updateTabCounts(res)
  } catch (error: any) {
    uni.showToast({ title: error.message || '加载失败', icon: 'none' })
  } finally {
    loading.value = false
  }
}

// 更新标签计数
const updateTabCounts = (allOrders: Order[]) => {
  const orders = Array.isArray(allOrders) ? allOrders : (allOrders as any).list || []
  tabList[1].count = orders.filter((o: Order) => o.status === 'pending').length
  tabList[2].count = orders.filter((o: Order) => o.status === 'assigned').length
  tabList[3].count = orders.filter((o: Order) => o.status === 'processing').length
  tabList[4].count = orders.filter((o: Order) => o.status === 'completed').length
}

// 接单
const handleAccept = async (id: number) => {
  try {
    uni.showLoading({ title: '接单中...' })
    const { acceptOrder } = await import('@/api/order')
    await acceptOrder(id)
    uni.hideLoading()
    uni.showToast({ title: '接单成功', icon: 'success' })
    loadOrderList()
  } catch (error: any) {
    uni.hideLoading()
    uni.showToast({ title: error.message || '接单失败', icon: 'none' })
  }
}

// 跳转到详情页
const goToDetail = (id: number) => {
  uni.navigateTo({ url: `/pages/order-detail/index?id=${id}` })
}

// 下拉刷新
onPullDownRefresh(() => {
  page.value = 1
  orderList.value = []
  hasMore.value = true
  loadOrderList().then(() => {
    uni.stopPullDownRefresh()
  })
})

// 上拉加载更多
onReachBottom(() => {
  if (hasMore.value) {
    page.value++
    loadOrderList()
  }
})

onMounted(() => {
  loadOrderList()
})
</script>

<style lang="scss" scoped>
.order-list-page {
  min-height: 100vh;
  background: #f5f5f5;
}

.filter-bar {
  background: #fff;
  border-bottom: 1px solid #eee;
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

.order-list {
  padding: 12px;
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
  background: #fff;
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 12px;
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

.action-btns {
  margin-top: 12px;
  display: flex;
  gap: 12px;
}

.action-btn {
  flex: 1;
  height: 36px;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  display: flex;
  align-items: center;
  justify-content: center;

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
</style>
