<template>
  <div class="engineer-role">
    <!-- 工程师角色配置 -->
    <el-card shadow="never">
      <template #header>
        <div class="card-header">
          <span class="card-title">工程师角色配置</span>
          <el-button type="primary" @click="showAddRoleDialog">
            <el-icon><Plus /></el-icon>
            新建角色
          </el-button>
        </div>
      </template>

      <el-alert
        title="配置说明"
        type="info"
        :closable="false"
        style="margin-bottom: 20px"
      >
        <template #default>
          <p>为工程师分配系统角色和菜单权限。工程师可以拥有以下角色：</p>
          <ul style="margin: 8px 0 0 20px; padding: 0;">
            <li><strong>超级管理员</strong>：拥有系统全部权限</li>
            <li><strong>普通操作员</strong>：拥有基础操作权限（工作台、工单管理）</li>
          </ul>
        </template>
      </el-alert>

      <!-- 角色列表 -->
      <el-table :data="roleList" style="width: 100%" v-loading="loading">
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="name" label="角色名称" width="200" />
        <el-table-column prop="code" label="角色编码" width="150" />
        <el-table-column prop="description" label="角色描述" min-width="200" />
        <el-table-column label="操作" width="220" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" text size="small" @click="showEditRoleDialog(row)">
              编辑
            </el-button>
            <el-button type="danger" text size="small" @click="handleDeleteRole(row)" :disabled="row.code === 'admin'">
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <el-divider />

      <!-- 工程师列表 -->
      <h3 class="section-title">工程师角色分配</h3>
      <el-table :data="engineerList" style="width: 100%" v-loading="loading">
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="name" label="姓名" width="120" />
        <el-table-column prop="phone" label="手机号" width="150" />
        <el-table-column prop="skill_tags" label="技能标签" min-width="150">
          <template #default="{ row }">
            <el-tag
              v-for="(tag, index) in parseSkillTags(row.skill_tags)"
              :key="index"
              size="small"
              style="margin-right: 6px; margin-bottom: 6px"
            >
              {{ tag }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="role" label="当前角色" width="150">
          <template #default="{ row }">
            <el-tag :type="getRowRoleType(row.role)">
              {{ getRowRoleLabel(row.role) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="80">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'danger'">
              {{ row.status === 1 ? '启用' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" text size="small" @click="showPermissionDialog(row)">
              配置权限
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 新增/编辑角色对话框 -->
    <el-dialog
      v-model="roleDialogVisible"
      :title="isEditRole ? '编辑角色' : '新建角色'"
      width="500px"
      @close="resetRoleForm"
    >
      <el-form
        ref="roleFormRef"
        :model="roleForm"
        :rules="roleRules"
        label-width="100px"
      >
        <el-form-item label="角色名称" prop="name">
          <el-input
            v-model="roleForm.name"
            placeholder="请输入角色名称"
          />
        </el-form-item>
        <el-form-item label="角色编码" prop="code">
          <el-input
            v-model="roleForm.code"
            placeholder="请输入角色编码（英文）"
            :disabled="isEditRole"
          />
        </el-form-item>
        <el-form-item label="角色描述" prop="description">
          <el-input
            v-model="roleForm.description"
            type="textarea"
            :rows="3"
            placeholder="请输入角色描述"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="roleDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleRoleSubmit" :loading="submitting">
          确定
        </el-button>
      </template>
    </el-dialog>

    <!-- 权限配置对话框 -->
    <el-dialog
      v-model="permissionDialogVisible"
      title="配置工程师权限"
      width="600px"
    >
      <el-alert
        title="提示信息"
        type="info"
        :closable="false"
        style="margin-bottom: 20px"
      >
        当前正在配置工程师：<strong>{{ selectedEngineer?.name }}</strong> 的权限
      </el-alert>

      <el-form label-width="100px">
        <el-form-item label="系统角色">
          <el-select v-model="selectedRole" placeholder="请选择角色" style="width: 100%">
            <el-option label="超级管理员" value="admin" />
            <el-option label="普通操作员" value="operator" />
          </el-select>
        </el-form-item>

        <el-form-item label="菜单权限">
          <el-checkbox-group v-model="selectedMenus">
            <div
              v-for="menu in menuList"
              :key="menu.id"
              class="menu-item"
            >
              <el-checkbox :label="menu.id" :disabled="selectedRole === 'admin'">
                <el-icon :size="18"><component :is="menu.icon" /></el-icon>
                <span>{{ menu.name }}</span>
                <span class="menu-path">{{ menu.path }}</span>
              </el-checkbox>
            </div>
          </el-checkbox-group>
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="permissionDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSavePermission" :loading="submitting">
          保存
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import {
  getEngineerList,
  getMenuList,
  assignRoleToEngineer,
  getRoleList,
  createRole,
  updateRole,
  deleteRole,
  type Engineer,
  type Menu,
  type Role
} from '@/api/auth'

const loading = ref(false)
const permissionDialogVisible = ref(false)
const roleDialogVisible = ref(false)
const submitting = ref(false)
const isEditRole = ref(false)
const selectedEngineer = ref<Engineer | null>(null)

const engineerList = ref<Engineer[]>([])
const roleList = ref<Role[]>([])
const menuList = ref<Menu[]>([])
const selectedRole = ref<string>('operator')
const selectedMenus = ref<string[]>([])

const roleForm = reactive({
  id: '',
  name: '',
  code: '',
  description: ''
})

const roleFormRef = ref<FormInstance>()

const roleRules: FormRules = {
  name: [
    { required: true, message: '请输入角色名称', trigger: 'blur' }
  ],
  code: [
    { required: true, message: '请输入角色编码', trigger: 'blur' },
    { pattern: /^[a-z_]+$/, message: '角色编码只能包含小写字母和下划线', trigger: 'blur' }
  ]
}

// 解析技能标签
const parseSkillTags = (tags?: string) => {
  if (!tags) return []
  return tags.split(',').filter(t => t.trim())
}

// 获取角色类型
const getRowRoleType = (role?: string) => {
  if (role === 'admin') return 'danger'
  if (role === 'operator') return ''
  return 'info'
}

// 获取角色标签
const getRowRoleLabel = (role?: string) => {
  if (role === 'admin') return '超级管理员'
  if (role === 'operator') return '普通操作员'
  return '未分配'
}

// 加载工程师列表
const loadEngineerList = async () => {
  loading.value = true
  try {
    const res = await getEngineerList({
      page: 1,
      limit: 100
    })
    engineerList.value = res.list || []
  } catch (error) {
    console.error('加载工程师列表失败:', error)
  } finally {
    loading.value = false
  }
}

// 加载角色列表
const loadRoleList = async () => {
  loading.value = true
  try {
    const res = await getRoleList()
    roleList.value = res || []
  } catch (error) {
    console.error('加载角色列表失败:', error)
  } finally {
    loading.value = false
  }
}

// 加载菜单列表
const loadMenuList = async () => {
  try {
    const res = await getMenuList()
    menuList.value = res || []
  } catch (error) {
    console.error('加载菜单列表失败:', error)
  }
}

const showAddRoleDialog = () => {
  isEditRole.value = false
  roleDialogVisible.value = true
}

const showEditRoleDialog = (row: Role) => {
  if (row.code === 'admin') {
    ElMessage.warning('超级管理员角色不可编辑')
    return
  }
  isEditRole.value = true
  roleForm.id = row.id
  roleForm.name = row.name
  roleForm.code = row.code
  roleForm.description = row.description || ''
  roleDialogVisible.value = true
}

const resetRoleForm = () => {
  roleForm.id = ''
  roleForm.name = ''
  roleForm.code = ''
  roleForm.description = ''
  roleFormRef.value?.resetFields()
}

const handleRoleSubmit = async () => {
  if (!roleFormRef.value) return

  await roleFormRef.value.validate(async (valid) => {
    if (!valid) return

    submitting.value = true
    try {
      if (isEditRole.value) {
        await updateRole(roleForm.id, {
          name: roleForm.name,
          description: roleForm.description
        })
        ElMessage.success('修改成功')
      } else {
        await createRole({
          name: roleForm.name,
          code: roleForm.code,
          description: roleForm.description,
          menus: []
        })
        ElMessage.success('创建成功')
      }
      roleDialogVisible.value = false
      loadRoleList()
    } catch (error: any) {
      ElMessage.error(error.message || '操作失败')
    } finally {
      submitting.value = false
    }
  })
}

const handleDeleteRole = (row: Role) => {
  if (row.code === 'admin') {
    ElMessage.warning('不允许删除超级管理员角色')
    return
  }
  ElMessageBox.confirm('确定要删除该角色吗？', '警告', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    try {
      await deleteRole(row.id)
      ElMessage.success('删除成功')
      loadRoleList()
    } catch (error: any) {
      ElMessage.error(error.message || '操作失败')
    }
  }).catch(() => {})
}

const showPermissionDialog = (row: Engineer) => {
  selectedEngineer.value = row
  selectedRole.value = row.role || 'operator'
  // 根据角色设置默认菜单权限
  if (selectedRole.value === 'admin') {
    selectedMenus.value = menuList.value.map(m => m.id)
  } else {
    selectedMenus.value = ['dashboard', 'orders']
  }
  permissionDialogVisible.value = true
}

const handleSavePermission = async () => {
  if (!selectedEngineer.value) return

  submitting.value = true
  try {
    // 保存角色
    await assignRoleToEngineer(selectedEngineer.value.id, selectedRole.value)
    // 这里可以扩展保存菜单权限的逻辑
    ElMessage.success('权限配置成功')
    permissionDialogVisible.value = false
    loadEngineerList()
  } catch (error: any) {
    ElMessage.error(error.message || '操作失败')
  } finally {
    submitting.value = false
  }
}

onMounted(() => {
  loadEngineerList()
  loadRoleList()
  loadMenuList()
})
</script>

<style scoped>
.engineer-role {
  padding: 0;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-title {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}

.section-title {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  margin: 20px 0 16px;
}

.menu-item {
  display: flex;
  align-items: center;
  padding: 12px 16px;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  margin-bottom: 12px;
  transition: all 0.2s;
}

.menu-item:hover {
  border-color: #409EFF;
  background-color: #f5f7fa;
}

.menu-item :deep(.el-checkbox) {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 8px;
}

.menu-item :deep(.el-checkbox__label) {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
}

.menu-path {
  margin-left: auto;
  font-size: 12px;
  color: #909399;
}

:deep(.el-table th) {
  background-color: #f5f7fa;
  color: #606266;
  font-weight: 600;
}
</style>
