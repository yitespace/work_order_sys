<template>
  <div class="schedule-list">
    <!-- 排班列表 -->
    <el-card shadow="never">
      <template #header>
        <div class="card-header">
          <span class="card-title">排班管理</span>
          <div class="header-actions">
            <el-button type="primary" @click="showAddDialog">
              <el-icon><Plus /></el-icon>
              新建排班
            </el-button>
            <el-button type="success" @click="showBatchAddDialog">
              <el-icon><Calendar /></el-icon>
              批量排班
            </el-button>
          </div>
        </div>
      </template>

      <!-- 搜索栏 -->
      <div class="search-bar">
        <el-select
          v-model="searchForm.engineer_id"
          placeholder="选择工程师"
          style="width: 150px"
          clearable
          @change="handleSearch"
        >
          <el-option
            v-for="eng in engineerList"
            :key="eng.id"
            :label="eng.name"
            :value="eng.id"
          />
        </el-select>
        <el-date-picker
          v-model="dateRange"
          type="daterange"
          range-separator="至"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          value-format="YYYY-MM-DD"
          style="width: 240px"
          @change="handleSearch"
        />
        <el-button type="primary" @click="handleSearch">
          <el-icon><Search /></el-icon>
          搜索
        </el-button>
      </div>

      <!-- 排班表格 -->
      <el-table :data="scheduleList" style="width: 100%" v-loading="loading">
        <el-table-column type="selection" width="55" />
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="engineer_name" label="工程师" width="120" />
        <el-table-column prop="shift_date" label="排班日期" width="120" />
        <el-table-column prop="shift_type" label="班次类型" width="100">
          <template #default="{ row }">
            <el-tag :type="getShiftTypeColor(row.shift_type)">
              {{ getShiftTypeLabel(row.shift_type) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="is_working" label="状态" width="80">
          <template #default="{ row }">
            <el-tag :type="row.is_working === 1 ? 'success' : 'info'">
              {{ row.is_working === 1 ? '值班' : '休息' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="engineer_phone" label="联系电话" width="130" />
        <el-table-column prop="created_at" label="创建时间" width="180" />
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

    <!-- 新建/编辑排班对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="isEdit ? '编辑排班' : '新建排班'"
      width="500px"
      @close="resetForm"
    >
      <el-form
        ref="formRef"
        :model="formData"
        :rules="formRules"
        label-width="100px"
      >
        <el-form-item label="工程师" prop="engineer_id">
          <el-select
            v-model="formData.engineer_id"
            placeholder="请选择工程师"
            style="width: 100%"
            :disabled="isEdit"
          >
            <el-option
              v-for="eng in engineerList"
              :key="eng.id"
              :label="eng.name"
              :value="eng.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="排班日期" prop="shift_date">
          <el-date-picker
            v-model="formData.shift_date"
            type="date"
            placeholder="选择日期"
            style="width: 100%"
            value-format="YYYY-MM-DD"
            :disabled="isEdit"
          />
        </el-form-item>
        <el-form-item label="班次类型" prop="shift_type">
          <el-select v-model="formData.shift_type" placeholder="请选择班次类型" style="width: 100%">
            <el-option label="早班" value="morning" />
            <el-option label="午班" value="afternoon" />
            <el-option label="晚班" value="night" />
            <el-option label="全天班" value="full" />
          </el-select>
        </el-form-item>
        <el-form-item label="是否值班" prop="is_working">
          <el-radio-group v-model="formData.is_working">
            <el-radio :label="1">值班</el-radio>
            <el-radio :label="0">休息</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit" :loading="submitting">
          确定
        </el-button>
      </template>
    </el-dialog>

    <!-- 批量排班对话框 -->
    <el-dialog
      v-model="batchDialogVisible"
      title="批量排班"
      width="600px"
      @close="resetBatchForm"
    >
      <el-alert
        title="操作提示"
        type="info"
        :closable="false"
        style="margin-bottom: 20px"
      >
        请选择工程师和日期范围，系统将为该工程师在选定日期范围内的所有日期创建排班记录（跳过已有排班的日期）。
      </el-alert>
      <el-form
        ref="batchFormRef"
        :model="batchFormData"
        :rules="batchFormRules"
        label-width="100px"
      >
        <el-form-item label="工程师" prop="engineer_id">
          <el-select
            v-model="batchFormData.engineer_id"
            placeholder="请选择工程师"
            style="width: 100%"
          >
            <el-option
              v-for="eng in engineerList"
              :key="eng.id"
              :label="eng.name"
              :value="eng.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="日期范围" prop="dateRange">
          <el-date-picker
            v-model="batchFormData.dateRange"
            type="daterange"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            value-format="YYYY-MM-DD"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="班次类型" prop="shift_type">
          <el-select v-model="batchFormData.shift_type" placeholder="请选择班次类型" style="width: 100%">
            <el-option label="早班" value="morning" />
            <el-option label="午班" value="afternoon" />
            <el-option label="晚班" value="night" />
            <el-option label="全天班" value="full" />
          </el-select>
        </el-form-item>
        <el-form-item label="是否值班" prop="is_working">
          <el-radio-group v-model="batchFormData.is_working">
            <el-radio :label="1">值班</el-radio>
            <el-radio :label="0">休息</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="batchDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleBatchSubmit" :loading="submitting">
          确定
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import { Plus, Search, Calendar } from '@element-plus/icons-vue'
import {
  getScheduleList,
  createSchedule,
  updateSchedule,
  deleteSchedule,
  batchCreateSchedule,
  type Schedule,
  shiftTypeLabels,
  shiftTypeColors
} from '@/api/schedule'
import { getEngineerList, type Engineer } from '@/api/auth'

const loading = ref(false)
const dialogVisible = ref(false)
const batchDialogVisible = ref(false)
const isEdit = ref(false)
const submitting = ref(false)
const selectedSchedule = ref<Schedule | null>(null)

const scheduleList = ref<Schedule[]>([])
const engineerList = ref<Engineer[]>([])

const dateRange = ref<string[]>([])

const searchForm = reactive({
  engineer_id: undefined as number | undefined,
  start_date: '',
  end_date: ''
})

const pagination = reactive({
  page: 1,
  limit: 20,
  total: 0
})

const formData = reactive({
  id: 0,
  engineer_id: undefined as number | undefined,
  shift_date: '',
  shift_type: 'full' as 'morning' | 'afternoon' | 'night' | 'full',
  is_working: 1
})

const batchFormData = reactive({
  engineer_id: undefined as number | undefined,
  dateRange: [] as string[],
  shift_type: 'full' as 'morning' | 'afternoon' | 'night' | 'full',
  is_working: 1
})

const formRef = ref<FormInstance>()
const batchFormRef = ref<FormInstance>()

const formRules: FormRules = {
  engineer_id: [
    { required: true, message: '请选择工程师', trigger: 'change' }
  ],
  shift_date: [
    { required: true, message: '请选择排班日期', trigger: 'change' }
  ],
  shift_type: [
    { required: true, message: '请选择班次类型', trigger: 'change' }
  ]
}

const batchFormRules: FormRules = {
  engineer_id: [
    { required: true, message: '请选择工程师', trigger: 'change' }
  ],
  dateRange: [
    { required: true, message: '请选择日期范围', trigger: 'change' }
  ],
  shift_type: [
    { required: true, message: '请选择班次类型', trigger: 'change' }
  ]
}

// 获取班次类型标签
const getShiftTypeLabel = (type?: string) => {
  if (!type) return ''
  return shiftTypeLabels[type] || type
}

// 获取班次类型颜色
const getShiftTypeColor = (type?: string) => {
  if (!type) return ''
  return shiftTypeColors[type] || ''
}

// 加载排班列表
const loadScheduleList = async () => {
  loading.value = true
  try {
    const res = await getScheduleList({
      ...searchForm,
      page: pagination.page,
      limit: pagination.limit
    })
    scheduleList.value = res.list || []
    pagination.total = res.total || 0
  } catch (error) {
    console.error('加载排班列表失败:', error)
  } finally {
    loading.value = false
  }
}

// 加载工程师列表
const loadEngineerList = async () => {
  try {
    const res = await getEngineerList()
    engineerList.value = res.list || []
  } catch (error) {
    console.error('加载工程师列表失败:', error)
  }
}

const handleSearch = () => {
  pagination.page = 1
  if (dateRange.value && dateRange.value.length === 2) {
    searchForm.start_date = dateRange.value[0] || ''
    searchForm.end_date = dateRange.value[1] || ''
  } else {
    searchForm.start_date = ''
    searchForm.end_date = ''
  }
  loadScheduleList()
}

const showAddDialog = () => {
  isEdit.value = false
  dialogVisible.value = true
}

const showBatchAddDialog = () => {
  batchDialogVisible.value = true
}

const showEditDialog = (row: Schedule) => {
  isEdit.value = true
  selectedSchedule.value = row
  formData.id = row.id
  formData.engineer_id = row.engineer_id
  formData.shift_date = row.shift_date
  formData.shift_type = row.shift_type
  formData.is_working = row.is_working
  dialogVisible.value = true
}

const resetForm = () => {
  formData.id = 0
  formData.engineer_id = undefined
  formData.shift_date = ''
  formData.shift_type = 'full'
  formData.is_working = 1
  selectedSchedule.value = null
  formRef.value?.resetFields()
}

const resetBatchForm = () => {
  batchFormData.engineer_id = undefined
  batchFormData.dateRange = []
  batchFormData.shift_type = 'full'
  batchFormData.is_working = 1
  batchFormRef.value?.resetFields()
}

const handleSubmit = async () => {
  if (!formRef.value) return

  await formRef.value.validate(async (valid) => {
    if (!valid) return

    submitting.value = true
    try {
      if (isEdit.value) {
        await updateSchedule(formData.id, {
          shift_type: formData.shift_type,
          is_working: formData.is_working
        })
        ElMessage.success('修改成功')
      } else {
        await createSchedule({
          engineer_id: formData.engineer_id!,
          shift_date: formData.shift_date,
          shift_type: formData.shift_type,
          is_working: formData.is_working
        })
        ElMessage.success('创建成功')
      }
      dialogVisible.value = false
      loadScheduleList()
    } catch (error: any) {
      ElMessage.error(error.message || '操作失败')
    } finally {
      submitting.value = false
    }
  })
}

const handleBatchSubmit = async () => {
  if (!batchFormRef.value) return

  await batchFormRef.value.validate(async (valid) => {
    if (!valid) return

    submitting.value = true
    try {
      // 生成日期范围内的所有日期
      const [startDate, endDate] = batchFormData.dateRange || []
      if (!startDate || !endDate) {
        ElMessage.warning('请选择日期范围')
        return
      }

      const schedules: Array<{ shift_date: string; shift_type: 'morning' | 'afternoon' | 'night' | 'full'; is_working: number }> = []
      const start = new Date(startDate)
      const end = new Date(endDate)

      for (let d = start.getTime(); d <= end.getTime(); d += 24 * 60 * 60 * 1000) {
        const date = new Date(d)
        const dateStr = date.toISOString().split('T')[0] as string
        schedules.push({
          shift_date: dateStr,
          shift_type: batchFormData.shift_type as 'morning' | 'afternoon' | 'night' | 'full',
          is_working: batchFormData.is_working
        })
      }

      const res = await batchCreateSchedule({
        engineer_id: batchFormData.engineer_id!,
        schedules
      })

      ElMessage.success(res.message || '批量创建成功')
      batchDialogVisible.value = false
      loadScheduleList()
    } catch (error: any) {
      ElMessage.error(error.message || '操作失败')
    } finally {
      submitting.value = false
    }
  })
}

const handleDelete = (row: Schedule) => {
  ElMessageBox.confirm('确定要删除该排班记录吗？', '警告', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    try {
      await deleteSchedule(row.id)
      ElMessage.success('删除成功')
      loadScheduleList()
    } catch (error: any) {
      ElMessage.error(error.message || '操作失败')
    }
  }).catch(() => {})
}

onMounted(() => {
  loadScheduleList()
  loadEngineerList()
})
</script>

<style scoped>
.schedule-list {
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

.header-actions {
  display: flex;
  gap: 12px;
}

.search-bar {
  display: flex;
  gap: 12px;
  margin-bottom: 20px;
  flex-wrap: wrap;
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
