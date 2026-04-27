# 工单系统 - 工程师端小程序

## 目录结构

```
miniprogram/
├── src/
│   ├── api/              # API 接口定义
│   │   └── order.ts      # 工单相关 API
│   ├── pages/            # 页面
│   │   ├── home/         # 首页（统计概览）
│   │   ├── index/        # 工单列表页
│   │   ├── login/        # 登录页
│   │   ├── my/           # 个人中心
│   │   └── order-detail/ # 工单详情页
│   ├── static/           # 静态资源
│   │   └── tabbar/       # 底部导航图标
│   ├── stores/           # Pinia 状态管理
│   │   └── user.ts       # 用户状态
│   ├── utils/            # 工具类
│   │   └── request.ts    # HTTP 请求封装
│   ├── App.vue           # 应用入口
│   ├── main.ts           # 入口文件
│   ├── manifest.json     # 应用配置
│   └── pages.json        # 页面配置
├── dist/                 # 构建输出目录
├── package.json
├── vite.config.ts
└── tsconfig.json
```

## 功能模块

### 1. 首页 (`/pages/home/index`)
- 统计概览（待处理/处理中/已完成）
- 快捷功能入口
- 最近工单列表
- 未登录时显示占位数据，点击功能时提示登录

### 2. 登录页 (`/pages/login/index`)
- 微信授权登录（getPhoneNumber）
- 首次登录自动创建工程师账号
- 登录成功后跳转到首页

### 3. 工单列表页 (`/pages/index/index`)
- 工单列表展示
- 状态筛选（全部/待接单/已派单/处理中/已完成）
- 下拉刷新、上拉加载更多
- 快速接单按钮

### 4. 工单详情页 (`/pages/order-detail/index`)
- 工单完整信息展示
- 处理记录时间线
- 操作按钮（根据状态显示）：
  - 确认接单（状态=assigned）
  - 完成工单（状态=processing）
- 添加处理记录

### 5. 个人中心 (`/pages/my/index`)
- 用户信息卡片
- 工单统计（待处理/处理中/已完成）
- 快捷功能入口
- 退出登录

## API 接口

所有接口已配置代理到后端服务器 (`http://localhost:3000/api`)

| 接口 | 方法 | 说明 |
|------|------|------|
| /auth/engineer-login | POST | 工程师登录 |
| /auth/send-code | POST | 发送验证码 |
| /orders | GET | 获取工单列表 |
| /orders/:id | GET | 获取工单详情 |
| /orders/:id/status | PUT | 更新工单状态 |
| /orders/:id/records | POST | 添加工单记录 |

## 运行方式

### 开发环境

```bash
# 安装依赖
npm install

# 启动开发服务器（热重载）
npm run dev:mp-weixin
```

### 构建生产版本

```bash
npm run build:mp-weixin
```

### 微信开发者工具

1. 打开微信开发者工具
2. 导入项目，选择 `dist/build/mp-weixin` 目录
3. 在 `project.config.json` 中配置你的小程序 AppID
4. 编译运行

## 技术栈

- **框架**: uni-app (Vue 3 + TypeScript)
- **UI 库**: uview-plus
- **状态管理**: Pinia
- **HTTP 客户端**: luch-request
- **构建工具**: Vite

## 注意事项

1. 首次运行需要先启动后端服务器
2. 开发环境下验证码固定为 `123456`
3. 需要在 `manifest.json` 中配置小程序 AppID 才能发布
4. 真机调试需要在微信开发者工具中开启服务端口
