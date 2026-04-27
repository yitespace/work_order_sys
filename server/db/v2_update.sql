-- ============================================
-- 工单系统 v2.0 数据库增量更新脚本
-- 执行方式：mysql -u root -p work_order_sys < v2_update.sql
-- ============================================

USE work_order_sys;

-- ============================================
-- 1. 新增客户表
-- ============================================
CREATE TABLE IF NOT EXISTS `customer` (
  `id` INT PRIMARY KEY AUTO_INCREMENT COMMENT '客户 ID',
  `name` VARCHAR(100) NOT NULL COMMENT '客户名称',
  `contact_name` VARCHAR(50) COMMENT '联系人姓名',
  `contact_phone` VARCHAR(20) COMMENT '联系电话',
  `address` VARCHAR(255) COMMENT '客户地址',
  `status` TINYINT DEFAULT 1 COMMENT '状态：1-启用，0-禁用',
  `remark` TEXT COMMENT '备注',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='客户表';

-- ============================================
-- 2. 修改工程师表 - 增加头像和技能标签字段
-- ============================================
ALTER TABLE `engineer`
ADD COLUMN IF NOT EXISTS `avatar` VARCHAR(255) COMMENT '头像 URL' AFTER `status`;

ALTER TABLE `engineer`
ADD COLUMN IF NOT EXISTS `skill_tags` VARCHAR(255) COMMENT '技能标签（逗号分隔）' AFTER `avatar`;

-- ============================================
-- 3. 修改工单表 - 增加客户关联和开始时间，增加已转派状态
-- ============================================
-- 增加客户 ID 字段
ALTER TABLE `work_order`
ADD COLUMN IF NOT EXISTS `customer_id` INT COMMENT '客户 ID' AFTER `id`;

-- 增加开始时间字段
ALTER TABLE `work_order`
ADD COLUMN IF NOT EXISTS `start_time` DATETIME COMMENT '工单开始时间' AFTER `deadline`;

-- 修改状态枚举，增加 transferred（已转派）
-- 注意：MySQL 需要重建枚举类型
ALTER TABLE `work_order`
MODIFY COLUMN `status` ENUM('pending', 'assigned', 'processing', 'completed', 'closed', 'rejected', 'transferred')
DEFAULT 'pending' COMMENT '状态：pending-待接单，assigned-已派单，processing-处理中，completed-已完成，closed-已关闭，rejected-已拒绝，transferred-已转派';

-- ============================================
-- 4. 更新数据库文档中的表结构
-- 请同步阅读 .claude/rules/database.md 更新
-- ============================================

-- 示例测试数据
INSERT INTO `customer` (`name`, `contact_name`, `contact_phone`, `address`, `status`)
VALUES
  ('盛富科技总部', '刘经理', '13900001111', '北京市朝阳区建国路88号', 1),
  ('盛富科技分公司', '张主管', '13900002222', '上海市浦东新区张江高科技园区', 1),
  ('盛富科技产业园', '李工', '13900003333', '广东省深圳市南山区科技园', 1)
ON DUPLICATE KEY UPDATE `name`=`name`;

-- ============================================
-- 脚本执行完成
-- ============================================
