import request from '@/utils/request'

export interface Schedule {
  id: number
  engineer_id: number
  shift_date: string
  shift_type: 'morning' | 'afternoon' | 'night' | 'full'
  is_working: number
  created_at: string
  updated_at: string
}

// 获取我的排班
export function getMySchedule(engineerId: number) {
  return request.get<Schedule[]>(`/schedules/engineer/${engineerId}`)
}

// 保存排班
export function saveSchedule(data: {
  shift_date: string
  shift_type: 'morning' | 'afternoon' | 'night' | 'full'
  is_working: number
}) {
  return request.post('/schedules/me', data)
}
