-- ============================================
-- 工程师表添加用户名和密码字段迁移脚本
-- 执行方式：mysql -u root -p work_order_sys < migrate_add_engineer_credentials.sql
-- ============================================

-- 添加 username 字段（允许 NULL，因为现有数据可能没有）
ALTER TABLE `engineer`
ADD COLUMN `username` VARCHAR(50) UNIQUE COMMENT '用户名（用于登录）'
AFTER `name`;

-- 添加 password 字段
ALTER TABLE `engineer`
ADD COLUMN `password` VARCHAR(255) COMMENT '密码（bcrypt 加密）'
AFTER `username`;

-- 为已有工程师生成默认用户名（使用 phone 字段）
UPDATE `engineer` SET `username` = CONCAT('engineer_', SUBSTRING(`phone`, 4)) WHERE `username` IS NULL;

-- ============================================
-- 迁移完成
-- ============================================
