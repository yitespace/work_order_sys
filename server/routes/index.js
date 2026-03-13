const express = require('express');
const authController = require('../controllers/auth');
const roleController = require('../controllers/role');
const engineerController = require('../controllers/engineer');

const router = express.Router();

// ===== 认证相关 =====
// 登录
router.post('/login', authController.login);
// 获取当前用户信息
router.get('/user', authController.getCurrentUser);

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
// 获取工程师角色列表（必须在 /:id 路由之前）
router.get('/engineers/roles', engineerController.getEngineerRoles);
// 获取工程师列表
router.get('/engineers', engineerController.getEngineerList);
// 创建工程师
router.post('/engineers', engineerController.createEngineer);
// 分配角色给工程师
router.put('/engineers/:id/role', engineerController.assignRoleToEngineer);
// 获取工程师权限
router.get('/engineers/:id/permissions', engineerController.getEngineerPermissions);
// 获取工程师详情
router.get('/engineers/:id', engineerController.getEngineerDetail);
// 更新工程师
router.put('/engineers/:id', engineerController.updateEngineer);
// 删除工程师
router.delete('/engineers/:id', engineerController.deleteEngineer);

module.exports = router;
