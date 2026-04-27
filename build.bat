@echo off
chcp 65001 >nul
echo ========================================
echo   工单系统 - 生产环境打包脚本
echo ========================================
echo.

:: 检查 Node.js
node --version >nul 2>&1
if errorlevel 1 (
    echo [错误] 未检测到 Node.js，请先安装 Node.js
    pause
    exit /b 1
)

echo [信息] Node.js 版本:
node --version
echo.

:: 1. 打包管理后台
echo ========================================
echo   步骤 1: 打包管理后台前端
echo ========================================
echo.

cd /d "%~dp0admin"
if not exist "package.json" (
    echo [错误] admin/package.json 不存在
    pause
    exit /b 1
)

echo [信息] 安装管理后台依赖...
call npm install

echo [信息] 构建管理后台生产版本...
call npm run build

if not exist "dist" (
    echo [错误] 构建失败，dist 目录不存在
    pause
    exit /b 1
)

echo [成功] 管理后台打包完成
echo.

:: 2. 打包小程序端
echo ========================================
echo   步骤 2: 打包小程序端
echo ========================================
echo.

cd /d "%~dp0miniprogram"
if not exist "package.json" (
    echo [错误] miniprogram/package.json 不存在
    pause
    exit /b 1
)

echo [信息] 安装小程序依赖...
call npm install

echo [信息] 构建小程序生产版本...
call npm run build:mp-weixin

if not exist "dist\build\mp-weixin" (
    echo [错误] 构建失败，dist/build/mp-weixin 目录不存在
    pause
    exit /b 1
)

echo [成功] 小程序端打包完成
echo.

:: 3. 准备后端代码
echo ========================================
echo   步骤 3: 准备后端代码
echo ========================================
echo.

cd /d "%~dp0server"
if not exist "package.json" (
    echo [错误] server/package.json 不存在
    pause
    exit /b 1
)

echo [信息] 安装后端生产环境依赖...
call npm install --production

echo [信息] 复制生产环境配置...
if exist ".env.production" (
    copy /Y ".env.production" ".env"
    echo [成功] 已复制 .env.production 到 .env
) else (
    echo [警告] .env.production 不存在，请手动配置 .env 文件
)

echo.

:: 完成
echo ========================================
echo   打包完成！
echo ========================================
echo.
echo 请上传以下目录到服务器：
echo.
echo   1. 管理后台：admin/dist/  →  /www/wwwroot/你的域名/admin/
echo   2. 小程序：miniprogram/dist/build/mp-weixin/  →  微信开发者工具
echo   3. 后端服务：server/  →  /www/wwwroot/你的域名/server/
echo.
echo 详细部署步骤请查看 DEPLOY_STEPS.md
echo.
pause
