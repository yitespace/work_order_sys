import request from '@/utils/request'
import { useUserStore } from '@/stores/user'

export interface Order {
  id: number
  order_no: string
  title: string
  description?: string
  priority: 'low' | 'medium' | 'high' | 'urgent'
  status: 'pending' | 'processing' | 'completed' | 'rejected' | 'transferred'
  customer_id?: number
  customer_name?: string
  category?: string
  engineer_id?: number
  engineer_name?: string
  role_name?: string
  location?: string
  contact_name?: string
  contact_phone?: string
  attachments?: string[]
  deadline?: string
  start_time?: string
  completed_at?: string
  created_at: string
  updated_at: string
}

export interface OrderRecord {
  id: number
  order_id: number
  user_id?: number
  user_type: 'admin' | 'engineer'
  action: string
  content: string
  attachments?: string[]
  created_at: string
  engineer_name?: string
}

export interface Engineer {
  id: number
  name: string
  role_name?: string
}

export interface OrderListParams {
  status?: string
  keyword?: string
  page?: number
  limit?: number
}

// 获取工单列表
export function getOrderList(params?: OrderListParams) {
  return request.get<Order[]>('/orders', params)
}

// 获取工单详情
export function getOrderDetail(id: number) {
  return request.get<Order & { records: OrderRecord[] }>(`/orders/${id}`)
}

// 接单
export function acceptOrder(id: number) {
  const userStore = useUserStore()
  const engineerId = userStore.userInfo?.id
  return request.put(`/orders/${id}/accept`, { engineer_id: engineerId })
}

// 完成工单
export function completeOrder(id: number, content?: string) {
  return request.put(`/orders/${id}/status`, { status: 'completed', content })
}

// 添加处理记录
export function addOrderRecord(id: number, action: string, content: string, attachments?: string[]) {
  return request.post(`/orders/${id}/records`, { action, content, attachments })
}

// 获取我的工单（已分配的）- 根据工程师 ID 获取
export function getMyOrders(engineerId: number, params?: OrderListParams) {
  return request.get<Order[]>(`/engineer/${engineerId}/orders`, { params })
}

// 拒绝接单
export function rejectOrder(id: number, reason: string) {
  return request.put(`/orders/${id}/reject`, { reason })
}

// 转派工单给新工程师
export function transferOrder(id: number, newEngineerId: number, reason?: string) {
  return request.put(`/orders/${id}/transfer`, {
    new_engineer_id: newEngineerId,
    reason
  })
}

// 获取可用工程师列表
export function getAvailableEngineers() {
  return request.get<Engineer[]>('/engineers/available')
}
