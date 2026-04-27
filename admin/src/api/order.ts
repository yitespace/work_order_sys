import { post, get, put, del } from '@/utils/request'

export interface Order {
  id: number
  customer_id?: number
  customer_name?: string
  order_no: string
  title: string
  description?: string
  priority: 'low' | 'medium' | 'high' | 'urgent'
  status: 'pending' | 'assigned' | 'processing' | 'completed' | 'closed' | 'rejected' | 'transferred'
  category?: string
  reporter_id?: number
  engineer_id?: number
  engineer_name?: string
  role_name?: string
  location?: string
  contact_name?: string
  contact_phone?: string
  attachments?: string[]
  start_time?: string
  deadline?: string
  completed_at?: string
  created_at: string
  updated_at: string
  records?: OrderRecord[]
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
}

export interface Engineer {
  id: number
  name: string
  phone: string
  role_name?: string
  role_level?: number
}

export interface OrderListParams {
  title?: string
  customerName?: string
  status?: string
  priority?: string
  engineer_id?: number
  page?: number
  limit?: number
}

// 获取工单列表
export function getOrderList(params?: OrderListParams) {
  return get<{ list: Order[]; total: number }>('/orders', { params })
}

// 获取工单详情
export function getOrderDetail(id: number) {
  return get<Order & { records: OrderRecord[] }>(`/orders/${id}`)
}

// 创建工单
export function createOrder(data: Partial<Order>) {
  return post('/orders', data)
}

// 更新工单
export function updateOrder(id: number, data: Partial<Order>) {
  return put(`/orders/${id}`, data)
}

// 删除工单
export function deleteOrder(id: number) {
  return del(`/orders/${id}`)
}

// 分配工单
export function assignOrder(id: number, engineer_id: number) {
  return put(`/orders/${id}/assign`, { engineer_id })
}

// 更新工单状态
export function updateOrderStatus(id: number, status: string, content?: string) {
  return put(`/orders/${id}/status`, { status, content })
}

// 添加处理记录
export function addOrderRecord(id: number, action: string, content: string, attachments?: string[]) {
  return post(`/orders/${id}/records`, { action, content, attachments })
}

// 获取可用工程师列表
export function getAvailableEngineers() {
  return get<Engineer[]>('/engineers/available')
}
