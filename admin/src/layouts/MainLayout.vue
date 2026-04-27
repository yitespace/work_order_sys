<template>
  <el-container class="layout-container">
    <!-- 侧边栏 -->
    <el-aside width="240px" class="layout-aside">
      <div class="logo">
        <h2>盛富和工单运维系统</h2>
      </div>

      <el-menu
        :default-active="activeMenu"
        background-color="#1a1c2e"
        text-color="#a3a6b4"
        active-text-color="#409EFF"
        router
        class="side-menu"
      >
        <el-sub-menu index="dashboard">
          <template #title>
            <el-icon><Monitor /></el-icon>
            <span>工作台</span>
          </template>
          <el-menu-item index="/dashboard">工作台首页</el-menu-item>
        </el-sub-menu>
        <el-sub-menu index="orders">
          <template #title>
            <el-icon><Document /></el-icon>
            <span>工单管理</span>
          </template>
          <el-menu-item index="/orders">工单列表</el-menu-item>
        </el-sub-menu>
        <el-sub-menu index="engineers">
          <template #title>
            <el-icon><User /></el-icon>
            <span>工程师管理</span>
          </template>
          <el-menu-item index="/engineers/list">工程师列表</el-menu-item>
          <el-menu-item index="/engineers/role">角色配置</el-menu-item>
        </el-sub-menu>
        <el-sub-menu index="schedule">
          <template #title>
            <el-icon><Calendar /></el-icon>
            <span>排班管理</span>
          </template>
          <el-menu-item index="/schedule">排班列表</el-menu-item>
        </el-sub-menu>
        <el-sub-menu index="customers">
          <template #title>
            <el-icon><OfficeBuilding /></el-icon>
            <span>客户管理</span>
          </template>
          <el-menu-item index="/customers">客户列表</el-menu-item>
        </el-sub-menu>
        <el-sub-menu index="system">
          <template #title>
            <el-icon><Setting /></el-icon>
            <span>系统管理</span>
          </template>
          <el-menu-item index="/system/account">账号管理</el-menu-item>
          <el-menu-item index="/system/role">角色管理</el-menu-item>
        </el-sub-menu>
        <el-sub-menu index="stats">
          <template #title>
            <el-icon><DataAnalysis /></el-icon>
            <span>统计分析</span>
          </template>
          <el-menu-item index="/stats">统计报表</el-menu-item>
        </el-sub-menu>
      </el-menu>
    </el-aside>

    <!-- 主内容区 -->
    <el-container class="main-container">
      <!-- 顶部导航 -->
      <el-header class="layout-header">
        <div class="header-left">
          <el-breadcrumb separator="/">
            <el-breadcrumb-item>首页</el-breadcrumb-item>
            <el-breadcrumb-item>{{ currentTitle }}</el-breadcrumb-item>
          </el-breadcrumb>
        </div>
        <div class="header-right">
          <div class="notice-icon">
            <el-badge :value="3" :hidden="true">
              <el-icon :size="20"><Bell /></el-icon>
            </el-badge>
          </div>
          <el-divider direction="vertical" />
          <el-dropdown @command="handleCommand" class="user-dropdown">
            <span class="user-info">
              <el-avatar :size="36" :icon="UserFilled" style="background: linear-gradient(135deg, #667eea, #764ba2)" />
              <span class="username">{{ userStore.userInfo?.realName || userStore.userInfo?.username }}</span>
              <el-icon><ArrowDown /></el-icon>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item>
                  <el-icon><User /></el-icon>
                  个人中心
                </el-dropdown-item>
                <el-dropdown-item divided command="logout">
                  <el-icon><SwitchButton /></el-icon>
                  退出登录
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </el-header>

      <!-- 内容区 -->
      <el-main class="layout-main">
        <el-card shadow="never" class="content-card">
          <router-view />
        </el-card>
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessageBox } from 'element-plus'
import {
  UserFilled,
  Document,
  Monitor,
  User,
  Calendar,
  DataAnalysis,
  Bell,
  ArrowDown,
  SwitchButton,
  Setting,
  OfficeBuilding
} from '@element-plus/icons-vue'
import { useUserStore } from '@/stores/user'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

const activeMenu = computed(() => route.path)
const currentTitle = computed(() => {
  // 二级菜单显示完整路径
  const pathMap: Record<string, string> = {
    '/dashboard': '工作台 / 工作台首页',
    '/orders': '工单管理 / 工单列表',
    '/engineers/list': '工程师管理 / 工程师列表',
    '/engineers/role': '工程师管理 / 角色配置',
    '/schedule': '排班管理 / 排班列表',
    '/customers': '客户管理 / 客户列表',
    '/system/account': '系统管理 / 账号管理',
    '/system/role': '系统管理 / 角色管理',
    '/stats': '统计分析 / 统计报表'
  }
  return pathMap[route.path] || route.meta?.title as string || ''
})

const handleCommand = async (command: string) => {
  if (command === 'logout') {
    await ElMessageBox.confirm('确认退出登录吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    userStore.logout()
    router.push('/login')
  }
}
</script>

<style scoped>
.layout-container {
  height: 100vh;
  width: 100%;
}

/* 侧边栏样式 */
.layout-aside {
  background-color: #1a1c2e;
  box-shadow: 2px 0 8px rgba(0, 0, 0, 0.1);
  z-index: 10;
}

.logo {
  height: 64px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #fff;
}

.logo h2 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  letter-spacing: 0.3px;
  white-space: nowrap;
  width: 100%;
  text-align: center;
}

.side-menu {
  border-right: none;
  margin-top: 8px;
}

.side-menu .el-menu-item {
  height: 52px;
  margin: 4px 8px;
  padding-left: 24px !important;
  border-radius: 8px;
  font-size: 14px;
  transition: all 0.3s;
}

/* 二级菜单缩进 */
.side-menu .el-sub-menu .el-menu-item {
  padding-left: 44px !important;
}

.side-menu .el-menu-item:hover {
  background-color: rgba(64, 158, 255, 0.1);
}

.side-menu .el-menu-item.is-active {
  background: linear-gradient(90deg, rgba(64, 158, 255, 0.2), rgba(64, 158, 255, 0.05));
  color: #409EFF;
}

.side-menu .el-menu-item .el-icon {
  margin-right: 12px;
  font-size: 18px;
}

/* 主容器样式 */
.main-container {
  background-color: #f0f2f5;
}

/* 头部样式 */
.layout-header {
  height: 64px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: #fff;
  border-bottom: 1px solid #e6e6e6;
  padding: 0 24px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.05);
}

.header-left {
  display: flex;
  align-items: center;
}

.header-left .el-breadcrumb {
  font-size: 14px;
}

.header-left .el-breadcrumb__item {
  color: #606266;
}

.header-left .el-breadcrumb__inner {
  color: #606266;
}

.header-left .el-breadcrumb__item:last-child .el-breadcrumb__inner {
  color: #409EFF;
  font-weight: 500;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 16px;
}

.notice-icon {
  cursor: pointer;
  padding: 8px;
  border-radius: 50%;
  transition: background-color 0.2s;
}

.notice-icon:hover {
  background-color: #f5f5f5;
}

.user-dropdown {
  margin-left: 8px;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  padding: 6px 12px;
  border-radius: 8px;
  transition: background-color 0.2s;
}

.user-info:hover {
  background-color: #f5f5f5;
}

.username {
  font-size: 14px;
  color: #303133;
  font-weight: 500;
}

/* 主内容区样式 */
.layout-main {
  padding: 0;
  background-color: #f0f2f5;
}

.content-card {
  margin: 16px;
  border-radius: 8px;
  min-height: calc(100vh - 128px);
}

.content-card :deep(.el-card__body) {
  padding: 24px;
}
</style>
