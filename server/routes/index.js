const express = require('express');
const authController = require('../controllers/auth');
const roleController = require('../controllers/role');
const customerController = require('../controllers/customer');
const engineerController = require('../controllers/engineer');
const orderController = require('../controllers/order');
const scheduleController = require('../controllers/schedule');
const statsController = require('../controllers/stats');

const router = express.Router();

// ===== 认证相关 =====
// 登录（后台管理PC端）
router.post('/login', authController.login);
// 获取当前用户信息
router.get('/user', authController.getCurrentUser);
// 小程序统一登录（自动识别管理员/工程师）
router.post('/auth/mini-login', authController.miniProgramLogin);
// 工程师登录（小程序端，兼容保留）
router.post('/auth/engineer-login', authController.engineerLogin);
// 发送验证码
router.post('/auth/send-code', authController.sendCode);

// ===== 用户管理 =====
// 获取用户列表
router.get('/users', authController.getUserList);
// 获取用户详情
router.get('/users/:id', authController.getUserDetail);
// 创建用户
router.post('/users', authController.createUser);
// 更新用户
router.put('/users/:id', authController.updateUser);
// 更新用户密码
router.put('/users/:id/password', authController.updateUserPassword);
// 删除用户
router.delete('/users/:id', authController.deleteUser);

// ===== 角色管理 =====
// 获取角色列表
router.get('/roles', roleController.getRoleList);
// 获取菜单列表
router.get('/menus', roleController.getMenuList);
// 获取角色详情
router.get('/roles/:id', roleController.getRoleDetail);
// 保存角色权限
router.put('/roles/:id/menus', roleController.saveRoleMenus);
// 创建角色
router.post('/roles', roleController.createRole);
// 更新角色
router.put('/roles/:id', roleController.updateRole);
// 删除角色
router.delete('/roles/:id', roleController.deleteRole);

// ===== 工程师管理 =====
// 获取工程师角色列表
router.get('/engineers/roles', engineerController.getEngineerRoles);
// 创建工程师角色
router.post('/engineers/roles', engineerController.createEngineerRole);
// 更新工程师角色
router.put('/engineers/roles/:id', engineerController.updateEngineerRole);
// 删除工程师角色
router.delete('/engineers/roles/:id', engineerController.deleteEngineerRole);
// 获取工程师列表
router.get('/engineers', engineerController.getEngineerList);
// 创建工程师
router.post('/engineers', engineerController.createEngineer);
// 获取可用工程师列表（必须在 /engineers/:id 之前）
router.get('/engineers/available', orderController.getAvailableEngineers);
// 获取工程师详情
router.get('/engineers/:id', engineerController.getEngineerDetail);
// 更新工程师
router.put('/engineers/:id', engineerController.updateEngineer);
// 删除工程师
router.delete('/engineers/:id', engineerController.deleteEngineer);

// ===== 工单管理 =====
// 获取工单列表
router.get('/orders', orderController.getOrderList);
// 获取工单详情
router.get('/orders/:id', orderController.getOrderDetail);
// 创建工单
router.post('/orders', orderController.createOrder);
// 更新工单
router.put('/orders/:id', orderController.updateOrder);
// 删除工单
router.delete('/orders/:id', orderController.deleteOrder);
// 分配工单
router.put('/orders/:id/assign', orderController.assignOrder);
// 更新工单状态
router.put('/orders/:id/status', orderController.updateOrderStatus);
// 添加处理记录
router.post('/orders/:id/records', orderController.addOrderRecord);
// 获取可用工程师列表
router.get('/engineers/available', orderController.getAvailableEngineers);
// 获取工程师的工单列表（小程序端）
router.get('/engineer/:id/orders', orderController.getEngineerOrders);
// 工程师接单
router.put('/orders/:id/accept', orderController.acceptOrder);
// 工程师拒绝接单
router.put('/orders/:id/reject', orderController.rejectOrder);
// 工程师添加处理记录
router.post('/orders/:id/engineer-records', orderController.engineerAddRecord);

// ===== 排班管理 =====
// 获取排班列表
router.get('/schedules', scheduleController.getScheduleList);
// 获取排班详情
router.get('/schedules/:id', scheduleController.getScheduleDetail);
// 创建排班
router.post('/schedules', scheduleController.createSchedule);
// 批量创建排班
router.post('/schedules/batch', scheduleController.batchCreateSchedule);
// 更新排班
router.put('/schedules/:id', scheduleController.updateSchedule);
// 删除排班
router.delete('/schedules/:id', scheduleController.deleteSchedule);
// 批量删除排班
router.post('/schedules/batch-delete', scheduleController.batchDeleteSchedule);
// 获取可用日期
router.get('/schedules/available-dates', scheduleController.getAvailableDates);

// ===== 客户管理 =====
// 获取客户列表（分页）
router.get('/customers', customerController.getCustomerList);
// 获取所有客户（下拉选择框用）
router.get('/customers/all', customerController.getAllCustomers);
// 获取客户详情
router.get('/customers/:id', customerController.getCustomerDetail);
// 创建客户
router.post('/customers', customerController.createCustomer);
// 更新客户
router.put('/customers/:id', customerController.updateCustomer);
// 删除客户
router.delete('/customers/:id', customerController.deleteCustomer);

// ===== 统计分析 =====
// 获取工单统计数据
router.get('/stats/order', statsController.getOrderStats);
// 获取趋势数据
router.get('/stats/trend', statsController.getTrendStats);
// 获取工程师工作量
router.get('/stats/engineer', statsController.getEngineerWorkload);
// 获取分类统计
router.get('/stats/category', statsController.getCategoryStats);

module.exports = router;
