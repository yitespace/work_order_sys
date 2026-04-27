import { get } from '@/utils/request'

export interface OrderStats {
  total: number
  status: Record<string, number>
  priority: Record<string, number>
  engineer: Array<{
    engineer_name: string
    count: number
  }>
  onTimeRate: number
  avgCompletionHours: number
}

export interface TrendStats {
  created: Array<{
    date: string
    count: number
  }>
  completed: Array<{
    date: string
    count: number
  }>
}

export interface EngineerWorkload {
  id: number
  engineer_name: string
  role_name?: string
  total_count: number
  completed_count: number
  pending_count: number
  avg_hours: number
}

export interface CategoryStats {
  category: string
  count: number
}

export interface StatsParams {
  start_date?: string
  end_date?: string
  type?: 'day' | 'week' | 'month'
}

// 获取工单统计数据
export function getOrderStats(params?: StatsParams) {
  return get<OrderStats>('/stats/order', { params })
}

// 获取趋势数据
export function getTrendStats(params?: StatsParams) {
  return get<TrendStats>('/stats/trend', { params })
}

// 获取工程师工作量统计
export function getEngineerWorkload(params?: StatsParams) {
  return get<EngineerWorkload[]>('/stats/engineer', { params })
}

// 获取分类统计
export function getCategoryStats(params?: StatsParams) {
  return get<CategoryStats[]>('/stats/category', { params })
}
