<template>
  <div class="engineer-role">
    <!-- 工程师角色管理 -->
    <el-card shadow="never">
      <template #header>
        <div class="card-header">
          <span class="card-title">工程师角色管理</span>
          <el-button type="primary" @click="showAddDialog">
            <el-icon><Plus /></el-icon>
            新建角色
          </el-button>
        </div>
      </template>

      <el-alert
        title="说明"
        type="info"
        :closable="false"
        style="margin-bottom: 20px"
      >
        <template #default>
          <p>工程师角色用于区分工程师的等级和能力，在创建或编辑工程师时选择。</p>
        </template>
      </el-alert>

      <!-- 角色列表 -->
      <el-table :data="roleList" style="width: 100%" v-loading="loading">
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="name" label="角色名称" width="150" />
        <el-table-column prop="code" label="角色编码" width="150" />
        <el-table-column prop="level" label="等级" width="100">
          <template #default="{ row }">
            <el-tag :type="getLevelType(row.level)">
              Lv.{{ row.level }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="description" label="角色描述" min-width="250" />
        <el-table-column prop="status" label="状态" width="80">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'danger'">
              {{ row.status === 1 ? '启用' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" text size="small" @click="showEditDialog(row)">
              编辑
            </el-button>
            <el-button type="danger" text size="small" @click="handleDelete(row)">
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 新增/编辑角色对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="isEdit ? '编辑角色' : '新建角色'"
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
        <el-form-item label="角色等级" prop="level">
          <el-input-number
            v-model="formData.level"
            :min="1"
            :max="10"
            style="width: 100%"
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
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import {
  getEngineerRoles,
  createEngineerRole,
  updateEngineerRole,
  deleteEngineerRole,
  type EngineerRole
} from '@/api/auth'

const loading = ref(false)
const dialogVisible = ref(false)
const isEdit = ref(false)
const submitting = ref(false)
const selectedRole = ref<EngineerRole | null>(null)

const roleList = ref<EngineerRole[]>([])

const formData = reactive({
  id: 0,
  name: '',
  code: '',
  level: 1,
  description: '',
  status: 1
})

const formRef = ref<FormInstance>()

const formRules: FormRules = {
  name: [
    { required: true, message: '请输入角色名称', trigger: 'blur' }
  ],
  code: [
    { required: true, message: '请输入角色编码', trigger: 'blur' },
    { pattern: /^[a-z_]+$/, message: '角色编码只能包含小写字母和下划线', trigger: 'blur' }
  ],
  level: [
    { required: true, message: '请选择角色等级', trigger: 'change' }
  ]
}

// 获取等级标签类型
const getLevelType = (level?: number) => {
  if (!level) return 'info'
  if (level <= 2) return 'success'
  if (level <= 4) return 'warning'
  return 'danger'
}

// 加载角色列表
const loadRoleList = async () => {
  loading.value = true
  try {
    const res = await getEngineerRoles()
    roleList.value = res || []
  } catch (error) {
    console.error('加载角色列表失败:', error)
  } finally {
    loading.value = false
  }
}

const showAddDialog = () => {
  isEdit.value = false
  dialogVisible.value = true
}

const showEditDialog = (row: EngineerRole) => {
  isEdit.value = true
  selectedRole.value = row
  formData.id = row.id
  formData.name = row.name
  formData.code = row.code
  formData.level = row.level || 1
  formData.description = row.description || ''
  formData.status = row.status !== undefined ? row.status : 1
  dialogVisible.value = true
}

const resetForm = () => {
  formData.id = 0
  formData.name = ''
  formData.code = ''
  formData.level = 1
  formData.description = ''
  formData.status = 1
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
        await updateEngineerRole(formData.id, {
          name: formData.name,
          description: formData.description,
          level: formData.level,
          status: formData.status
        })
        ElMessage.success('修改成功')
      } else {
        await createEngineerRole({
          name: formData.name,
          code: formData.code,
          description: formData.description,
          level: formData.level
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

const handleDelete = (row: EngineerRole) => {
  ElMessageBox.confirm('确定要删除该角色吗？', '警告', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    try {
      await deleteEngineerRole(row.id)
      ElMessage.success('删除成功')
      loadRoleList()
    } catch (error: any) {
      ElMessage.error(error.message || '操作失败')
    }
  }).catch(() => {})
}

onMounted(() => {
  loadRoleList()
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

:deep(.el-table th) {
  background-color: #f5f7fa;
  color: #606266;
  font-weight: 600;
}
</style>
