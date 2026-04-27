import { post, get, put, del } from '@/utils/request'

export interface LoginParams {
  username: string
  password: string
}

export interface LoginResponse {
  token: string
  user: {
    id: number
    username: string
    realName: string
    role: string
    avatar?: string
  }
}

export interface UserInfo {
  id: number
  username: string
  realName: string
  role: string
  avatar?: string
  phone?: string
  email?: string
}

// 登录
export function login(data: LoginParams) {
  return post<LoginResponse>('/login', data)
}

// 获取当前用户信息
export function getCurrentUser() {
  return get<UserInfo>('/user')
}

// ===== 用户管理 API =====
export interface User {
  id: number
  username: string
  real_name: string
  role: string
  phone?: string
  email?: string
  status: number
  created_at: string
  password?: string
}

export interface UserListParams {
  username?: string
  role?: string
  status?: number
}

// 获取用户列表
export function getUserList(params?: UserListParams) {
  return get<{ list: User[] }>('/users', { params })
}

// 获取用户详情
export function getUserDetail(id: number) {
  return get<User>(`/users/${id}`)
}

// 创建用户
export function createUser(data: Partial<User>) {
  return post('/users', data)
}

// 更新用户
export function updateUser(id: number, data: Partial<User>) {
  return put(`/users/${id}`, data)
}

// 更新用户密码
export function updateUserPassword(id: number, password: string) {
  return put(`/users/${id}/password`, { password })
}

// 删除用户
export function deleteUser(id: number) {
  return del(`/users/${id}`)
}

// ===== 角色管理 API =====
export interface Role {
  id: string
  name: string
  code: string
  description?: string
  menus: string[]
}

export interface Menu {
  id: string
  name: string
  icon: string
  path: string
}

// 获取角色列表
export function getRoleList() {
  return get<Role[]>('/roles')
}

// 获取菜单列表
export function getMenuList() {
  return get<Menu[]>('/menus')
}

// 获取角色详情
export function getRoleDetail(id: string) {
  return get<Role>(`/roles/${id}`)
}

// 保存角色权限
export function saveRoleMenus(id: string, menus: string[]) {
  return put(`/roles/${id}/menus`, { menus })
}

// 创建角色
export function createRole(data: Partial<Role>) {
  return post('/roles', data)
}

// 更新角色
export function updateRole(id: string, data: Partial<Role>) {
  return put(`/roles/${id}`, data)
}

// 删除角色
export function deleteRole(id: string) {
  return del(`/roles/${id}`)
}

// ===== 工程师管理 API =====
export interface Engineer {
  id: number
  name: string
  username?: string
  phone: string
  wechat_openid?: string
  user_id?: number
  role_id?: number
  role_name?: string
  role_code?: string
  status: number
  skill_tags?: string
  created_at: string
  updated_at: string
  password?: string
}

export interface EngineerRole {
  id: number
  name: string
  code: string
  description?: string
  level?: number
  status?: number
}

export interface EngineerListParams {
  name?: string
  phone?: string
  role_id?: number
  status?: number
  page?: number
  limit?: number
}

// 获取工程师列表
export function getEngineerList(params?: EngineerListParams) {
  return get<{ list: Engineer[]; total: number }>('/engineers', { params })
}

// 获取工程师详情
export function getEngineerDetail(id: number) {
  return get<Engineer>(`/engineers/${id}`)
}

// 创建工程师
export function createEngineer(data: Partial<Engineer>) {
  return post('/engineers', data)
}

// 更新工程师
export function updateEngineer(id: number, data: Partial<Engineer>) {
  return put(`/engineers/${id}`, data)
}

// 删除工程师
export function deleteEngineer(id: number) {
  return del(`/engineers/${id}`)
}

// ===== 工程师角色管理 API =====
// 获取工程师角色列表
export function getEngineerRoles() {
  return get<EngineerRole[]>('/engineers/roles')
}

// 创建工程师角色
export function createEngineerRole(data: Partial<EngineerRole>) {
  return post('/engineers/roles', data)
}

// 更新工程师角色
export function updateEngineerRole(id: number, data: Partial<EngineerRole>) {
  return put(`/engineers/roles/${id}`, data)
}

// 删除工程师角色
export function deleteEngineerRole(id: number) {
  return del(`/engineers/roles/${id}`)
}
