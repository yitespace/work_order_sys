import request from '@/utils/request'

// 更新我的个人信息
export function updateMyProfile(data: {
  name?: string
  phone?: string
  avatar?: string
  skill_tags?: string
}) {
  return request.put('/engineers/me', data)
}
