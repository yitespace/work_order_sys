-- ============================================
-- 工单系统数据库表结构脚本
-- 执行方式：mysql -u root -p < create_tables.sql
-- ============================================

-- 创建数据库
CREATE DATABASE IF NOT EXISTS work_order_sys DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE work_order_sys;

-- ============================================
-- 1. 系统用户表（管理员）
-- ============================================
CREATE TABLE IF NOT EXISTS `sys_user` (
  `id` INT PRIMARY KEY AUTO_INCREMENT COMMENT '用户 ID',
  `username` VARCHAR(50) NOT NULL UNIQUE COMMENT '用户名',
  `password` VARCHAR(255) NOT NULL COMMENT '密码（bcrypt 加密）',
  `real_name` VARCHAR(50) COMMENT '真实姓名',
  `role` ENUM('admin', 'operator') DEFAULT 'operator' COMMENT '角色：admin-管理员，operator-普通操作员',
  `status` TINYINT DEFAULT 1 COMMENT '状态：1-启用，0-禁用',
  `avatar` VARCHAR(255) COMMENT '头像 URL',
  `phone` VARCHAR(20) COMMENT '手机号',
  `email` VARCHAR(100) COMMENT '邮箱',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='系统用户表';

-- 插入默认管理员账号（密码：admin123）
INSERT INTO `sys_user` (`username`, `password`, `real_name`, `role`)
VALUES ('admin', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', '系统管理员', 'admin')
ON DUPLICATE KEY UPDATE `username`=`username`;

-- ============================================
-- 2. 接单工程师表
-- ============================================
CREATE TABLE IF NOT EXISTS `engineer` (
  `id` INT PRIMARY KEY AUTO_INCREMENT COMMENT '工程师 ID',
  `user_id` INT COMMENT '关联的用户 ID',
  `name` VARCHAR(50) NOT NULL COMMENT '姓名',
  `username` VARCHAR(50) UNIQUE COMMENT '用户名（用于登录）',
  `password` VARCHAR(255) COMMENT '密码（bcrypt 加密）',
  `phone` VARCHAR(20) NOT NULL COMMENT '手机号',
  `wechat_openid` VARCHAR(100) UNIQUE COMMENT '微信 openid',
  `role_id` INT COMMENT '工程师角色 ID',
  `status` TINYINT DEFAULT 1 COMMENT '状态：1-启用，0-禁用',
  `skill_tags` VARCHAR(255) COMMENT '技能标签，逗号分隔',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='接单工程师表';

-- ============================================
-- 3. 工程师角色表
-- ============================================
CREATE TABLE IF NOT EXISTS `engineer_role` (
  `id` INT PRIMARY KEY AUTO_INCREMENT COMMENT '角色 ID',
  `name` VARCHAR(50) NOT NULL COMMENT '角色名称',
  `code` VARCHAR(50) NOT NULL UNIQUE COMMENT '角色编码',
  `description` VARCHAR(255) COMMENT '角色描述',
  `level` INT DEFAULT 1 COMMENT '角色等级（数字越大等级越高）',
  `status` TINYINT DEFAULT 1 COMMENT '状态：1-启用，0-禁用',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='工程师角色表';

-- 插入默认工程师角色
INSERT INTO `engineer_role` (`name`, `code`, `description`, `level`, `status`)
VALUES
  ('初级工程师', 'junior', '初级工程师，可处理基础工单', 1, 1),
  ('中级工程师', 'intermediate', '中级工程师，可处理复杂工单', 2, 1),
  ('高级工程师', 'senior', '高级工程师，可处理所有工单并指导初级工程师', 3, 1)
ON DUPLICATE KEY UPDATE `name`=`name`;

-- 插入默认工程师数据
INSERT INTO `engineer` (`name`, `phone`, `role_id`, `status`)
VALUES
  ('张工', '13800138001', 3, 1),
  ('李工', '13800138002', 2, 1),
  ('王工', '13800138003', 1, 1)
ON DUPLICATE KEY UPDATE `name`=`name`;

-- ============================================
-- 4. 工单表
-- ============================================
CREATE TABLE IF NOT EXISTS `work_order` (
  `id` INT PRIMARY KEY AUTO_INCREMENT COMMENT '工单 ID',
  `order_no` VARCHAR(50) NOT NULL UNIQUE COMMENT '工单编号',
  `title` VARCHAR(200) NOT NULL COMMENT '工单标题',
  `description` TEXT COMMENT '工单描述',
  `priority` ENUM('low', 'medium', 'high', 'urgent') DEFAULT 'medium' COMMENT '优先级',
  `status` ENUM('pending', 'processing', 'completed', 'rejected') DEFAULT 'pending' COMMENT '状态：pending-待接单，processing-处理中，completed-已完成，rejected-已拒绝',
  `category` VARCHAR(50) COMMENT '工单分类',
  `reporter_id` INT COMMENT '报单人 ID',
  `engineer_id` INT COMMENT '接单工程师 ID',
  `location` VARCHAR(255) COMMENT '地点',
  `contact_name` VARCHAR(50) COMMENT '联系人',
  `contact_phone` VARCHAR(20) COMMENT '联系电话',
  `attachments` JSON COMMENT '附件列表',
  `deadline` DATETIME COMMENT '截止时间',
  `completed_at` DATETIME COMMENT '完成时间',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='工单表';

-- ============================================
-- 5. 处理记录表
-- ============================================
CREATE TABLE IF NOT EXISTS `order_record` (
  `id` INT PRIMARY KEY AUTO_INCREMENT COMMENT '记录 ID',
  `order_id` INT NOT NULL COMMENT '工单 ID',
  `user_id` INT COMMENT '操作人 ID',
  `user_type` ENUM('admin', 'engineer') DEFAULT 'admin' COMMENT '操作人类型',
  `action` VARCHAR(50) COMMENT '操作类型',
  `content` TEXT COMMENT '处理内容',
  `attachments` JSON COMMENT '附件',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='处理记录表';

-- ============================================
-- 6. 排班表
-- ============================================
CREATE TABLE IF NOT EXISTS `schedule` (
  `id` INT PRIMARY KEY AUTO_INCREMENT COMMENT '排班 ID',
  `engineer_id` INT NOT NULL COMMENT '工程师 ID',
  `shift_date` DATE NOT NULL COMMENT '排班日期',
  `shift_type` ENUM('morning', 'afternoon', 'night', 'full') COMMENT '班次类型',
  `is_working` TINYINT DEFAULT 1 COMMENT '是否值班',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  UNIQUE KEY `uk_engineer_date` (`engineer_id`, `shift_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='排班表';

-- ============================================
-- 脚本执行完成
-- ============================================
