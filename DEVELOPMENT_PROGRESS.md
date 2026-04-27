# 工单系统开发进度

**更新日期**: 2026-03-14

## 已完成功能模块

### 1. 数据库结构 ✅
- 系统用户表 (`sys_user`)
- 系统角色表 (`sys_role`)
- 工程师表 (`engineer`)
- 工程师角色表 (`engineer_role`)
- 工单表 (`work_order`)
- 处理记录表 (`order_record`)
- 排班表 (`schedule`)

**文件位置**: `server/db/create_tables.sql`

---

### 2. 工程师管理模块 ✅

#### 后端实现
- **控制器**: `server/controllers/engineer.js`
  - `getEngineerList` - 获取工程师列表（支持分页、筛选）
  - `getEngineerDetail` - 获取工程师详情
  - `createEngineer` - 创建工程师
  - `updateEngineer` - 更新工程师
  - `deleteEngineer` - 删除工程师
- **工程师角色管理**:
  - `getEngineerRoles` - 获取工程师角色列表
  - `createEngineerRole` - 创建工程师角色
  - `updateEngineerRole` - 更新工程师角色
  - `deleteEngineerRole` - 删除工程师角色

#### 前端实现
- **API 定义**: `admin/src/api/auth.ts`
- **工程师列表页面**: `admin/src/views/engineers/EngineerList.vue`
  - 工程师列表展示（支持按角色、状态筛选）
  - 新建/编辑工程师对话框
  - 角色选择（关联 `engineer_role` 表）
- **工程师角色管理页面**: `admin/src/views/engineers/EngineerRole.vue`
  - 角色列表展示
  - 角色等级配置（Level 1-10）
  - 新建/编辑/删除角色

---

### 3. 工单管理模块 ✅

#### 后端实现
- **控制器**: `server/controllers/order.js`
  - `getOrderList` - 获取工单列表（支持搜索、分页）
  - `getOrderDetail` - 获取工单详情（含处理记录）
  - `createOrder` - 创建工单（自动生成工单编号）
  - `updateOrder` - 更新工单
  - `deleteOrder` - 删除工单
  - `assignOrder` - 分配工单给工程师
  - `updateOrderStatus` - 更新工单状态
  - `addOrderRecord` - 添加处理记录
  - `getAvailableEngineers` - 获取可用工程师列表

#### 前端实现
- **API 定义**: `admin/src/api/order.ts`
- **工单列表页面**: `admin/src/views/orders/OrderList.vue`
  - 工单列表表格（显示工单号、标题、优先级、状态等）
  - 搜索功能（按标题、状态、优先级筛选）
  - 新建/编辑工单对话框
  - 工单详情对话框（含处理记录时间线）
  - 分配工单对话框（选择工程师）
  - 分页功能

---

### 4. 排班管理模块 ✅

#### 后端实现
- **控制器**: `server/controllers/schedule.js`
  - `getScheduleList` - 获取排班列表（支持分页、筛选）
  - `getScheduleDetail` - 获取排班详情
  - `createSchedule` - 创建排班
  - `batchCreateSchedule` - 批量创建排班
  - `updateSchedule` - 更新排班
  - `deleteSchedule` - 删除排班
  - `batchDeleteSchedule` - 批量删除排班
  - `getAvailableDates` - 获取可用日期

#### 前端实现
- **API 定义**: `admin/src/api/schedule.ts`
- **排班管理页面**: `admin/src/views/schedule/ScheduleList.vue`
  - 排班列表展示（支持按工程师、日期范围筛选）
  - 新建/编辑排班对话框
  - 批量排班功能（选择日期范围批量创建）
  - 班次类型选择（早班/午班/晚班/全天班）
  - 是否值班切换

---

### 5. 统计分析模块 ✅

#### 后端实现
- **控制器**: `server/controllers/stats.js`
  - `getOrderStats` - 获取工单统计数据（总数、状态分布、优先级分布等）
  - `getTrendStats` - 获取趋势数据（创建/完成趋势）
  - `getEngineerWorkload` - 获取工程师工作量统计
  - `getCategoryStats` - 获取分类统计

#### 前端实现
- **API 定义**: `admin/src/api/stats.ts`
- **统计分析页面**: `admin/src/views/stats/StatsView.vue`
  - 核心指标卡片（工单总数、完成率、平均完成时长、按时完成率）
  - 工单趋势图（ECharts 折线图）
  - 状态分布图（ECharts 饼图）
  - 优先级分布图（ECharts 环形图）
  - 工程师工作量排行（ECharts 柱状图）
  - 工程师工作量详情表格

---

### 6. Dashboard 工作台 ✅

#### 前端实现
- **页面**: `admin/src/views/Dashboard.vue`
  - 欢迎语（显示当前用户姓名）
  - 数据统计卡片（待处理、处理中、已完成工单、工程师人数）
  - 工单状态分布（进度条展示）
  - 快捷入口（创建工单、工程师管理、排班管理、统计报表）
  - 最近工单动态表格

---

## 路由配置

### 已配置路由
| 路径 | 组件 | 说明 |
|------|------|------|
| `/dashboard` | `Dashboard.vue` | 工作台首页 |
| `/orders` | `OrderList.vue` | 工单管理 |
| `/engineers/list` | `EngineerList.vue` | 工程师列表 |
| `/engineers/role` | `EngineerRole.vue` | 工程师角色配置 |
| `/schedule` | `ScheduleList.vue` | 排班管理 |
| `/stats` | `StatsView.vue` | 统计分析 |
| `/system/account` | `AccountManage.vue` | 账号管理 |
| `/system/role` | `RoleManage.vue` | 角色管理 |

---

## API 路由

### 工程师管理
- `GET /engineers` - 获取工程师列表
- `GET /engineers/:id` - 获取工程师详情
- `POST /engineers` - 创建工程师
- `PUT /engineers/:id` - 更新工程师
- `DELETE /engineers/:id` - 删除工程师

### 工程师角色管理
- `GET /engineers/roles` - 获取工程师角色列表
- `POST /engineers/roles` - 创建工程师角色
- `PUT /engineers/roles/:id` - 更新工程师角色
- `DELETE /engineers/roles/:id` - 删除工程师角色

### 工单管理
- `GET /orders` - 获取工单列表
- `GET /orders/:id` - 获取工单详情
- `POST /orders` - 创建工单
- `PUT /orders/:id` - 更新工单
- `DELETE /orders/:id` - 删除工单
- `PUT /orders/:id/assign` - 分配工单
- `PUT /orders/:id/status` - 更新工单状态
- `POST /orders/:id/records` - 添加处理记录
- `GET /engineers/available` - 获取可用工程师

### 排班管理
- `GET /schedules` - 获取排班列表
- `GET /schedules/:id` - 获取排班详情
- `POST /schedules` - 创建排班
- `POST /schedules/batch` - 批量创建排班
- `PUT /schedules/:id` - 更新排班
- `DELETE /schedules/:id` - 删除排班
- `POST /schedules/batch-delete` - 批量删除排班
- `GET /schedules/available-dates` - 获取可用日期

### 统计分析
- `GET /stats/order` - 获取工单统计
- `GET /stats/trend` - 获取趋势数据
- `GET /stats/engineer` - 获取工程师工作量
- `GET /stats/category` - 获取分类统计

---

## 待开发功能

### 小程序端（ uniapp + uview）
- [ ] 工单列表页面
- [ ] 工单详情页面
- [ ] 接单功能
- [ ] 处理工单功能
- [ ] 微信授权登录

### 其他优化
- [ ] 工单附件上传功能
- [ ] 工单导出功能
- [ ] 排班日历视图
- [ ] 消息通知功能

---

## 项目文件结构

```
work_order_sys/
├── admin/                          # 管理后台前端
│   ├── src/
│   │   ├── api/                   # API 定义
│   │   │   ├── auth.ts           # 认证与用户管理 API
│   │   │   ├── order.ts          # 工单管理 API
│   │   │   ├── schedule.ts       # 排班管理 API
│   │   │   └── stats.ts          # 统计分析 API
│   │   ├── views/                # 页面组件
│   │   │   ├── Dashboard.vue     # 工作台
│   │   │   ├── orders/
│   │   │   │   └── OrderList.vue # 工单列表
│   │   │   ├── engineers/
│   │   │   │   ├── EngineerList.vue   # 工程师列表
│   │   │   │   └── EngineerRole.vue   # 角色配置
│   │   │   ├── schedule/
│   │   │   │   └── ScheduleList.vue   # 排班管理
│   │   │   └── stats/
│   │   │       └── StatsView.vue      # 统计分析
│   │   ├── router/
│   │   │   └── index.ts          # 路由配置
│   │   ├── layouts/
│   │   │   └── MainLayout.vue    # 主布局
│   │   └── stores/
│   │       └── user.ts           # 用户状态管理
│   └── package.json
├── server/                        # 后端服务
│   ├── controllers/              # 控制器
│   │   ├── auth.js              # 认证与用户管理
│   │   ├── role.js              # 角色管理
│   │   ├── engineer.js          # 工程师管理
│   │   ├── order.js             # 工单管理
│   │   ├── schedule.js          # 排班管理
│   │   └── stats.js             # 统计分析
│   ├── routes/
│   │   └── index.js             # 路由配置
│   ├── db/
│   │   ├── index.js             # 数据库连接
│   │   ├── create_tables.sql    # 建表脚本
│   │   └── init-db.bat          # Windows 初始化脚本
│   └── app.js                   # Express 应用入口
└── .claude/
    └── rules/
        ├── database.md          # 数据库文档
        └── project.md           # 项目说明
```

---

## 开发说明

### 数据库初始化
```bash
# Windows
server\db\init-db.bat

# Linux/Mac
mysql -u root -p < server/db/init.sql
```

### 启动后端服务
```bash
cd server
npm install
npm start
```

### 启动管理后台前端
```bash
cd admin
npm install
npm run dev
```

### 注意事项
1. 启动前端后需要安装 `echarts` 依赖：
   ```bash
   cd admin
   npm install echarts
   ```

2. 工单编号自动生成规则：`WOYYYYMMDD-XXXX`（日期 + 随机 4 位）

3. 工程师角色等级制度：Level 1-10，数字越大等级越高

4. 班次类型：
   - `morning`: 早班
   - `afternoon`: 午班
   - `night`: 晚班
   - `full`: 全天班
