import { post, get, put, del } from '@/utils/request'

export interface Schedule {
  id: number
  engineer_id: number
  engineer_name?: string
  engineer_phone?: string
  shift_date: string
  shift_type: 'morning' | 'afternoon' | 'night' | 'full'
  is_working: number
  created_at: string
  updated_at: string
}

export interface ScheduleListParams {
  engineer_id?: number
  start_date?: string
  end_date?: string
  page?: number
  limit?: number
}

export interface ScheduleCreateParams {
  engineer_id: number
  shift_date: string
  shift_type?: 'morning' | 'afternoon' | 'night' | 'full'
  is_working?: number
}

export interface BatchScheduleCreateParams {
  engineer_id: number
  schedules: Array<{
    shift_date: string
    shift_type?: 'morning' | 'afternoon' | 'night' | 'full'
    is_working?: number
  }>
}

// 获取排班列表
export function getScheduleList(params?: ScheduleListParams) {
  return get<{ list: Schedule[]; total: number }>('/schedules', params).then(res => res.data)
}

// 获取排班详情
export function getScheduleDetail(id: number) {
  return get<Schedule>(`/schedules/${id}`)
}

// 创建排班
export function createSchedule(data: ScheduleCreateParams) {
  return post('/schedules', data)
}

// 批量创建排班
export function batchCreateSchedule(data: BatchScheduleCreateParams) {
  return post('/schedules/batch', data)
}

// 更新排班
export function updateSchedule(id: number, data: Partial<Schedule>) {
  return put(`/schedules/${id}`, data)
}

// 删除排班
export function deleteSchedule(id: number) {
  return del(`/schedules/${id}`)
}

// 批量删除排班
export function batchDeleteSchedule(ids: number[]) {
  return post('/schedules/batch-delete', { ids })
}

// 获取可用日期
export function getAvailableDates(engineer_id: number, month: string) {
  return get<{ data: Array<{ shift_date: string; shift_type: string; is_working: number }> }>(
    '/schedules/available-dates',
    { engineer_id, month }
  ).then(res => res.data)
}

// 班次类型标签
export const shiftTypeLabels: Record<string, string> = {
  morning: '早班',
  afternoon: '午班',
  night: '晚班',
  full: '全天班'
}

// 班次类型标签颜色
export const shiftTypeColors: Record<string, string> = {
  morning: 'success',
  afternoon: 'warning',
  night: '',
  full: 'danger'
}
