<template>
  <view class="schedule-page">
    <view class="calendar-card card">
      <view class="calendar-header">
        <text class="calendar-title">{{ currentMonth }} {{ currentYear }}</text>
        <view class="calendar-nav">
          <button class="nav-btn" @click="prevMonth">
            <text>‹</text>
          </button>
          <button class="nav-btn" @click="nextMonth">
            <text>›</text>
          </button>
        </view>
      </view>

      <!-- 星期表头 -->
      <view class="weekdays-header">
        <text class="weekday-item" v-for="day in weekdays" :key="day">{{ day }}</text>
      </view>

      <!-- 日期网格 -->
      <view class="dates-grid">
        <view
          v-for="(date, index) in calendarDays"
          :key="index"
          class="date-item"
          :class="{
            'other-month': date.isOtherMonth,
            'has-schedule': date.hasSchedule,
            'today': date.isToday,
            'selected': date.dateStr === selectedDate
          }"
          @click="selectDate(date)"
        >
          <text class="date-text">{{ date.day }}</text>
          <view class="schedule-indicator" v-if="date.schedule">
            <u-tag :type="getShiftTypeColor(date.schedule.shift_type)" size="mini">
              {{ getShiftTypeLabel(date.schedule.shift_type) }}
            </u-tag>
          </view>
        </view>
      </view>
    </view>

    <!-- 今日排班 -->
    <view class="today-card card" v-if="selectedDate">
      <view class="card-header">
        <text class="card-title">{{ selectedDateLabel }} 排班</text>
      </view>
      <view class="shift-list">
        <view class="shift-item" :class="{ active: currentShift === 'morning' }" @click="currentShift = 'morning'">
          <text class="shift-name">早班</text>
          <text class="shift-desc">08:00-12:00</text>
        </view>
        <view class="shift-item" :class="{ active: currentShift === 'afternoon' }" @click="currentShift = 'afternoon'">
          <text class="shift-name">午班</text>
          <text class="shift-desc">13:00-17:00</text>
        </view>
        <view class="shift-item" :class="{ active: currentShift === 'night' }" @click="currentShift = 'night'">
          <text class="shift-name">晚班</text>
          <text class="shift-desc">18:00-22:00</text>
        </view>
        <view class="shift-item" :class="{ active: currentShift === 'full' }" @click="currentShift = 'full'">
          <text class="shift-name">全天班</text>
          <text class="shift-desc">08:00-18:00</text>
        </view>
      </view>
      <view class="working-toggle">
        <text class="toggle-label">是否值班</text>
        <u-switch v-model="isWorking" active-color="#409EFF"></u-switch>
      </view>
      <button class="save-btn" @click="handleSave" :loading="saving">保存排班</button>
    </view>

    <!-- 排班说明 -->
    <view class="info-card card">
      <text class="info-title">排班说明</text>
      <text class="info-text">1. 点击日历上的日期选择需要排班的日期</text>
      <text class="info-text">2. 选择班次类型，设置是否值班</text>
      <text class="info-text">3. 点击保存排班即可更新排班信息</text>
      <text class="info-text">4. 默认周一至周五全天班，你可以根据实际情况调整</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { useUserStore } from '@/stores/user'
import { getMySchedule, saveSchedule, type Schedule } from '@/api/schedule'

const userStore = useUserStore()
const userInfo = computed(() => userStore.userInfo)

// 当前显示的年月
const currentYear = ref<number>(new Date().getFullYear())
const currentMonth = ref<number>(new Date().getMonth() + 1)
const selectedDate = ref<string>('')
const selectedDateLabel = ref<string>('')

// 星期表头
const weekdays = ['日', '一', '二', '三', '四', '五', '六']

// 选中班次
const currentShift = ref<'morning' | 'afternoon' | 'night' | 'full'>('full')
const isWorking = ref<boolean>(true)
const saving = ref<boolean>(false)

// 排班列表
const scheduleMap = ref<Record<string, Schedule>>({})

// 生成日历数据
const calendarDays = computed(() => {
  const year = currentYear.value
  const month = currentMonth.value - 1
  const firstDay = new Date(year, month, 1)
  const lastDay = new Date(year, month + 1, 0)
  const startDayOfWeek = firstDay.getDay()
  const daysInMonth = lastDay.getDate()

  const days: Array<{
    year: number
    month: number
    day: number
    dateStr: string
    isOtherMonth: boolean
    isToday: boolean
    hasSchedule: boolean
    schedule?: Schedule
  }> = []

  // 添加上个月的剩余天数
  const prevMonth = month === 0 ? 11 : month - 1
  const prevYear = month === 0 ? year - 1 : year
  const prevDaysInPrevMonth = new Date(prevYear, prevMonth + 1, 0).getDate()
  for (let i = 0; i < startDayOfWeek; i++) {
    const day = prevDaysInPrevMonth - startDayOfWeek + i + 1
    const dateStr = formatDateStr(prevYear, prevMonth + 1, day)
    days.push({
      year: prevYear,
      month: prevMonth + 1,
      day,
      dateStr,
      isOtherMonth: true,
      isToday: isToday(prevYear, prevMonth + 1, day),
      hasSchedule: !!scheduleMap.value[dateStr],
      schedule: scheduleMap.value[dateStr]
    })
  }

  // 添加当前月的天数
  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = formatDateStr(year, month + 1, day)
    days.push({
      year,
      month: month + 1,
      day,
      dateStr,
      isOtherMonth: false,
      isToday: isToday(year, month + 1, day),
      hasSchedule: !!scheduleMap.value[dateStr],
      schedule: scheduleMap.value[dateStr]
    })
  }

  // 补全6行
  const totalCells = 6 * 7
  const remainingCells = totalCells - days.length
  const nextMonth = month === 11 ? 0 : month + 1
  const nextYear = month === 11 ? year + 1 : year
  for (let day = 1; day <= remainingCells; day++) {
    const dateStr = formatDateStr(nextYear, nextMonth + 1, day)
    days.push({
      year: nextYear,
      month: nextMonth + 1,
      day,
      dateStr,
      isOtherMonth: true,
      isToday: isToday(nextYear, nextMonth + 1, day),
      hasSchedule: !!scheduleMap.value[dateStr],
      schedule: scheduleMap.value[dateStr]
    })
  }

  return days
})

// 格式化日期字符串
function formatDateStr(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

// 判断是否今天
function isToday(year: number, month: number, day: number): boolean {
  const today = new Date()
  return today.getFullYear() === year &&
         today.getMonth() + 1 === month &&
         today.getDate() === day
}

// 获取班次类型颜色
function getShiftTypeColor(type?: string) {
  const colors: Record<string, string> = {
    morning: '',
    afternoon: 'warning',
    night: 'error',
    full: 'success'
  }
  return colors[type || 'full'] || ''
}

// 获取班次类型标签
function getShiftTypeLabel(type?: string) {
  const labels: Record<string, string> = {
    morning: '早班',
    afternoon: '午班',
    night: '晚班',
    full: '全天班'
  }
  return labels[type || 'full'] || type || ''
}

// 上个月
function prevMonth() {
  if (currentMonth.value === 1) {
    currentMonth.value = 12
    currentYear.value--
  } else {
    currentMonth.value--
  }
}

// 下个月
function nextMonth() {
  if (currentMonth.value === 12) {
    currentMonth.value = 1
    currentYear.value++
  } else {
    currentMonth.value++
  }
}

// 选择日期
function selectDate(date: any) {
  selectedDate.value = date.dateStr
  // 如果已有排班，填充数据
  if (date.schedule) {
    currentShift.value = date.schedule.shift_type
    isWorking.value = date.schedule.is_working === 1
  } else {
    currentShift.value = 'full'
    isWorking.value = true
  }
  // 生成标签
  const d = new Date(date.year, date.month - 1, date.day)
  const weekDays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六']
  selectedDateLabel.value = `${date.year}年${date.month}月${date.day}日 ${weekDays[d.getDay()]}`
}

// 加载排班数据
async function loadSchedule() {
  if (!userInfo.value?.id) return
  try {
    const res = await getMySchedule(userInfo.value.id)
    const schedules: Schedule[] = res || []
    scheduleMap.value = {}
    schedules.forEach(s => {
      scheduleMap.value[s.shift_date] = s
    })
  } catch (error: any) {
    uni.showToast({ title: error.message || '加载失败', icon: 'none' })
  }
}

// 保存排班
async function handleSave() {
  if (!selectedDate.value) {
    uni.showToast({ title: '请先选择日期', icon: 'none' })
    return
  }
  if (!userInfo.value?.id) {
    uni.showToast({ title: '请先登录', icon: 'none' })
    return
  }

  saving.value = true
  try {
    await saveSchedule({
      shift_date: selectedDate.value,
      shift_type: currentShift.value,
      is_working: isWorking.value ? 1 : 0
    })
    uni.showToast({ title: '保存成功', icon: 'success' })
    await loadSchedule()
    // 更新当前选中日期的排班
    const date = calendarDays.value.find(d => d.dateStr === selectedDate.value)
    if (date && scheduleMap.value[selectedDate.value]) {
      date.schedule = scheduleMap.value[selectedDate.value]
      date.hasSchedule = true
    }
  } catch (error: any) {
    uni.showToast({ title: error.message || '保存失败', icon: 'none' })
  } finally {
    saving.value = false
  }
}

onLoad(() => {
  loadSchedule()
  // 默认选中今天
  const today = new Date()
  selectedDate.value = formatDateStr(today.getFullYear(), today.getMonth() + 1, today.getDate())
  selectDate({
    year: today.getFullYear(),
    month: today.getMonth() + 1,
    day: today.getDate(),
    dateStr: selectedDate.value
  })
})
</script>

<style lang="scss" scoped>
.schedule-page {
  min-height: 100vh;
  background: #f5f5f5;
  padding: 12px;
}

.card {
  background: #fff;
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
}

.calendar-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.calendar-title {
  font-size: 16px;
  font-weight: 500;
  color: #333;
}

.calendar-nav {
  display: flex;
  gap: 8px;
}

.nav-btn {
  width: 36px;
  height: 36px;
  border-radius: 8px;
  border: 1px solid #eee;
  background: #f5f5f5;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;

  text {
    font-size: 18px;
    color: #666;
    line-height: 1;
  }
}

.weekdays-header {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  margin-bottom: 8px;
}

.weekday-item {
  text-align: center;
  font-size: 14px;
  color: #666;
  padding: 8px 0;
}

.dates-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 4px;
}

.date-item {
  min-height: 70px;
  padding: 6px;
  border-radius: 8px;
  background: #fafafa;
  display: flex;
  flex-direction: column;
  align-items: center;
  position: relative;

  &.other-month {
    background: #f5f5f5;
    opacity: 0.4;
  }

  &.has-schedule {
    background: #e8f5e9;
  }

  &.today {
    border: 1px solid #409EFF;
  }

  &.selected {
    background: #409EFF;
    .date-text {
      color: #fff;
    }
  }

  .date-text {
    font-size: 14px;
    color: #333;
    font-weight: 500;
  }

  .schedule-indicator {
    margin-top: 4px;
  }
}

.card-header {
  margin-bottom: 16px;
}

.card-title {
  font-size: 16px;
  font-weight: 500;
  color: #333;
}

.shift-list {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
  margin-bottom: 16px;
}

.shift-item {
  padding: 16px;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  transition: all 0.2s;

  &.active {
    border-color: #409EFF;
    background: #e8f3ff;
  }

  .shift-name {
    font-size: 15px;
    font-weight: 500;
    color: #333;
    margin-bottom: 4px;
  }

  .shift-desc {
    font-size: 12px;
    color: #999;
  }
}

.working-toggle {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  background: #fafafa;
  border-radius: 8px;
  margin-bottom: 16px;

  .toggle-label {
    font-size: 14px;
    color: #333;
  }
}

.save-btn {
  width: 100%;
  height: 44px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #fff;
  border: none;
  border-radius: 8px;
  font-size: 16px;
}

.info-card {
  .info-title {
    display: block;
    font-size: 15px;
    font-weight: 500;
    color: #333;
    margin-bottom: 12px;
  }

  .info-text {
    display: block;
    font-size: 13px;
    color: #666;
    line-height: 1.8;
  }
}
</style>
