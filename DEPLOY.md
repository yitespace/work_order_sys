# 工单系统部署指南（宝塔面板）

## 一、项目结构说明

```
work_order_sys/
├── admin/          # 管理后台前端（Vue3 + Element Plus）
├── miniprogram/    # 工程师端小程序（uni-app）
├── server/         # 后端服务（Node.js + Express）
└── server.db/      # SQLite 数据库（如使用 SQLite）
```

## 二、服务器环境要求

- Node.js >= 18.x
- MySQL >= 5.7 或 8.0
- Nginx（宝塔自带）
- PM2（用于 Node.js 进程管理）

## 三、部署步骤

### 步骤 1：在宝塔面板创建网站

1. 登录宝塔面板
2. 点击「网站」→「添加站点」
3. 填写域名（如：`workorder.yourdomain.com`）
4. 根目录选择：`/www/wwwroot/workorder.yourdomain.com`
5. 数据库：选择 MySQL，记录数据库名、用户名、密码
6. PHP 版本：选择「纯静态」
7. 点击「提交」

### 步骤 2：部署后端服务

#### 2.1 上传后端代码

在宝塔网站根目录下创建 `server` 文件夹：
```bash
mkdir /www/wwwroot/workorder.yourdomain.com/server
```

上传 `server` 目录下的所有文件到该文件夹（不包含 node_modules）。

#### 2.2 安装后端依赖

在宝塔面板中打开「终端」或使用 SSH 连接：

```bash
cd /www/wwwroot/workorder.yourdomain.com/server
npm install --production
```

#### 2.3 配置环境变量

编辑 `.env` 文件（见下方「配置文件」部分）：

```bash
# 数据库配置
DB_HOST=localhost
DB_PORT=3306
DB_USER=你的数据库用户名
DB_PASSWORD=你的数据库密码
DB_NAME=你的数据库名

# JWT 密钥（建议修改为随机字符串）
JWT_SECRET=your-random-secret-key-2026

# 服务器端口
PORT=3000
```

#### 2.4 初始化数据库

在宝塔面板打开「数据库」→「root 权限」→ 执行 SQL：

```bash
# 或导入 server/db/create_tables.sql 文件
```

#### 2.5 使用 PM2 启动服务

```bash
# 安装 PM2
npm install -g pm2

# 启动服务
pm2 start /www/wwwroot/workorder.yourdomain.com/server/app.js --name work-order-server

# 设置开机自启
pm2 startup
pm2 save
```

### 步骤 3：部署管理后台前端

#### 3.1 修改 API 地址

编辑 `admin/vite.config.ts`，将代理地址改为你的服务器地址：

```typescript
server: {
  port: 5173,
  proxy: {
    '/api': {
      target: 'http://localhost:3000',  // 本地开发
      changeOrigin: true
    }
  }
}
```

**注意**：生产环境打包需要配置环境变量或修改请求 baseURL。

编辑 `admin/src/utils/request.ts`：

```typescript
const request: AxiosInstance = axios.create({
  baseURL: '/api',  // 使用 Nginx 反向代理
  timeout: 10000
})
```

#### 3.2 打包前端

在本地执行：

```bash
cd admin
npm install
npm run build
```

打包后生成 `admin/dist` 目录。

#### 3.3 上传前端文件

将 `admin/dist` 目录下的所有文件上传到：
```
/www/wwwroot/workorder.yourdomain.com/admin/
```

### 步骤 4：配置 Nginx 反向代理

在宝塔面板中：

1. 点击网站 → 设置 → 反向代理
2. 添加反向代理：
   - 代理名称：`nodejs-server`
   - 目标 URL：`http://localhost:3000`
   - 发送域名：`$host`
   - 代理目录：`/api`

或编辑 Nginx 配置文件，添加：

```nginx
location /api {
    proxy_pass http://127.0.0.1:3000;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
}

location /admin {
    try_files $uri $uri/ /admin/index.html;
}
```

### 步骤 5：小程序配置

小程序需要配置后端服务器域名：

1. 登录微信小程序后台
2. 开发 → 开发管理 → 开发设置
3. 服务器域名配置：
   - request 合法域名：`https://yourdomain.com`

修改小程序请求地址：

编辑 `miniprogram/src/utils/request.ts`：

```typescript
const http = new Request({
  baseURL: 'https://yourdomain.com/api',  // 改为你的域名
  timeout: 10000,
  header: {
    'Content-Type': 'application/json'
  }
})
```

或使用 Nginx 代理（推荐）。

重新打包小程序：

```bash
cd miniprogram
npm run build:mp-weixin
```

在微信开发者工具中导入 `dist/build/mp-weixin`。

---

## 四、配置文件参考

### .env（后端）

```bash
# 数据库配置
DB_HOST=localhost
DB_PORT=3306
DB_USER=workorder
DB_PASSWORD=随机生成的密码
DB_NAME=work_order_sys

# JWT 密钥（建议随机生成）
JWT_SECRET=work-order-jwt-secret-2026-abc123xyz

# 服务器端口
PORT=3000

# 微信小程序配置（生产环境）
WECHAT_APPID=你的小程序 AppID
WECHAT_APP_SECRET=你的小程序 AppSecret
NODE_ENV=production
```

### Nginx 配置示例

```nginx
server {
    listen 80;
    server_name workorder.yourdomain.com;

    # 管理后台前端
    location /admin {
        root /www/wwwroot/workorder.yourdomain.com;
        try_files $uri $uri/ /admin/index.html;
    }

    # API 反向代理
    location /api {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_cache_bypass $http_upgrade;
    }

    # 小程序（如果需要 H5 版本）
    location /miniprogram {
        root /www/wwwroot/workorder.yourdomain.com;
        try_files $uri $uri/ /miniprogram/index.html;
    }
}
```

---

## 五、部署后检查清单

- [ ] 后端服务是否运行：`pm2 list`
- [ ] 数据库连接是否正常
- [ ] Nginx 反向代理是否生效
- [ ] 管理后台是否能访问：`http://yourdomain.com/admin`
- [ ] 后端 API 是否能访问：`http://yourdomain.com/api/health`
- [ ] 小程序是否配置服务器域名

---

## 六、常用命令

### PM2 管理

```bash
# 查看服务状态
pm2 list

# 重启服务
pm2 restart work-order-server

# 停止服务
pm2 stop work-order-server

# 查看日志
pm2 logs work-order-server

# 删除服务
pm2 delete work-order-server
```

### 查看日志

```bash
# 后端日志
tail -f /www/wwwroot/workorder.yourdomain.com/server/logs/app.log

# Nginx 日志
tail -f /www/wwwlogs/workorder.yourdomain.com.error.log
```

---

## 七、安全建议

1. **修改默认密码**：admin 账号默认密码必须修改
2. **配置 HTTPS**：在宝塔面板申请 SSL 证书
3. **防火墙设置**：只开放 80、443 端口，3000 端口仅限本地访问
4. **定期备份**：使用宝塔定时备份数据库和代码

## 八、故障排查

### 问题 1：后端服务无法启动

```bash
# 查看错误日志
pm2 logs work-order-server --lines 50

# 检查端口占用
netstat -tlnp | grep 3000

# 检查数据库连接
mysql -u 用户名 -p -e "SHOW DATABASES;"
```

### 问题 2：前端无法访问 API

- 检查 Nginx 反向代理配置
- 检查后端服务是否运行
- 查看浏览器控制台网络请求

### 问题 3：小程序请求失败

- 检查服务器域名是否在微信小程序后台配置
- 确保使用 HTTPS（生产环境必须）

---

## 联系方式

如遇到问题，请检查日志文件获取更多错误信息。
