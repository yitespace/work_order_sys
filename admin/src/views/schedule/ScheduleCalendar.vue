<template>
  <div class="schedule-calendar">
    <el-card shadow="never">
      <template #header>
        <div class="card-header">
          <span class="card-title">排班管理（日历视图）</span>
          <div class="header-actions">
            <el-select
              v-model="selectedEngineerId"
              placeholder="选择工程师"
              style="width: 160px"
              clearable
              @change="handleEngineerChange"
            >
              <el-option
                v-for="eng in engineerList"
                :key="eng.id"
                :label="eng.name"
                :value="eng.id"
              />
            </el-select>
            <el-button type="primary" @click="showBatchAddDialog">
              <el-icon><Calendar /></el-icon>
              批量排班
            </el-button>
          </div>
        </div>
      </template>

      <!-- 日历 -->
      <el-calendar v-model="currentDate">
        <template #date-cell="{ date }">
          <div
            class="calendar-cell"
            :class="{ 'has-schedule': getDateSchedules(date.date).length > 0 }"
            @click="handleDateClick(date.date)"
          >
            <div class="date-label">{{ date.day }}</div>
            <div v-for="sch in getDateSchedules(date.date)" :key="sch.id" class="schedule-item">
              <el-tag :type="getShiftTypeColor(sch.shift_type)" size="small">
                {{ sch.engineer_name }} - {{ getShiftTypeLabel(sch.shift_type) }}
              </el-tag>
            </div>
          </div>
        </template>
      </el-calendar>
    </el-card>

    <!-- 编辑当天排班对话框 -->
    <el-dialog
      v-model="editDialogVisible"
      title="编辑排班"
      width="500px"
    >
      <div class="date-info">{{ selectedDateLabel }}</div>
      <el-form
        ref="formRef"
        :model="formData"
        label-width="100px"
      >
        <el-form-item label="当前工程师">
          <el-select v-model="formData.engineer_id" placeholder="请选择工程师" style="width: 100%">
            <el-option
              v-for="eng in engineerList"
              :key="eng.id"
              :label="eng.name"
              :value="eng.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="班次类型">
          <el-select v-model="formData.shift_type" placeholder="请选择班次类型" style="width: 100%">
            <el-option label="早班" value="morning" />
            <el-option label="午班" value="afternoon" />
            <el-option label="晚班" value="night" />
            <el-option label="全天班" value="full" />
          </el-select>
        </el-form-item>
        <el-form-item label="是否值班">
          <el-radio-group v-model="formData.is_working">
            <el-radio :label="1">值班</el-radio>
            <el-radio :label="0">休息</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="deleteCurrentSchedule" type="danger" :loading="submitting">删除</el-button>
        <el-button @click="editDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit" :loading="submitting">保存</el-button>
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
        <el-button type="primary" @click="handleBatchSubmit" :loading="submitting">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import { Plus, Calendar } from '@element-plus/icons-vue'
import {
  createSchedule,
  updateSchedule,
  deleteSchedule,
  batchCreateSchedule,
  getScheduleList,
  type Schedule
} from '@/api/schedule'
import { getEngineerList, type Engineer } from '@/api/auth'

interface ScheduleWithEngineer extends Schedule {
  engineer_name: string
}

const currentDate = ref(new Date())
const selectedEngineerId = ref<number>()
const editDialogVisible = ref(false)
const batchDialogVisible = ref(false)
const submitting = ref(false)
const selectedDate = ref('')
const selectedScheduleId = ref<number | null>(null)

const scheduleList = ref<ScheduleWithEngineer[]>([])
const engineerList = ref<Engineer[]>([])

const formData = ref({
  id: 0,
  engineer_id: undefined as number | undefined,
  shift_type: 'full' as 'morning' | 'afternoon' | 'night' | 'full',
  is_working: 1
})

const batchFormData = ref({
  engineer_id: undefined as number | undefined,
  dateRange: [] as string[],
  shift_type: 'full' as 'morning' | 'afternoon' | 'night' | 'full',
  is_working: 1
})

const formRef = ref<FormInstance>()
const batchFormRef = ref<FormInstance>()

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
  const labels: Record<string, string> = {
    morning: '早班',
    afternoon: '午班',
    night: '晚班',
    full: '全天班'
  }
  if (!type) return ''
  return labels[type] || type
}

// 获取班次类型颜色
const getShiftTypeColor = (type?: string) => {
  const colors: Record<string, string> = {
    morning: '',
    afternoon: 'warning',
    night: 'danger',
    full: 'success'
  }
  if (!type) return ''
  return colors[type] || ''
}

// 按日期分组排班
const schedulesByDate = computed(() => {
  const map: Record<string, ScheduleWithEngineer[]> = {}
  scheduleList.value.forEach(s => {
    if (!map[s.shift_date]) {
      map[s.shift_date] = []
    }
    map[s.shift_date]!.push(s)
  })
  return map
})

// 获取指定日期的排班
const getDateSchedules = (date: Date) => {
  const dateStr = formatDate(date)
  return schedulesByDate.value[dateStr] || []
}

// 格式化日期为 YYYY-MM-DD
const formatDate = (date: Date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

// 选中日期标签显示
const selectedDateLabel = computed(() => {
  if (!selectedDate.value) return ''
  const date = new Date(selectedDate.value)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const weekDays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六']
  return `${year}年${month}月${day}日 ${weekDays[date.getDay()]}`
})

// 加载排班列表
const loadScheduleList = async () => {
  try {
    const params: any = {}
    if (selectedEngineerId.value) {
      params.engineer_id = selectedEngineerId.value
    }
    const res = await getScheduleList(params)
    scheduleList.value = (res.list || []) as ScheduleWithEngineer[]
  } catch (error) {
    console.error('加载排班列表失败:', error)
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

// 工程师选择变化
const handleEngineerChange = () => {
  loadScheduleList()
}

// 点击日期
const handleDateClick = (date: Date) => {
  const dateStr = formatDate(date)
  selectedDate.value = dateStr
  const schedules = getDateSchedules(date)

  // 如果已经有排班，编辑第一个；否则新建
  if (schedules.length > 0) {
    const s = schedules[0]!
    selectedScheduleId.value = s.id
    formData.value = {
      id: s.id,
      engineer_id: s.engineer_id,
      shift_type: s.shift_type,
      is_working: s.is_working
    }
  } else {
    selectedScheduleId.value = null
    formData.value = {
      id: 0,
      engineer_id: selectedEngineerId.value,
      shift_type: 'full',
      is_working: 1
    }
  }
  editDialogVisible.value = true
}

// 重置批量表单
const resetBatchForm = () => {
  batchFormData.value = {
    engineer_id: undefined,
    dateRange: [],
    shift_type: 'full',
    is_working: 1
  }
  if (batchFormRef.value) {
    batchFormRef.value.resetFields()
  }
}

// 显示批量添加对话框
const showBatchAddDialog = () => {
  batchDialogVisible.value = true
}

// 保存编辑
const handleSubmit = async () => {
  if (!formRef.value) return

  submitting.value = true
  try {
    if (selectedScheduleId.value) {
      // 更新
      await updateSchedule(formData.value.id, {
        engineer_id: formData.value.engineer_id!,
        shift_type: formData.value.shift_type,
        is_working: formData.value.is_working
      })
      ElMessage.success('修改成功')
    } else {
      // 新建
      await createSchedule({
        engineer_id: formData.value.engineer_id!,
        shift_date: selectedDate.value,
        shift_type: formData.value.shift_type,
        is_working: formData.value.is_working
      })
      ElMessage.success('创建成功')
    }
    editDialogVisible.value = false
    loadScheduleList()
  } catch (error: any) {
    ElMessage.error(error.message || '操作失败')
  } finally {
    submitting.value = false
  }
}

// 删除当前排班
const deleteCurrentSchedule = async () => {
  if (!selectedScheduleId.value) {
    ElMessage.warning('没有排班记录可删除')
    return
  }

  await ElMessageBox.confirm('确定要删除这个排班记录吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  })

  submitting.value = true
  try {
    await deleteSchedule(selectedScheduleId.value)
    ElMessage.success('删除成功')
    editDialogVisible.value = false
    loadScheduleList()
  } catch (error: any) {
    ElMessage.error(error.message || '删除失败')
  } finally {
    submitting.value = false
  }
}

// 批量创建
const handleBatchSubmit = async () => {
  if (!batchFormRef.value) return

  await batchFormRef.value.validate(async (valid) => {
    if (!valid) return

    submitting.value = true
    try {
      const [startDate, endDate] = batchFormData.value.dateRange || []
      if (!startDate || !endDate) {
        ElMessage.warning('请选择日期范围')
        return
      }

      // 生成日期范围内的所有日期
      const schedules: Array<{ shift_date: string; shift_type: 'morning' | 'afternoon' | 'night' | 'full'; is_working: number }> = []
      const start = new Date(startDate)
      const end = new Date(endDate)

      for (let d = start.getTime(); d <= end.getTime(); d += 24 * 60 * 60 * 1000) {
        const date = new Date(d)
        const dateStr = formatDate(date)
        schedules.push({
          shift_date: dateStr,
          shift_type: batchFormData.value.shift_type,
          is_working: batchFormData.value.is_working
        })
      }

      await batchCreateSchedule({
        engineer_id: batchFormData.value.engineer_id!,
        schedules
      })

      ElMessage.success('批量创建成功')
      batchDialogVisible.value = false
      loadScheduleList()
    } catch (error: any) {
      ElMessage.error(error.message || '操作失败')
    } finally {
      submitting.value = false
    }
  })
}

onMounted(() => {
  loadScheduleList()
  loadEngineerList()
})
</script>

<style scoped>
.schedule-calendar {
  padding: 16px;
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
  align-items: center;
}

:deep(.el-calendar) {
  background-color: #fff;
}

:deep(.el-calendar__header) {
  padding: 12px 0;
}

.calendar-cell {
  min-height: 80px;
  padding: 4px;
  cursor: pointer;
  transition: background-color 0.2s;
}

.calendar-cell:hover {
  background-color: #f5f7fa;
}

.calendar-cell.has-schedule {
  background-color: #f0f9ff;
}

.date-label {
  font-size: 14px;
  font-weight: 500;
  margin-bottom: 6px;
}

.schedule-item {
  margin-bottom: 4px;
}

.date-info {
  font-size: 15px;
  font-weight: 500;
  color: #303133;
  margin-bottom: 16px;
}
</style>
