# 工单管理系统 - 后台管理端

## 快速开始

### 1. 初始化数据库

首先确保 MySQL 已安装并运行，然后执行：

```bash
# 登录 MySQL
mysql -u root -p

# 执行初始化脚本
source server/db/init.sql
```

### 2. 启动后端服务

```bash
cd server
npm run start
```

后端服务将运行在 `http://localhost:3000`

### 3. 启动前端

```bash
cd admin
npm run dev
```

前端将运行在 `http://localhost:5173`

### 4. 登录

打开浏览器访问 `http://localhost:5173/login`

默认账号：
- 用户名：`admin`
- 密码：`admin123`

## 技术栈

### 前端
- Vue 3 + TypeScript
- Element Plus
- Vue Router
- Pinia
- Axios

### 后端
- Node.js + Express
- MySQL + mysql2
- JWT 认证
- bcrypt 密码加密

## 目录结构

```
work_order_sys1/
├── admin/              # 后台管理前端
│   └── src/
│       ├── api/        # API 接口
│       ├── layouts/    # 布局组件
│       ├── router/     # 路由配置
│       ├── stores/     # Pinia 状态管理
│       ├── utils/      # 工具函数
│       ├── views/      # 页面组件
│       ├── App.vue
│       └── main.ts
└── server/             # 后端服务
    ├── controllers/    # 控制器
    ├── db/             # 数据库配置
    ├── routes/         # 路由
    ├── app.js
    └── .env
```
