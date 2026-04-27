# 工单系统数据库结构文档

## 数据库信息

- **数据库名称**: `work_order_sys`
- **字符集**: `utf8mb4`
- **排序规则**: `utf8mb4_unicode_ci`

## 数据表清单

| 表名 | 说明 |
|------|------|
| `sys_user` | 系统用户表（管理员） |
| `sys_role` | 系统角色表 |
| `customer` | 客户表 |
| `engineer` | 接单工程师表 |
| `engineer_role` | 工程师角色表 |
| `work_order` | 工单表 |
| `order_record` | 处理记录表 |
| `schedule` | 排班表 |

---

## 表结构详情

### 1. sys_user - 系统用户表

存储后台管理系统用户（管理员/操作员）信息。

| 字段 | 类型 | 说明 | 约束 |
|------|------|------|------|
| id | INT | 用户 ID | PRIMARY KEY, AUTO_INCREMENT |
| username | VARCHAR(50) | 用户名 | UNIQUE, NOT NULL |
| password | VARCHAR(255) | 密码（bcrypt 加密） | NOT NULL |
| real_name | VARCHAR(50) | 真实姓名 | - |
| role | ENUM | 角色：admin/operator | DEFAULT 'operator' |
| status | TINYINT | 状态：1-启用，0-禁用 | DEFAULT 1 |
| avatar | VARCHAR(255) | 头像 URL | - |
| phone | VARCHAR(20) | 手机号 | - |
| email | VARCHAR(100) | 邮箱 | - |
| created_at | TIMESTAMP | 创建时间 | DEFAULT CURRENT_TIMESTAMP |
| updated_at | TIMESTAMP | 更新时间 | ON UPDATE CURRENT_TIMESTAMP |

**默认账号**:
- 用户名：`admin`
- 密码：`admin123`
- 角色：`admin`

---

### 2. sys_role - 系统角色表

存储后台管理系统的角色信息。

| 字段 | 类型 | 说明 | 约束 |
|------|------|------|------|
| id | INT | 角色 ID | PRIMARY KEY, AUTO_INCREMENT |
| name | VARCHAR(50) | 角色名称 | NOT NULL |
| code | VARCHAR(50) | 角色编码 | UNIQUE, NOT NULL |
| description | VARCHAR(255) | 角色描述 | - |
| menus | JSON | 菜单权限列表 | - |
| status | TINYINT | 状态：1-启用，0-禁用 | DEFAULT 1 |
| created_at | TIMESTAMP | 创建时间 | DEFAULT CURRENT_TIMESTAMP |
| updated_at | TIMESTAMP | 更新时间 | ON UPDATE CURRENT_TIMESTAMP |

**默认角色**:
- `admin`: 超级管理员（全部权限）
- `operator`: 普通操作员（基础权限）

---

### 3. engineer - 接单工程师表

存储小程序端接单工程师的信息。

| 字段 | 类型 | 说明 | 约束 |
|------|------|------|------|
| id | INT | 工程师 ID | PRIMARY KEY, AUTO_INCREMENT |
| user_id | INT | 关联的系统用户 ID | - |
| name | VARCHAR(50) | 姓名 | NOT NULL |
| username | VARCHAR(50) | 用户名（用于登录） | UNIQUE |
| password | VARCHAR(255) | 密码（bcrypt 加密） | - |
| phone | VARCHAR(20) | 手机号 | NOT NULL |
| wechat_openid | VARCHAR(100) | 微信 openid | UNIQUE |
| role_id | INT | 工程师角色 ID | - |
| status | TINYINT | 状态：1-启用，0-禁用 | DEFAULT 1 |
| avatar | VARCHAR(255) | 头像 URL | - |
| skill_tags | VARCHAR(255) | 技能标签（逗号分隔） | - |
| created_at | TIMESTAMP | 创建时间 | DEFAULT CURRENT_TIMESTAMP |
| updated_at | TIMESTAMP | 更新时间 | ON UPDATE CURRENT_TIMESTAMP |

---

### 4. customer - 客户表

存储客户信息。

| 字段 | 类型 | 说明 | 约束 |
|------|------|------|------|
| id | INT | 客户 ID | PRIMARY KEY, AUTO_INCREMENT |
| name | VARCHAR(100) | 客户名称 | NOT NULL |
| contact_name | VARCHAR(50) | 联系人姓名 | - |
| contact_phone | VARCHAR(20) | 联系电话 | - |
| address | VARCHAR(255) | 客户地址 | - |
| status | TINYINT | 状态：1-启用，0-禁用 | DEFAULT 1 |
| remark | TEXT | 备注 | - |
| created_at | TIMESTAMP | 创建时间 | DEFAULT CURRENT_TIMESTAMP |
| updated_at | TIMESTAMP | 更新时间 | ON UPDATE CURRENT_TIMESTAMP |

---

### 5. engineer_role - 工程师角色表

存储工程师的角色/等级信息。

| 字段 | 类型 | 说明 | 约束 |
|------|------|------|------|
| id | INT | 角色 ID | PRIMARY KEY, AUTO_INCREMENT |
| name | VARCHAR(50) | 角色名称 | NOT NULL |
| code | VARCHAR(50) | 角色编码 | UNIQUE, NOT NULL |
| description | VARCHAR(255) | 角色描述 | - |
| level | INT | 角色等级（数字越大等级越高） | DEFAULT 1 |
| status | TINYINT | 状态：1-启用，0-禁用 | DEFAULT 1 |
| created_at | TIMESTAMP | 创建时间 | DEFAULT CURRENT_TIMESTAMP |
| updated_at | TIMESTAMP | 更新时间 | ON UPDATE CURRENT_TIMESTAMP |

**默认角色**:
- `junior`: 初级工程师（Level 1）
- `intermediate`: 中级工程师（Level 2）
- `senior`: 高级工程师（Level 3）

---

### 6. work_order - 工单表

存储工单的基本信息和处理状态。

| 字段 | 类型 | 说明 | 约束 |
|------|------|------|------|
| id | INT | 工单 ID | PRIMARY KEY, AUTO_INCREMENT |
| customer_id | INT | 客户 ID | - |
| order_no | VARCHAR(50) | 工单编号 | UNIQUE, NOT NULL |
| title | VARCHAR(200) | 工单标题 | NOT NULL |
| description | TEXT | 工单描述 | - |
| priority | ENUM | 优先级：low/medium/high/urgent | DEFAULT 'medium' |
| status | ENUM | 状态：pending/assigned/processing/completed/closed/rejected/transferred | DEFAULT 'pending' |
| category | VARCHAR(50) | 工单分类 | - |
| reporter_id | INT | 报单人 ID | - |
| engineer_id | INT | 接单工程师 ID | - |
| location | VARCHAR(255) | 地点 | - |
| contact_name | VARCHAR(50) | 联系人 | - |
| contact_phone | VARCHAR(20) | 联系电话 | - |
| attachments | JSON | 附件列表 | - |
| start_time | DATETIME | 工单开始时间 | - |
| deadline | DATETIME | 截止时间 | - |
| completed_at | DATETIME | 完成时间 | - |
| created_at | TIMESTAMP | 创建时间 | DEFAULT CURRENT_TIMESTAMP |
| updated_at | TIMESTAMP | 更新时间 | ON UPDATE CURRENT_TIMESTAMP |

**工单状态说明**:
- `pending`: 待接单
- `assigned`: 已派单（已分配工程师）
- `processing`: 处理中
- `completed`: 已完成
- `closed`: 已关闭
- `rejected`: 已拒绝
- `transferred`: 已转派

**优先级说明**:
- `low`: 低
- `medium`: 中
- `high`: 高
- `urgent`: 紧急

---

### 7. order_record - 处理记录表

存储工单的处理历史和操作记录。

| 字段 | 类型 | 说明 | 约束 |
|------|------|------|------|
| id | INT | 记录 ID | PRIMARY KEY, AUTO_INCREMENT |
| order_id | INT | 工单 ID | NOT NULL |
| user_id | INT | 操作人 ID | - |
| user_type | ENUM | 操作人类型：admin/engineer | DEFAULT 'admin' |
| action | VARCHAR(50) | 操作类型 | - |
| content | TEXT | 处理内容 | - |
| attachments | JSON | 附件 | - |
| created_at | TIMESTAMP | 创建时间 | DEFAULT CURRENT_TIMESTAMP |

---

### 8. schedule - 排班表

存储工程师的排班信息。

| 字段 | 类型 | 说明 | 约束 |
|------|------|------|------|
| id | INT | 排班 ID | PRIMARY KEY, AUTO_INCREMENT |
| engineer_id | INT | 工程师 ID | NOT NULL |
| shift_date | DATE | 排班日期 | NOT NULL |
| shift_type | ENUM | 班次类型：morning/afternoon/night/full | - |
| is_working | TINYINT | 是否值班 | DEFAULT 1 |
| created_at | TIMESTAMP | 创建时间 | DEFAULT CURRENT_TIMESTAMP |
| updated_at | TIMESTAMP | 更新时间 | ON UPDATE CURRENT_TIMESTAMP |

**班次类型说明**:
- `morning`: 早班
- `afternoon`: 午班
- `night`: 晚班
- `full`: 全天班

**唯一索引**: `uk_engineer_date` (engineer_id, shift_date) - 同一工程师同一天只能有一条排班记录

---

## ER 关系说明

```
sys_user (1) ---- (N) engineer
    │
    └── 通过 user_id 关联（可选）

engineer_role (1) ---- (N) engineer
    │
    └── 通过 role_id 关联

customer (1) ---- (N) work_order
    │
    └── 通过 customer_id 关联

engineer (1) ---- (N) work_order
    │
    └── 通过 engineer_id 关联

work_order (1) ---- (N) order_record
    │
    └── 通过 order_id 关联

engineer (1) ---- (N) schedule
    │
    └── 通过 engineer_id 关联
```

---

## SQL 初始化脚本位置

- 完整初始化脚本：`server/db/init.sql`
- 纯净建表脚本：`server/db/create_tables.sql`
- v2.0 增量更新脚本：`server/db/v2_update.sql`
- Windows 一键执行脚本：`server/db/init-db.bat`

### v2.0 更新内容

- **新增 `customer` 表** - 客户信息管理
- **`engineer` 表新增 `avatar` 字段** - 工程师头像
- **`work_order` 表新增**：
  - `customer_id` - 关联客户
  - `start_time` - 工单开始时间
  - 状态枚举新增 `transferred` - 已转派

## 执行方式

### Windows 系统
```bash
# 方式 1：双击运行批处理脚本
server\db\init-db.bat

# 方式 2：命令行执行
mysql -u root -p < server\db\create_tables.sql
```

### Linux/Mac 系统
```bash
mysql -u root -p < server/db/init.sql
```

---

## 备注

- 所有表使用 `InnoDB` 存储引擎
- 所有表默认使用 `utf8mb4_unicode_ci` 排序规则
- 时间字段统一使用 `TIMESTAMP` 类型，自动记录创建和更新时间
- JSON 字段用于存储数组类型的附件数据
