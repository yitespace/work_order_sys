<template>
  <div class="order-list">
    <!-- 工单列表 -->
    <el-card shadow="never">
      <template #header>
        <div class="card-header">
          <span class="card-title">工单管理</span>
          <el-button type="primary" @click="showAddDialog">
            <el-icon><Plus /></el-icon>
            新建工单
          </el-button>
        </div>
      </template>

      <!-- 搜索栏 -->
      <div class="search-bar">
        <el-input
          v-model="searchForm.title"
          placeholder="搜索工单标题"
          style="width: 200px"
          clearable
          @clear="handleSearch"
        />
        <el-input
          v-model="searchForm.customerName"
          placeholder="搜索客户名称"
          style="width: 200px"
          clearable
          @clear="handleSearch"
        />
        <el-select
          v-model="searchForm.status"
          placeholder="工单状态"
          style="width: 120px"
          clearable
          @change="handleSearch"
        >
          <el-option label="待接单" value="pending" />
          <el-option label="已派单" value="assigned" />
          <el-option label="处理中" value="processing" />
          <el-option label="已完成" value="completed" />
          <el-option label="已关闭" value="closed" />
          <el-option label="已拒绝" value="rejected" />
          <el-option label="已转派" value="transferred" />
        </el-select>
        <el-select
          v-model="searchForm.priority"
          placeholder="优先级"
          style="width: 120px"
          clearable
          @change="handleSearch"
        >
          <el-option label="低" value="low" />
          <el-option label="中" value="medium" />
          <el-option label="高" value="high" />
          <el-option label="紧急" value="urgent" />
        </el-select>
        <el-button type="primary" @click="handleSearch">
          <el-icon><Search /></el-icon>
          搜索
        </el-button>
      </div>

      <!-- 工单表格 -->
      <el-table :data="orderList" style="width: 100%" v-loading="loading">
        <el-table-column prop="id" label="ID" width="60" />
        <el-table-column prop="order_no" label="工单号" width="160" />
        <el-table-column prop="customer_name" label="客户" width="140" />
        <el-table-column prop="title" label="标题" min-width="160" show-overflow-tooltip />
        <el-table-column prop="priority" label="优先级" width="70">
          <template #default="{ row }">
            <el-tag :type="getPriorityType(row.priority)">
              {{ getPriorityLabel(row.priority) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="80">
          <template #default="{ row }">
            <el-tag :type="getStatusType(row.status)">
              {{ getStatusLabel(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="engineer_name" label="工程师" width="100" />
        <el-table-column prop="location" label="地点" width="120" />
        <el-table-column prop="contact_name" label="联系人" width="100" />
        <el-table-column prop="contact_phone" label="联系电话" width="120" />
        <el-table-column prop="created_at" label="创建时间" width="160" />
        <el-table-column label="操作" width="280" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" text size="small" @click="showDetailDialog(row)">
              详情
            </el-button>
            <el-button type="warning" text size="small" @click="showAssignDialog(row)" :disabled="row.status !== 'pending'">
              分配
            </el-button>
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

    <!-- 新建/编辑工单对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="isEdit ? '编辑工单' : '新建工单'"
      width="600px"
      @close="resetForm"
    >
      <el-form
        ref="formRef"
        :model="formData"
        :rules="formRules"
        label-width="100px"
      >
        <el-form-item label="客户" prop="customer_id">
          <el-select
            v-model="formData.customer_id"
            placeholder="请选择客户"
            style="width: 100%"
            clearable
            @change="handleCustomerChange"
          >
            <el-option
              v-for="customer in customerList"
              :key="customer.id"
              :label="customer.name"
              :value="customer.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="工单标题" prop="title">
          <el-input
            v-model="formData.title"
            placeholder="请输入工单标题"
          />
        </el-form-item>
        <el-form-item label="工单描述" prop="description">
          <el-input
            v-model="formData.description"
            type="textarea"
            :rows="4"
            placeholder="请输入工单描述"
          />
        </el-form-item>
        <el-form-item label="优先级" prop="priority">
          <el-select v-model="formData.priority" placeholder="请选择优先级" style="width: 100%">
            <el-option label="低" value="low" />
            <el-option label="中" value="medium" />
            <el-option label="高" value="high" />
            <el-option label="紧急" value="urgent" />
          </el-select>
        </el-form-item>
        <el-form-item label="开始时间" prop="start_time">
          <el-date-picker
            v-model="formData.start_time"
            type="datetime"
            placeholder="选择开始时间"
            style="width: 100%"
            format="YYYY-MM-DD HH:mm:ss"
            value-format="YYYY-MM-DD HH:mm:ss"
          />
        </el-form-item>
        <el-form-item label="工单地点" prop="location">
          <el-input v-model="formData.location" placeholder="请输入工单地点" />
        </el-form-item>
        <el-form-item label="接单工程师" prop="engineer_id">
          <el-select
            v-model="formData.engineer_id"
            placeholder="请选择接单工程师"
            style="width: 100%"
            clearable
          >
            <el-option
              v-for="eng in engineerList"
              :key="eng.id"
              :label="`${eng.name} ${eng.role_name ? '(' + eng.role_name + ')' : ''}`"
              :value="eng.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="联系人" prop="contact_name">
          <el-input v-model="formData.contact_name" placeholder="自动从客户获取" readonly />
        </el-form-item>
        <el-form-item label="联系电话" prop="contact_phone">
          <el-input v-model="formData.contact_phone" placeholder="自动从客户获取" readonly />
        </el-form-item>
        <el-form-item label="分类" prop="category">
          <el-input v-model="formData.category" placeholder="请输入工单分类（可选）" />
        </el-form-item>
        <el-form-item label="截止时间" prop="deadline">
          <el-date-picker
            v-model="formData.deadline"
            type="datetime"
            placeholder="选择截止时间（可选）"
            style="width: 100%"
            format="YYYY-MM-DD HH:mm:ss"
            value-format="YYYY-MM-DD HH:mm:ss"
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

    <!-- 工单详情对话框 -->
    <el-dialog
      v-model="detailDialogVisible"
      title="工单详情"
      width="800px"
    >
      <el-descriptions :column="2" border v-if="selectedOrder">
        <el-descriptions-item label="工单号">{{ selectedOrder.order_no }}</el-descriptions-item>
        <el-descriptions-item label="客户名称">{{ selectedOrder.customer_name || '-' }}</el-descriptions-item>
        <el-descriptions-item label="工单标题">{{ selectedOrder.title }}</el-descriptions-item>
        <el-descriptions-item label="优先级">
          <el-tag :type="getPriorityType(selectedOrder.priority)">
            {{ getPriorityLabel(selectedOrder.priority) }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="状态">
          <el-tag :type="getStatusType(selectedOrder.status)">
            {{ getStatusLabel(selectedOrder.status) }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="开始时间">{{ selectedOrder.start_time || '-' }}</el-descriptions-item>
        <el-descriptions-item label="工程师">{{ selectedOrder.engineer_name || '未分配' }}</el-descriptions-item>
        <el-descriptions-item label="地点">{{ selectedOrder.location || '-' }}</el-descriptions-item>
        <el-descriptions-item label="联系人">{{ selectedOrder.contact_name || '-' }}</el-descriptions-item>
        <el-descriptions-item label="联系电话">{{ selectedOrder.contact_phone || '-' }}</el-descriptions-item>
        <el-descriptions-item label="创建时间">{{ selectedOrder.created_at }}</el-descriptions-item>
        <el-descriptions-item label="截止时间">{{ selectedOrder.deadline || '-' }}</el-descriptions-item>
        <el-descriptions-item label="完成时间">{{ selectedOrder.completed_at || '-' }}</el-descriptions-item>
        <el-descriptions-item label="工单描述" :span="2">{{ selectedOrder.description || '-' }}</el-descriptions-item>
      </el-descriptions>

      <el-divider>处理记录</el-divider>
      <el-timeline v-if="selectedOrder?.records && selectedOrder.records.length > 0">
        <el-timeline-item
          v-for="record in selectedOrder.records"
          :key="record.id"
          :timestamp="record.created_at"
          placement="top"
        >
          <el-card>
            <el-tag size="small">{{ record.action }}</el-tag>
            <p style="margin-top: 8px;">{{ record.content }}</p>
          </el-card>
        </el-timeline-item>
      </el-timeline>
      <el-empty v-else description="暂无处理记录" />
    </el-dialog>

    <!-- 分配工单对话框 -->
    <el-dialog
      v-model="assignDialogVisible"
      title="分配工单"
      width="500px"
    >
      <el-alert
        title="提示信息"
        type="info"
        :closable="false"
        style="margin-bottom: 20px"
      >
        当前工单：<strong>{{ selectedOrder?.title }}</strong>
      </el-alert>
      <el-form label-width="100px">
        <el-form-item label="选择工程师">
          <el-select v-model="selectedEngineerId" placeholder="请选择工程师" style="width: 100%">
            <el-option
              v-for="eng in engineerList"
              :key="eng.id"
              :label="`${eng.name} ${eng.role_name ? '(' + eng.role_name + ')' : ''}`"
              :value="eng.id"
            />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="assignDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleAssign" :loading="submitting">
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
import { get } from '@/utils/request'
import {
  getOrderList,
  createOrder,
  updateOrder,
  deleteOrder,
  getOrderDetail,
  assignOrder,
  getAvailableEngineers,
  type Order,
  type Engineer
} from '@/api/order'

interface Customer {
  id: number
  name: string
  contact_name: string
  contact_phone: string
}

const loading = ref(false)
const dialogVisible = ref(false)
const detailDialogVisible = ref(false)
const assignDialogVisible = ref(false)
const isEdit = ref(false)
const submitting = ref(false)
const selectedOrder = ref<Order | null>(null)
const selectedEngineerId = ref<number>()

const orderList = ref<Order[]>([])
const engineerList = ref<Engineer[]>([])
const customerList = ref<Customer[]>([])

const searchForm = reactive({
  title: '',
  customerName: '',
  status: '',
  priority: ''
})

const pagination = reactive({
  page: 1,
  limit: 10,
  total: 0
})

const formData = reactive({
  id: 0,
  customer_id: undefined as number | undefined,
  title: '',
  description: '',
  priority: 'medium' as 'low' | 'medium' | 'high' | 'urgent',
  category: '',
  location: '',
  contact_name: '',
  contact_phone: '',
  start_time: '',
  deadline: '',
  engineer_id: undefined as number | undefined
})

const formRef = ref<FormInstance>()

const formRules: FormRules = {
  customer_id: [
    { required: true, message: '请选择客户', trigger: 'change' }
  ],
  title: [
    { required: true, message: '请输入工单标题', trigger: 'blur' }
  ],
  description: [
    { required: true, message: '请输入工单描述', trigger: 'blur' }
  ],
  priority: [
    { required: true, message: '请选择优先级', trigger: 'change' }
  ],
  start_time: [
    { required: true, message: '请选择开始时间', trigger: 'change' }
  ],
  location: [
    { required: true, message: '请输入工单地点', trigger: 'blur' }
  ],
  engineer_id: [
    { required: true, message: '请选择接单工程师', trigger: 'change' }
  ]
}

// 获取优先级标签类型
const getPriorityType = (priority?: string) => {
  switch (priority) {
    case 'urgent': return 'danger'
    case 'high': return 'warning'
    case 'medium': return ''
    case 'low': return 'info'
    default: return 'info'
  }
}

// 获取优先级标签
const getPriorityLabel = (priority?: string) => {
  switch (priority) {
    case 'urgent': return '紧急'
    case 'high': return '高'
    case 'medium': return '中'
    case 'low': return '低'
    default: return priority
  }
}

// 获取状态标签类型
const getStatusType = (status?: string) => {
  switch (status) {
    case 'pending': return 'info'
    case 'assigned': return ''
    case 'processing': return 'primary'
    case 'completed': return 'success'
    case 'closed': return ''
    case 'rejected': return 'danger'
    case 'transferred': return 'warning'
    default: return 'info'
  }
}

// 获取状态标签
const getStatusLabel = (status?: string) => {
  switch (status) {
    case 'pending': return '待接单'
    case 'assigned': return '已派单'
    case 'processing': return '处理中'
    case 'completed': return '已完成'
    case 'closed': return '已关闭'
    case 'rejected': return '已拒绝'
    case 'transferred': return '已转派'
    default: return status
  }
}

// 客户变化时自动填充联系人信息
const handleCustomerChange = (customerId: number) => {
  const customer = customerList.value.find(c => c.id === customerId)
  if (customer) {
    formData.contact_name = customer.contact_name || ''
    formData.contact_phone = customer.contact_phone || ''
  }
}

// 加载所有客户（下拉框用）
const loadAllCustomers = async () => {
  try {
    const res = await get<Customer[]>('/customers/all')
    customerList.value = res || []
  } catch (error) {
    console.error('加载客户列表失败:', error)
  }
}

// 加载工单列表
const loadOrderList = async () => {
  loading.value = true
  try {
    const res = await getOrderList({
      ...searchForm,
      page: pagination.page,
      limit: pagination.limit
    })
    // 响应拦截器已经提取了 res.data，所以这里直接取 res.list
    orderList.value = res?.list || []
    pagination.total = res?.total || 0
  } catch (error) {
    console.error('加载工单列表失败:', error)
  } finally {
    loading.value = false
  }
}

// 加载工程师列表
const loadEngineerList = async () => {
  try {
    const res = await getAvailableEngineers()
    engineerList.value = res || []
  } catch (error) {
    console.error('加载工程师列表失败:', error)
  }
}

const handleSearch = () => {
  pagination.page = 1
  loadOrderList()
}

const showAddDialog = () => {
  isEdit.value = false
  loadEngineerList() // 加载工程师列表
  loadAllCustomers() // 加载客户列表
  dialogVisible.value = true
}

const showEditDialog = async (row: Order) => {
  isEdit.value = true
  selectedOrder.value = row
  formData.id = row.id
  formData.customer_id = row.customer_id
  formData.title = row.title
  formData.description = row.description || ''
  formData.priority = row.priority
  formData.category = row.category || ''
  formData.location = row.location || ''
  formData.start_time = row.start_time || ''
  formData.contact_name = row.contact_name || ''
  formData.contact_phone = row.contact_phone || ''
  formData.deadline = row.deadline || ''
  formData.engineer_id = row.engineer_id
  loadAllCustomers() // 加载客户列表
  dialogVisible.value = true
}

const showDetailDialog = async (row: Order) => {
  selectedOrder.value = row
  try {
    const res = await getOrderDetail(row.id)
    selectedOrder.value = res
    detailDialogVisible.value = true
  } catch (error) {
    console.error('加载工单详情失败:', error)
  }
}

const showAssignDialog = (row: Order) => {
  selectedOrder.value = row
  selectedEngineerId.value = undefined
  assignDialogVisible.value = true
}

const resetForm = () => {
  formData.id = 0
  formData.customer_id = undefined
  formData.title = ''
  formData.description = ''
  formData.priority = 'medium'
  formData.category = ''
  formData.location = ''
  formData.start_time = ''
  formData.contact_name = ''
  formData.contact_phone = ''
  formData.deadline = ''
  formData.engineer_id = undefined
  selectedOrder.value = null
  formRef.value?.resetFields()
}

const handleSubmit = async () => {
  if (!formRef.value) return

  await formRef.value.validate(async (valid) => {
    if (!valid) return

    submitting.value = true
    try {
      if (isEdit.value) {
        await updateOrder(formData.id, {
          customer_id: formData.customer_id,
          title: formData.title,
          description: formData.description,
          priority: formData.priority as 'low' | 'medium' | 'high' | 'urgent',
          category: formData.category,
          location: formData.location,
          start_time: formData.start_time,
          contact_name: formData.contact_name,
          contact_phone: formData.contact_phone,
          engineer_id: formData.engineer_id,
          deadline: formData.deadline || undefined
        })
        ElMessage.success('修改成功')
      } else {
        const orderData: any = {
          customer_id: formData.customer_id,
          title: formData.title,
          description: formData.description,
          priority: formData.priority as 'low' | 'medium' | 'high' | 'urgent',
          category: formData.category,
          location: formData.location,
          start_time: formData.start_time,
          contact_name: formData.contact_name,
          contact_phone: formData.contact_phone,
          engineer_id: formData.engineer_id,
          deadline: formData.deadline || undefined
        }
        // 如果选择了工程师，直接分配
        if (formData.engineer_id) {
          orderData.engineer_id = formData.engineer_id
        }
        await createOrder(orderData)
        ElMessage.success('创建成功')
      }
      dialogVisible.value = false
      loadOrderList()
    } catch (error: any) {
      ElMessage.error(error.message || '操作失败')
    } finally {
      submitting.value = false
    }
  })
}

const handleAssign = async () => {
  if (!selectedOrder.value || !selectedEngineerId.value) {
    ElMessage.warning('请选择工程师')
    return
  }

  submitting.value = true
  try {
    await assignOrder(selectedOrder.value.id, selectedEngineerId.value)
    ElMessage.success('分配成功')
    assignDialogVisible.value = false
    loadOrderList()
  } catch (error: any) {
    ElMessage.error(error.message || '操作失败')
  } finally {
    submitting.value = false
  }
}

const handleDelete = (row: Order) => {
  ElMessageBox.confirm('确定要删除该工单吗？', '警告', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    try {
      await deleteOrder(row.id)
      ElMessage.success('删除成功')
      loadOrderList()
    } catch (error: any) {
      ElMessage.error(error.message || '操作失败')
    }
  }).catch(() => {})
}

onMounted(() => {
  loadOrderList()
  loadEngineerList()
  loadAllCustomers()
})
</script>

<style scoped>
.order-list {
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

:deep(.el-descriptions__label) {
  width: 120px;
}
</style>
