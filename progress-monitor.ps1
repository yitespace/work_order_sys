# 工单系统开发进度监控脚本
# 每 2 分钟检查一次 Claude Code 进度并更新进度表

$SESSION_ID = "young-ember"
$PROGRESS_FILE = "E:\project\shengfuhe\work_order_sys\DEV_PROGRESS.md"
$LOG_FILE = "E:\project\shengfuhe\work_order_sys\progress-log.txt"

function Get-ClaudeProgress {
    param($sessionId)
    # 调用 process log 获取进度
    $output = openclaw process log --sessionId $sessionId --limit 500 2>&1
    return $output
}

function Update-ProgressTable {
    param($lastCheckOutput)
    
    $currentTime = Get-Date -Format "yyyy-MM-dd HH:mm"
    
    # 分析输出内容判断当前阶段
    $currentPhase = "代码阅读与分析"
    $backendProgress = 0
    $adminProgress = 0
    $miniprogramProgress = 0
    
    if ($lastCheckOutput -match "后端|server|API") {
        $currentPhase = "后端开发"
        $backendProgress = 30
    }
    if ($lastCheckOutput -match "admin|前端|Vue") {
        $currentPhase = "前端开发"
        $adminProgress = 30
    }
    if ($lastCheckOutput -match "miniprogram|uniapp|小程序") {
        $currentPhase = "小程序开发"
        $miniprogramProgress = 30
    }
    if ($lastCheckOutput -match "完成|finished|done|complete") {
        $currentPhase = "开发完成"
    }
    
    # 更新进度文件
    $content = @"
# 工单系统开发进度追踪

## 📊 开发概览

| 项目 | 状态 |
|------|------|
| 项目位置 | E:\project\shengfuhe\work_order_sys |
| 开发启动时间 | 2026-03-14 00:55 |
| 开发人员 | Claude Code |
| 当前阶段 | $currentPhase |
| 最后检查时间 | $currentTime |

---

## 📋 模块进度

### 1. 后端开发 (server/)

| 任务 | 状态 | 完成度 | 备注 |
|------|------|--------|------|
| API 接口完善 | $(if($backendProgress -gt 0){"🔄 进行中"}else{"⏳ 待开始"}) | ${backendProgress}% | - |
| JWT 认证中间件 | $(if($backendProgress -gt 0){"🔄 进行中"}else{"⏳ 待开始"}) | ${backendProgress}% | - |
| 文件上传处理 | $(if($backendProgress -gt 0){"🔄 进行中"}else{"⏳ 待开始"}) | ${backendProgress}% | - |
| 错误处理和日志 | $(if($backendProgress -gt 0){"🔄 进行中"}else{"⏳ 待开始"}) | ${backendProgress}% | - |

### 2. 管理后台前端 (admin/)

| 任务 | 状态 | 完成度 | 备注 |
|------|------|--------|------|
| 登录页面 | $(if($adminProgress -gt 0){"🔄 进行中"}else{"⏳ 待开始"}) | ${adminProgress}% | - |
| 仪表盘 | $(if($adminProgress -gt 0){"🔄 进行中"}else{"⏳ 待开始"}) | ${adminProgress}% | - |
| 工单管理 | $(if($adminProgress -gt 0){"🔄 进行中"}else{"⏳ 待开始"}) | ${adminProgress}% | - |
| 工程师管理 | $(if($adminProgress -gt 0){"🔄 进行中"}else{"⏳ 待开始"}) | ${adminProgress}% | - |
| 排班管理 | $(if($adminProgress -gt 0){"🔄 进行中"}else{"⏳ 待开始"}) | ${adminProgress}% | - |
| 用户管理 | $(if($adminProgress -gt 0){"🔄 进行中"}else{"⏳ 待开始"}) | ${adminProgress}% | - |
| 统计分析 | $(if($adminProgress -gt 0){"🔄 进行中"}else{"⏳ 待开始"}) | ${adminProgress}% | - |

### 3. 小程序端 (miniprogram/)

| 任务 | 状态 | 完成度 | 备注 |
|------|------|--------|------|
| 项目创建 | $(if($miniprogramProgress -gt 0){"🔄 进行中"}else{"⏳ 待开始"}) | ${miniprogramProgress}% | uniapp + uview |
| 微信登录 | $(if($miniprogramProgress -gt 0){"🔄 进行中"}else{"⏳ 待开始"}) | ${miniprogramProgress}% | - |
| 工单列表 | $(if($miniprogramProgress -gt 0){"🔄 进行中"}else{"⏳ 待开始"}) | ${miniprogramProgress}% | - |
| 工单详情 | $(if($miniprogramProgress -gt 0){"🔄 进行中"}else{"⏳ 待开始"}) | ${miniprogramProgress}% | - |
| 接单功能 | $(if($miniprogramProgress -gt 0){"🔄 进行中"}else{"⏳ 待开始"}) | ${miniprogramProgress}% | - |
| 处理工单 | $(if($miniprogramProgress -gt 0){"🔄 进行中"}else{"⏳ 待开始"}) | ${miniprogramProgress}% | - |

---

## 📝 开发日志

| 时间 | 事件 | 详情 |
|------|------|------|
| 2026-03-14 00:55 | 开发启动 | Claude Code 后台会话已启动 |
| 2026-03-14 00:56 | 进度追踪 | 创建进度追踪文档 |
| $currentTime | 进度检查 | 当前阶段：$currentPhase |

---

## ⚠️ 问题与阻塞

| 时间 | 问题 | 状态 | 解决方案 |
|------|------|------|----------|
| - | - | - | - |

---

*最后更新：$currentTime*
"@
    
    $content | Out-File -FilePath $PROGRESS_FILE -Encoding UTF8
    Add-Content -Path $LOG_FILE -Value "[$currentTime] 进度已更新 - 当前阶段：$currentPhase"
}

# 主循环
Write-Host "开始监控 Claude Code 开发进度..."
Write-Host "每 2 分钟检查一次，进度表每 5 分钟更新一次"

$checkCount = 0
while ($true) {
    $checkCount++
    $currentTime = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    
    Write-Host "[$currentTime] 检查进度... (第 $checkCount 次)"
    
    # 获取 Claude Code 输出
    $output = Get-ClaudeProgress -sessionId $SESSION_ID
    
    # 检查会话是否还在运行
    $sessions = openclaw process list 2>&1
    if ($sessions -notmatch $SESSION_ID) {
        Write-Host "[$currentTime] Claude Code 会话已结束!"
        Update-ProgressTable -lastCheckOutput "完成 finished done"
        break
    }
    
    # 每 5 次检查（约 10 分钟）更新一次表格
    if ($checkCount % 5 -eq 0) {
        Update-ProgressTable -lastCheckOutput $output
        Write-Host "[$currentTime] 进度表已更新"
    }
    
    # 等待 2 分钟
    Start-Sleep -Seconds 120
}

Write-Host "监控结束"
