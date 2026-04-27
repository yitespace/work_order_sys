<template>
  <div class="engineer-list">
    <!-- 工程师列表 -->
    <el-card shadow="never">
      <template #header>
        <div class="card-header">
          <span class="card-title">工程师列表</span>
          <el-button type="primary" @click="showAddDialog">
            <el-icon><Plus /></el-icon>
            新增工程师
          </el-button>
        </div>
      </template>

      <!-- 搜索栏 -->
      <div class="search-bar">
        <el-input
          v-model="searchForm.name"
          placeholder="搜索工程师姓名"
          style="width: 200px"
          clearable
          @clear="handleSearch"
        />
        <el-input
          v-model="searchForm.phone"
          placeholder="搜索手机号"
          style="width: 200px"
          clearable
          @clear="handleSearch"
        />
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

      <!-- 工程师表格 -->
      <el-table :data="engineerList" style="width: 100%" v-loading="loading">
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="name" label="姓名" width="120" />
        <el-table-column prop="phone" label="手机号" width="150" />
        <el-table-column prop="wechat_openid" label="微信 OpenID" min-width="200" show-overflow-tooltip />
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
        <el-table-column prop="role_name" label="角色" width="120">
          <template #default="{ row }">
            <el-tag :type="row.role_code === 'senior' ? 'danger' : row.role_code === 'intermediate' ? 'warning' : ''">
              {{ row.role_name || '未分配' }}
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
        <el-table-column prop="created_at" label="创建时间" width="180" />
        <el-table-column label="操作" width="220" fixed="right">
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

      <!-- 分页 -->
      <div class="pagination-container">
        <el-pagination
          v-model:current-page="pagination.page"
          v-model:page-size="pagination.limit"
          :page-sizes="[10, 20, 50, 100]"
          :total="pagination.total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSearch"
          @current-change="handleSearch"
        />
      </div>
    </el-card>

    <!-- 新增/编辑工程师对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="isEdit ? '编辑工程师' : '新增工程师'"
      width="500px"
      @close="resetForm"
    >
      <el-form
        ref="formRef"
        :model="formData"
        :rules="formRules"
        label-width="100px"
      >
        <el-form-item label="姓名" prop="name">
          <el-input
            v-model="formData.name"
            placeholder="请输入姓名"
          />
        </el-form-item>
        <el-form-item label="手机号" prop="phone">
          <el-input
            v-model="formData.phone"
            placeholder="请输入手机号"
            :disabled="isEdit"
          />
        </el-form-item>
        <el-form-item label="微信 OpenID">
          <el-input
            v-model="formData.wechat_openid"
            placeholder="请输入微信 OpenID（可选）"
          />
        </el-form-item>
        <el-form-item label="角色" prop="role_id">
          <el-select v-model="formData.role_id" placeholder="请选择角色" style="width: 100%" clearable>
            <el-option
              v-for="item in roleList"
              :key="item.id"
              :label="item.name"
              :value="item.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="技能标签">
          <el-input
            v-model="formData.skill_tags"
            placeholder="请输入技能标签，逗号分隔（如：网络，硬件，软件）"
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
import { Plus, Search } from '@element-plus/icons-vue'
import {
  getEngineerList,
  createEngineer,
  updateEngineer,
  deleteEngineer,
  getEngineerRoles,
  type Engineer,
  type EngineerRole
} from '@/api/auth'

const loading = ref(false)
const dialogVisible = ref(false)
const isEdit = ref(false)
const submitting = ref(false)
const selectedEngineer = ref<Engineer | null>(null)
const roleList = ref<EngineerRole[]>([])
const engineerList = ref<Engineer[]>([])

const searchForm = reactive({
  name: '',
  phone: '',
  status: undefined as number | undefined
})

const pagination = reactive({
  page: 1,
  limit: 10,
  total: 0
})

const formData = reactive({
  id: 0,
  name: '',
  phone: '',
  wechat_openid: '',
  role_id: undefined as number | undefined,
  skill_tags: '',
  status: 1
})

const formRef = ref<FormInstance>()

const formRules: FormRules = {
  name: [
    { required: true, message: '请输入姓名', trigger: 'blur' }
  ],
  phone: [
    { required: true, message: '请输入手机号', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号', trigger: 'blur' }
  ]
}

// 解析技能标签
const parseSkillTags = (tags?: string) => {
  if (!tags) return []
  return tags.split(',').filter(t => t.trim())
}

// 加载工程师列表
const loadEngineerList = async () => {
  loading.value = true
  try {
    const res = await getEngineerList({
      ...searchForm,
      page: pagination.page,
      limit: pagination.limit
    })
    engineerList.value = res.list || []
    pagination.total = res.total || 0
  } catch (error) {
    console.error('加载工程师列表失败:', error)
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  pagination.page = 1
  loadEngineerList()
}

const showAddDialog = () => {
  isEdit.value = false
  dialogVisible.value = true
}

const showEditDialog = (row: Engineer) => {
  isEdit.value = true
  selectedEngineer.value = row
  formData.id = row.id
  formData.name = row.name
  formData.phone = row.phone
  formData.wechat_openid = row.wechat_openid || ''
  formData.role_id = row.role_id || undefined
  formData.skill_tags = row.skill_tags || ''
  formData.status = row.status
  dialogVisible.value = true
}

const resetForm = () => {
  formData.id = 0
  formData.name = ''
  formData.phone = ''
  formData.wechat_openid = ''
  formData.skill_tags = ''
  formData.status = 1
  selectedEngineer.value = null
  formRef.value?.resetFields()
}

const handleSubmit = async () => {
  if (!formRef.value) return

  await formRef.value.validate(async (valid) => {
    if (!valid) return

    submitting.value = true
    try {
      if (isEdit.value) {
        await updateEngineer(formData.id, {
          name: formData.name,
          phone: formData.phone,
          wechat_openid: formData.wechat_openid,
          role_id: formData.role_id,
          skill_tags: formData.skill_tags,
          status: formData.status
        })
        ElMessage.success('修改成功')
      } else {
        await createEngineer({
          name: formData.name,
          phone: formData.phone,
          wechat_openid: formData.wechat_openid,
          role_id: formData.role_id,
          skill_tags: formData.skill_tags,
          status: formData.status
        })
        ElMessage.success('创建成功')
      }
      dialogVisible.value = false
      loadEngineerList()
    } catch (error: any) {
      ElMessage.error(error.message || '操作失败')
    } finally {
      submitting.value = false
    }
  })
}

const handleDelete = (row: Engineer) => {
  ElMessageBox.confirm('确定要删除该工程师吗？', '警告', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    try {
      await deleteEngineer(row.id)
      ElMessage.success('删除成功')
      loadEngineerList()
    } catch (error: any) {
      ElMessage.error(error.message || '操作失败')
    }
  }).catch(() => {})
}

// 加载角色列表
const loadRoleList = async () => {
  try {
    const res = await getEngineerRoles()
    roleList.value = res || []
  } catch (error) {
    console.error('加载角色列表失败:', error)
  }
}

onMounted(() => {
  loadEngineerList()
  loadRoleList()
})
</script>

<style scoped>
.engineer-list {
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

.pagination-container {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}

:deep(.el-table th) {
  background-color: #f5f7fa;
  color: #606266;
  font-weight: 600;
}
</style>
