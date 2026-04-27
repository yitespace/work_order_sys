-- ============================================
-- 工单状态迁移脚本
-- 将工单状态从 5 个改为 4 个：待接单、处理中、已完成、已拒绝
-- 执行方式：mysql -u root -p work_order_sys < migrate_order_status.sql
-- ============================================

-- 1. 将 'assigned' 状态的工单改为 'pending'（待接单）
UPDATE work_order SET status = 'pending' WHERE status = 'assigned';

-- 2. 将 'closed' 状态的工单改为 'completed'（已完成）
UPDATE work_order SET status = 'completed' WHERE status = 'closed';

-- 3. 修改字段枚举类型
ALTER TABLE work_order
MODIFY COLUMN status ENUM('pending', 'processing', 'completed', 'rejected')
DEFAULT 'pending'
COMMENT '状态：pending-待接单，processing-处理中，completed-已完成，rejected-已拒绝';

-- 4. 添加拒绝原因字段（如果需要记录拒绝原因）
ALTER TABLE work_order
ADD COLUMN reject_reason VARCHAR(500) COMMENT '拒绝原因'
AFTER completed_at;

-- ============================================
-- 迁移完成
-- ============================================
