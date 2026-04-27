# 工程师登录方式迁移指南

## 变更说明

将小程序端工程师登录方式从**微信授权登录**改为**用户名密码登录**。

用户名和密码由管理员在后台管理系统中设置。

---

## 迁移步骤

### 1. 执行数据库迁移脚本

为现有数据库的 `engineer` 表添加 `username` 和 `password` 字段：

```bash
# Windows 系统
cd server\db
mysql -u root -p work_order_sys < migrate_add_engineer_credentials.sql

# 或手动执行
mysql -u root -p work_order_sys < E:\project\shengfuhe\work_order_sys\server\db\migrate_add_engineer_credentials.sql
```

**迁移脚本说明：**
- 添加 `username` 字段（VARCHAR(50), UNIQUE）- 用于登录的用户名
- 添加 `password` 字段（VARCHAR(255)）- bcrypt 加密的密码
- 为已有工程师自动生成默认用户名（格式：`engineer_` + 手机号中间 4 位）

---

### 2. 为现有工程师设置密码

迁移后，已有工程师账号的用户名已自动生成，但密码为空。管理员需要在后台为每个工程师设置密码。

**方式 1：通过后台管理系统设置**
1. 登录后台管理系统
2. 进入「工程师管理」页面
3. 点击「编辑」按钮
4. 在密码字段输入新密码（至少 6 位）
5. 保存

**方式 2：直接执行 SQL（适用于批量初始化）**

```sql
-- 为所有工程师设置默认密码（例如：123456）
-- 注意：这里存储的是 bcrypt 哈希值
UPDATE engineer
SET password = '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy'
WHERE password IS NULL;
-- 默认密码：123456
```

---

### 3. 重启后端服务

确保后端服务已更新：
- `server/controllers/auth.js` - 已添加用户名密码登录逻辑
- `server/controllers/engineer.js` - 已添加 username/password 字段处理

```bash
cd server
npm restart
# 或
node app.js
```

---

### 4. 重新编译小程序

```bash
cd miniprogram
npm run build:mp-weixin
```

---

## 修改内容摘要

### 数据库变更
| 表名 | 新增字段 | 类型 | 说明 |
|------|----------|------|------|
| engineer | username | VARCHAR(50) UNIQUE | 用户名（用于登录） |
| engineer | password | VARCHAR(255) | 密码（bcrypt 加密） |

### 后端 API 变更
**接口路径**: `POST /auth/engineer-login`

**新增请求参数**:
```json
{
  "username": "工程师用户名",
  "password": "密码"
}
```

**响应格式不变**:
```json
{
  "code": 200,
  "message": "登录成功",
  "data": {
    "token": "...",
    "id": 1,
    "name": "张工",
    "phone": "13800138001",
    "role_id": 3,
    "role_name": "高级工程师",
    "status": 1
  }
}
```

### 后台管理系统变更
- 工程师列表页新增「用户名」列显示
- 新增/编辑工程师对话框新增「用户名」和「密码」输入框
- 用户名必填，密码在编辑时可选（留空表示不修改）

### 小程序端变更
- 登录页面从微信授权按钮改为 username/password 输入表单
- 移除微信授权相关逻辑
- 保留向后兼容的微信授权登录代码（可选）

---

## 默认账号示例

迁移后，系统会自动为已有工程师生成默认用户名：

| 姓名 | 手机号 | 默认用户名 | 初始密码 |
|------|--------|-----------|---------|
| 张工 | 13800138001 | engineer_0013 | 需管理员设置 |
| 李工 | 13800138002 | engineer_0012 | 需管理员设置 |
| 王工 | 13800138003 | engineer_0013 | 需管理员设置 |

---

## 注意事项

1. **密码安全**: 密码使用 bcrypt 加密存储，不要明文保存
2. **用户名唯一性**: 用户名必须唯一，重复会报错
3. **向后兼容**: 微信授权登录代码已保留，如需完全移除请手动删除相关代码
4. **生产环境**: 上线前请确保所有工程师都已设置密码

---

## 回滚方案

如需回滚到微信授权登录：

1. 回滚数据库：
```sql
ALTER TABLE engineer DROP COLUMN username;
ALTER TABLE engineer DROP COLUMN password;
```

2. 恢复代码：
```bash
git checkout HEAD -- server/controllers/auth.js
git checkout HEAD -- server/controllers/engineer.js
git checkout HEAD -- miniprogram/src/pages/login/index.vue
git checkout HEAD -- miniprogram/src/stores/user.ts
```

3. 重启服务
