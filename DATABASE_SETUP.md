# 数据库设置指南

## 前提条件

确保已安装 MySQL 5.7+ 或 MySQL 8.0+

## 步骤

### 1. 创建数据库

登录 MySQL 后执行初始化脚本：

```bash
# 方式 1：使用 MySQL 命令行
mysql -u root -p < server/db/init.sql

# 方式 2：登录 MySQL 后手动执行
mysql -u root -p
```

然后在 MySQL 命令行中：

```sql
source E:/project/shengfuhe/work_order_sys1/server/db/init.sql
```

### 2. 验证

```bash
mysql -u root -p -e "USE work_order_sys; SELECT * FROM sys_user;"
```

应该看到默认管理员账号。

## 修改数据库配置

如果数据库密码不是 `root`，请修改 `server/.env` 文件：

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=你的密码
DB_NAME=work_order_sys
```

## 如果未安装 MySQL

1. 下载 MySQL：https://dev.mysql.com/downloads/mysql/
2. 或使用 MySQL 替代品如 MariaDB
3. 或使用 Docker 运行 MySQL：
   ```bash
   docker run -d -p 3306:3306 -e MYSQL_ROOT_PASSWORD=root mysql:8.0
   ```
