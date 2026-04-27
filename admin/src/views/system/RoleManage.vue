<template>
  <div class="role-manage">
    <!-- 角色列表 -->
    <el-card shadow="never">
      <template #header>
        <div class="card-header">
          <span class="card-title">角色管理</span>
          <el-button type="primary" @click="showAddDialog">
            <el-icon><Plus /></el-icon>
            新增角色
          </el-button>
        </div>
      </template>

      <el-table :data="roleList" style="width: 100%" v-loading="loading">
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="name" label="角色名称" width="200" />
        <el-table-column prop="code" label="角色编码" width="150" />
        <el-table-column prop="description" label="角色描述" min-width="200" />
        <el-table-column label="拥有权限" min-width="200">
          <template #default="{ row }">
            <el-tag
              v-for="menuId in row.menus"
              :key="menuId"
              size="small"
              style="margin-right: 6px; margin-bottom: 6px"
            >
              {{ getMenuName(menuId) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="220" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" text size="small" @click="showEditDialog(row)">
              编辑
            </el-button>
            <el-button type="warning" text size="small" @click="showPermissionDialog(row)">
              权限配置
            </el-button>
            <el-button
              type="danger"
              text
              size="small"
              @click="handleDelete(row)"
              :disabled="row.code === 'admin'"
            >
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 新增/编辑角色对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="isEdit ? '编辑角色' : '新增角色'"
      width="500px"
      @close="resetForm"
    >
      <el-form
        ref="formRef"
        :model="formData"
        :rules="formRules"
        label-width="100px"
      >
        <el-form-item label="角色名称" prop="name">
          <el-input
            v-model="formData.name"
            placeholder="请输入角色名称"
          />
        </el-form-item>
        <el-form-item label="角色编码" prop="code">
          <el-input
            v-model="formData.code"
            placeholder="请输入角色编码（英文）"
            :disabled="isEdit"
          />
        </el-form-item>
        <el-form-item label="角色描述" prop="description">
          <el-input
            v-model="formData.description"
            type="textarea"
            :rows="3"
            placeholder="请输入角色描述"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit" :loading="submitting">
          确定
        </el-button>
      </template>
    </el-dialog>

    <!-- 权限配置对话框 -->
    <el-dialog
      v-model="permissionDialogVisible"
      title="配置菜单权限"
      width="600px"
    >
      <el-alert
        title="提示"
        type="info"
        :closable="false"
        style="margin-bottom: 20px"
      >
        当前正在配置角色：<strong>{{ selectedRole?.name }}</strong> 的菜单权限
      </el-alert>
      <el-form>
        <el-checkbox-group v-model="selectedMenus">
          <div
            v-for="menu in menuList"
            :key="menu.id"
            class="menu-item"
          >
            <el-checkbox :label="menu.id" :disabled="selectedRole?.code === 'admin'">
              <el-icon :size="18"><component :is="menu.icon" /></el-icon>
              <span>{{ menu.name }}</span>
              <span class="menu-path">{{ menu.path }}</span>
            </el-checkbox>
          </div>
        </el-checkbox-group>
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
  getRoleList,
  getMenuList,
  saveRoleMenus,
  createRole,
  updateRole,
  deleteRole,
  type Role,
  type Menu
} from '@/api/auth'

const loading = ref(false)
const dialogVisible = ref(false)
const permissionDialogVisible = ref(false)
const isEdit = ref(false)
const submitting = ref(false)
const selectedRole = ref<Role | null>(null)

const roleList = ref<Role[]>([])
const menuList = ref<Menu[]>([])
const selectedMenus = ref<string[]>([])

const formData = reactive({
  id: '',
  name: '',
  code: '',
  description: ''
})

const formRef = ref<FormInstance>()

const formRules: FormRules = {
  name: [
    { required: true, message: '请输入角色名称', trigger: 'blur' }
  ],
  code: [
    { required: true, message: '请输入角色编码', trigger: 'blur' },
    { pattern: /^[a-z_]+$/, message: '角色编码只能包含小写字母和下划线', trigger: 'blur' }
  ]
}

// 获取菜单名称
const getMenuName = (menuId: string) => {
  const menu = menuList.value.find((m: Menu) => m.id === menuId)
  return menu ? menu.name : menuId
}

// 加载角色列表
const loadRoleList = async () => {
  loading.value = true
  try {
    const res = await getRoleList()
    roleList.value = Array.isArray(res) ? res : []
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
    menuList.value = Array.isArray(res) ? res : []
  } catch (error) {
    console.error('加载菜单列表失败:', error)
  }
}

const showAddDialog = () => {
  isEdit.value = false
  dialogVisible.value = true
}

const showEditDialog = (row: Role) => {
  if (row.code === 'admin') {
    ElMessage.warning('超级管理员角色不可编辑')
    return
  }
  isEdit.value = true
  selectedRole.value = row
  formData.id = row.id
  formData.name = row.name
  formData.code = row.code
  formData.description = row.description || ''
  dialogVisible.value = true
}

const resetForm = () => {
  formData.id = ''
  formData.name = ''
  formData.code = ''
  formData.description = ''
  selectedRole.value = null
  formRef.value?.resetFields()
}

const handleSubmit = async () => {
  if (!formRef.value) return

  await formRef.value.validate(async (valid) => {
    if (!valid) return

    submitting.value = true
    try {
      if (isEdit.value) {
        await updateRole(formData.id, {
          name: formData.name,
          description: formData.description
        })
        ElMessage.success('修改成功')
      } else {
        await createRole({
          name: formData.name,
          code: formData.code,
          description: formData.description,
          menus: []
        })
        ElMessage.success('创建成功')
      }
      dialogVisible.value = false
      loadRoleList()
    } catch (error: any) {
      ElMessage.error(error.message || '操作失败')
    } finally {
      submitting.value = false
    }
  })
}

const showPermissionDialog = (row: Role) => {
  selectedRole.value = row
  selectedMenus.value = [...row.menus]
  permissionDialogVisible.value = true
}

const handleSavePermission = async () => {
  if (!selectedRole.value) return

  submitting.value = true
  try {
    await saveRoleMenus(selectedRole.value.id, selectedMenus.value)
    ElMessage.success('权限配置成功')
    permissionDialogVisible.value = false
    loadRoleList()
  } catch (error: any) {
    ElMessage.error(error.message || '操作失败')
  } finally {
    submitting.value = false
  }
}

const handleDelete = (row: Role) => {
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

onMounted(() => {
  loadRoleList()
  loadMenuList()
})
</script>

<style scoped>
.role-manage {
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
