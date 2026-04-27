<template>
  <div class="account-manage">
    <!-- 用户列表 -->
    <el-card shadow="never">
      <template #header>
        <div class="card-header">
          <span class="card-title">账号管理</span>
          <el-button type="primary" @click="showAddDialog">
            <el-icon><Plus /></el-icon>
            新增账号
          </el-button>
        </div>
      </template>

      <!-- 搜索栏 -->
      <div class="search-bar">
        <el-input
          v-model="searchForm.username"
          placeholder="搜索用户名"
          style="width: 200px"
          clearable
          @clear="handleSearch"
        />
        <el-select
          v-model="searchForm.role"
          placeholder="选择角色"
          style="width: 150px"
          clearable
          @change="handleSearch"
        >
          <el-option label="超级管理员" value="admin" />
          <el-option label="普通操作员" value="operator" />
        </el-select>
        <el-select
          v-model="searchForm.status"
          placeholder="状态"
          style="width: 120px"
          clearable
          @change="handleSearch"
        >
          <el-option label="启用" :value="1" />
          <el-option label="禁用" :value="0" />
        </el-select>
        <el-button type="primary" @click="handleSearch">
          <el-icon><Search /></el-icon>
          搜索
        </el-button>
      </div>

      <!-- 用户表格 -->
      <el-table :data="userList" style="width: 100%" v-loading="loading">
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="username" label="用户名" width="150" />
        <el-table-column prop="real_name" label="真实姓名" width="120" />
        <el-table-column prop="role" label="角色" width="120">
          <template #default="{ row }">
            <el-tag :type="row.role === 'admin' ? 'danger' : ''">
              {{ row.role === 'admin' ? '超级管理员' : '普通操作员' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="phone" label="手机号" width="150" />
        <el-table-column prop="email" label="邮箱" min-width="180" />
        <el-table-column prop="status" label="状态" width="80">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'danger'">
              {{ row.status === 1 ? '启用' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="创建时间" width="180" />
        <el-table-column label="操作" width="220" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" text size="small" @click="showEditDialog(row)">
              编辑
            </el-button>
            <el-button type="warning" text size="small" @click="showResetPasswordDialog(row)">
              重置密码
            </el-button>
            <el-button
              type="danger"
              text
              size="small"
              @click="handleDelete(row)"
              :disabled="row.username === 'admin'"
            >
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 新增/编辑账号对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="isEdit ? '编辑账号' : '新增账号'"
      width="500px"
      @close="resetForm"
    >
      <el-form
        ref="formRef"
        :model="formData"
        :rules="formRules"
        label-width="80px"
      >
        <el-form-item label="用户名" prop="username">
          <el-input
            v-model="formData.username"
            placeholder="请输入用户名"
            :disabled="isEdit"
          />
        </el-form-item>
        <el-form-item label="密码" prop="password" v-if="!isEdit">
          <el-input
            v-model="formData.password"
            type="password"
            placeholder="请输入密码"
            show-password
          >
            <template #append>
              <el-button @click="generatePassword">
                <el-icon><Refresh /></el-icon>
                随机生成
              </el-button>
            </template>
          </el-input>
        </el-form-item>
        <el-form-item label="真实姓名" prop="real_name">
          <el-input v-model="formData.real_name" placeholder="请输入真实姓名" />
        </el-form-item>
        <el-form-item label="角色" prop="role">
          <el-select v-model="formData.role" placeholder="请选择角色" style="width: 100%">
            <el-option label="超级管理员" value="admin" />
            <el-option label="普通操作员" value="operator" />
          </el-select>
        </el-form-item>
        <el-form-item label="手机号" prop="phone">
          <el-input v-model="formData.phone" placeholder="请输入手机号" />
        </el-form-item>
        <el-form-item label="邮箱" prop="email">
          <el-input v-model="formData.email" placeholder="请输入邮箱" />
        </el-form-item>
        <el-form-item label="状态" prop="status">
          <el-switch v-model="formData.status" :active-value="1" :inactive-value="0" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit" :loading="submitting">
          确定
        </el-button>
      </template>
    </el-dialog>

    <!-- 重置密码对话框 -->
    <el-dialog
      v-model="passwordDialogVisible"
      title="重置密码"
      width="400px"
    >
      <el-form
        ref="passwordFormRef"
        :model="passwordForm"
        :rules="passwordRules"
        label-width="80px"
      >
        <el-alert
          title="提示"
          type="info"
          :closable="false"
          style="margin-bottom: 16px"
        >
          将为 <strong>{{ selectedUser?.username }}</strong> 重置密码
        </el-alert>
        <el-form-item label="新密码" prop="password">
          <el-input
            v-model="passwordForm.password"
            type="password"
            placeholder="请输入新密码"
            show-password
          >
            <template #append>
              <el-button @click="generatePassword">
                <el-icon><Refresh /></el-icon>
                随机生成
              </el-button>
            </template>
          </el-input>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="passwordDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleResetPassword" :loading="submitting">
          确定
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import { Plus, Search, Refresh } from '@element-plus/icons-vue'
import {
  getUserList,
  createUser,
  updateUser,
  updateUserPassword,
  deleteUser,
  type User
} from '@/api/auth'

const loading = ref(false)
const dialogVisible = ref(false)
const passwordDialogVisible = ref(false)
const isEdit = ref(false)
const submitting = ref(false)
const selectedUser = ref<User | null>(null)

const userList = ref<User[]>([])

const searchForm = reactive({
  username: '',
  role: '',
  status: undefined as number | undefined
})

const formData = reactive({
  id: 0,
  username: '',
  password: '',
  real_name: '',
  role: 'operator',
  phone: '',
  email: '',
  status: 1
})

const passwordForm = reactive({
  password: ''
})

const formRef = ref<FormInstance>()
const passwordFormRef = ref<FormInstance>()

// 生成随机密码
const generatePassword = () => {
  const chars = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789'
  let password = ''
  for (let i = 0; i < 10; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  if (!isEdit.value) {
    formData.password = password
  } else {
    passwordForm.password = password
  }
  ElMessage.success('已生成随机密码')
}

const formRules: FormRules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    { min: 3, max: 20, message: '用户名长度在 3-20 个字符', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码长度至少 6 位', trigger: 'blur' }
  ],
  real_name: [
    { required: true, message: '请输入真实姓名', trigger: 'blur' }
  ],
  role: [
    { required: true, message: '请选择角色', trigger: 'change' }
  ],
  email: [
    { type: 'email', message: '请输入正确的邮箱格式', trigger: 'blur' }
  ]
}

const passwordRules: FormRules = {
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码长度至少 6 位', trigger: 'blur' }
  ]
}

// 加载用户列表
const loadUserList = async () => {
  loading.value = true
  try {
    const res = await getUserList(searchForm)
    userList.value = Array.isArray(res) ? res : []
  } catch (error) {
    console.error('加载用户列表失败:', error)
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  loadUserList()
}

const showAddDialog = () => {
  isEdit.value = false
  dialogVisible.value = true
  generatePassword() // 自动生成随机密码
}

const showEditDialog = (row: User) => {
  isEdit.value = true
  selectedUser.value = row
  formData.id = row.id
  formData.username = row.username
  formData.real_name = row.real_name
  formData.role = row.role
  formData.phone = row.phone || ''
  formData.email = row.email || ''
  formData.status = row.status
  dialogVisible.value = true
}

const resetForm = () => {
  formData.id = 0
  formData.username = ''
  formData.password = ''
  formData.real_name = ''
  formData.role = 'operator'
  formData.phone = ''
  formData.email = ''
  formData.status = 1
  selectedUser.value = null
  formRef.value?.resetFields()
}

const handleSubmit = async () => {
  if (!formRef.value) return

  await formRef.value.validate(async (valid) => {
    if (!valid) return

    submitting.value = true
    try {
      if (isEdit.value) {
        await updateUser(formData.id, {
          real_name: formData.real_name,
          role: formData.role,
          phone: formData.phone,
          email: formData.email,
          status: formData.status
        })
        ElMessage.success('修改成功')
      } else {
        await createUser({
          username: formData.username,
          password: formData.password,
          real_name: formData.real_name,
          role: formData.role,
          phone: formData.phone,
          email: formData.email,
          status: formData.status
        })
        ElMessage.success('创建成功')
      }
      dialogVisible.value = false
      loadUserList()
    } catch (error: any) {
      ElMessage.error(error.message || '操作失败')
    } finally {
      submitting.value = false
    }
  })
}

const showResetPasswordDialog = (row: User) => {
  selectedUser.value = row
  passwordForm.password = ''
  passwordDialogVisible.value = true
}

const handleResetPassword = async () => {
  if (!passwordFormRef.value || !selectedUser.value) return

  await passwordFormRef.value.validate(async (valid) => {
    if (!valid) return

    submitting.value = true
    try {
      await updateUserPassword(selectedUser.value!.id, passwordForm.password)
      ElMessage.success('密码重置成功')
      passwordDialogVisible.value = false
    } catch (error: any) {
      ElMessage.error(error.message || '操作失败')
    } finally {
      submitting.value = false
    }
  })
}

const handleDelete = (row: User) => {
  if (row.username === 'admin') {
    ElMessage.warning('不允许删除超级管理员账号')
    return
  }
  ElMessageBox.confirm('确定要删除该账号吗？', '警告', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    try {
      await deleteUser(row.id)
      ElMessage.success('删除成功')
      loadUserList()
    } catch (error: any) {
      ElMessage.error(error.message || '操作失败')
    }
  }).catch(() => {})
}

onMounted(() => {
  loadUserList()
})
</script>

<style scoped>
.account-manage {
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

.search-bar {
  display: flex;
  gap: 12px;
  margin-bottom: 20px;
}

:deep(.el-table th) {
  background-color: #f5f7fa;
  color: #606266;
  font-weight: 600;
}
</style>
