# 生产环境部署快速脚本

## 一、本地打包步骤

### 1. 打包管理后台前端

```bash
# 进入管理后台目录
cd admin

# 安装依赖（如果还没安装）
npm install

# 构建生产版本
npm run build

# 打包完成后，dist 目录即为需要上传的文件
```

打包后的文件位置：`admin/dist/`

### 2. 打包小程序端

```bash
# 进入小程序目录
cd miniprogram

# 安装依赖（如果还没安装）
npm install

# 构建生产版本
npm run build:mp-weixin

# 打包完成后，dist/build/mp-weixin 目录即为需要上传的文件
```

打包后的文件位置：`miniprogram/dist/build/mp-weixin/`

### 3. 准备后端代码

```bash
# 进入后端目录
cd server

# 安装生产环境依赖
npm install --production

# 复制配置文件
cp .env.production .env
```

**注意**：后端代码不需要打包，直接上传源码到服务器后在服务器上安装依赖即可。

---

## 二、上传到服务器

### 1. 创建网站目录结构

在宝塔面板中，网站根目录建议结构：

```
/www/wwwroot/workorder.yourdomain.com/
├── admin/          # 管理后台前端（上传 dist 目录内容）
├── server/         # 后端服务（上传 server 目录所有文件）
└── .env            # 环境变量配置
```

### 2. 使用 FTP 或宝塔文件管理器上传

#### 方式一：使用宝塔文件管理器
1. 登录宝塔面板
2. 进入「文件」，找到网站根目录
3. 直接拖拽上传打包好的文件

#### 方式二：使用 FTP 工具（推荐 FileZilla）
- 主机：你的服务器 IP
- 端口：21（FTP）或 22（SFTP）
- 用户名/密码：你的 FTP 账号

### 3. 上传文件清单

| 目录 | 上传内容 | 目标位置 |
|------|----------|----------|
| 管理后台 | `admin/dist/*` | `/www/wwwroot/workorder.yourdomain.com/admin/` |
| 小程序 | `miniprogram/dist/build/mp-weixin/*` | 本地开发使用，生产环境需配置服务器域名 |
| 后端 | `server/`（全部） | `/www/wwwroot/workorder.yourdomain.com/server/` |

---

## 三、服务器配置步骤

### 1. 配置环境变量

编辑 `/www/wwwroot/workorder.yourdomain.com/server/.env`：

```bash
# 数据库配置
DB_HOST=localhost
DB_PORT=3306
DB_USER=你的数据库用户名
DB_PASSWORD=你的数据库密码
DB_NAME=work_order_sys

# JWT 密钥（重要：请修改为随机字符串）
JWT_SECRET=your-random-secret-key-$(date +%s)-change-this

# 服务器端口
PORT=3000

# 微信小程序配置
WECHAT_APPID=你的小程序 AppID
WECHAT_APP_SECRET=你的小程序 AppSecret

# 环境标识
NODE_ENV=production
```

### 2. 安装后端依赖

```bash
cd /www/wwwroot/workorder.yourdomain.com/server
npm install --production
```

### 3. 初始化数据库

在宝塔面板中：
1. 进入「数据库」
2. 点击「管理」进入 phpMyAdmin
3. 导入 `server/db/create_tables.sql` 文件

或执行 SQL 命令：

```bash
mysql -u 用户名 -p 数据库名 < /www/wwwroot/workorder.yourdomain.com/server/db/create_tables.sql
```

### 4. 启动后端服务

```bash
# 安装 PM2（如果还没安装）
npm install -g pm2

# 启动服务
pm2 start /www/wwwroot/workorder.yourdomain.com/server/app.js --name work-order-server

# 设置开机自启
pm2 startup
pm2 save
```

### 5. 配置 Nginx 反向代理

在宝塔面板中：
1. 进入「网站」
2. 点击网站设置 → 「反向代理」
3. 添加反向代理：
   - 代理名称：`nodejs-api`
   - 目标 URL：`http://127.0.0.1:3000`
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
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection 'upgrade';
    proxy_cache_bypass $http_upgrade;
}

location /admin {
    root /www/wwwroot/workorder.yourdomain.com;
    index index.html;
    try_files $uri $uri/ /admin/index.html;
}
```

### 6. 配置 HTTPS（推荐）

在宝塔面板中：
1. 进入「网站」
2. 点击网站设置 → 「SSL」
3. 申请免费 SSL 证书（Let's Encrypt）
4. 强制 HTTPS

### 7. 配置防火墙

在宝塔面板中：
1. 进入「安全」
2. 只开放必要端口：
   - 80（HTTP）
   - 443（HTTPS）
   - 3306（MySQL，建议只允许本地访问）

**不要开放 3000 端口**，后端服务通过 Nginx 反向代理访问。

---

## 四、小程序配置

### 1. 配置服务器域名

登录微信小程序后台：
1. 进入「开发」→「开发管理」→「开发设置」
2. 服务器域名配置：
   - request 合法域名：`https://你的域名.com`
   - uploadFile 合法域名：`https://你的域名.com`
   - downloadFile 合法域名：`https://你的域名.com`

### 2. 修改小程序请求地址

编辑 `miniprogram/src/utils/request.ts`，生产环境需要配置完整 URL：

```typescript
const http = new Request({
  baseURL: 'https://你的域名.com/api',  // 改为你的生产域名
  timeout: 10000,
  header: {
    'Content-Type': 'application/json'
  }
})
```

或者使用条件编译区分开发和生产环境：

```typescript
const http = new Request({
  baseURL: process.env.NODE_ENV === 'production'
    ? 'https://你的域名.com/api'
    : '/api',
  timeout: 10000,
  header: {
    'Content-Type': 'application/json'
  }
})
```

### 3. 重新打包小程序

```bash
cd miniprogram
npm run build:mp-weixin
```

在微信开发者工具中：
1. 导入 `dist/build/mp-weixin` 目录
2. 配置正确的 AppID
3. 上传代码并提交审核

---

## 五、验证部署

### 检查清单

- [ ] 后端服务是否运行：`pm2 list`
- [ ] 数据库连接是否正常
- [ ] Nginx 反向代理是否生效
- [ ] 管理后台是否可访问：`https://你的域名.com/admin`
- [ ] 后端 API 是否可访问：`https://你的域名.com/api/health`
- [ ] 小程序是否配置服务器域名
- [ ] HTTPS 证书是否生效
- [ ] 防火墙设置是否正确

### 测试 API

```bash
# 测试健康检查
curl https://你的域名.com/api/health

# 预期返回
# {"code": 200, "message": "OK", "data": {"status": "running"}}
```

### 查看日志

```bash
# 后端日志
pm2 logs work-order-server

# Nginx 访问日志
tail -f /www/wwwlogs/你的域名.log

# Nginx 错误日志
tail -f /www/wwwlogs/你的域名.error.log
```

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

### 数据库备份

```bash
# 手动备份数据库
mysqldump -u 用户名 -p 数据库名 > backup_$(date +%Y%m%d).sql

# 建议在宝塔面板设置定时备份任务
```

---

## 七、故障排查

### 后端服务无法启动

```bash
# 查看详细错误
pm2 logs work-order-server --lines 50

# 检查端口占用
netstat -tlnp | grep 3000

# 检查数据库连接
mysql -u 用户名 -p -e "SHOW DATABASES;"
```

### 前端无法访问 API

- 检查 Nginx 反向代理配置是否正确
- 检查后端服务是否运行：`pm2 list`
- 查看浏览器控制台网络请求错误信息
- 检查防火墙是否阻挡请求

### 小程序请求失败

- 检查服务器域名是否在微信小程序后台配置
- 确保使用 HTTPS（生产环境必须）
- 检查请求 URL 是否正确
- 查看微信开发者工具调试控制台

---

## 八、安全建议

1. **修改默认密码**：admin 账号默认密码必须修改
2. **JWT 密钥**：使用随机生成的复杂字符串
3. **数据库密码**：使用强密码，不要使用默认密码
4. **定期备份**：使用宝塔定时备份数据库和代码
5. **日志监控**：定期检查错误日志
6. **更新依赖**：定期检查并更新 npm 依赖包

---

## 联系方式

如遇到问题，请检查日志文件获取更多错误信息。
