import request from '@/utils/request'

export interface Order {
  id: number
  order_no: string
  title: string
  description?: string
  priority: 'low' | 'medium' | 'high' | 'urgent'
  status: 'pending' | 'assigned' | 'processing' | 'completed' | 'closed'
  category?: string
  engineer_id?: number
  engineer_name?: string
  role_name?: string
  location?: string
  contact_name?: string
  contact_phone?: string
  attachments?: string[]
  deadline?: string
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
  return request.put(`/orders/${id}/status`, { status: 'processing' })
}

// 完成工单
export function completeOrder(id: number, content?: string) {
  return request.put(`/orders/${id}/status`, { status: 'completed', content })
}

// 添加处理记录
export function addOrderRecord(id: number, action: string, content: string, attachments?: string[]) {
  return request.post(`/orders/${id}/records`, { action, content, attachments })
}

// 获取我的工单（已分配的）
export function getMyOrders(params?: OrderListParams) {
  return request.get<Order[]>('/engineer/orders', params)
}
