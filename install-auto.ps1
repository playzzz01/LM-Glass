# LM-Glass / install-auto.ps1  (已废弃，保留为跳板)
# 旧版会强杀 DSH 进程、且硬编码了别人的 profile 路径。
# 现在安装是"登记 link 依赖"，不需要关宿主 —— 直接走 install.ps1。
$ErrorActionPreference = 'Stop'
Write-Host 'install-auto.ps1 已废弃，转调 install.ps1 …' -ForegroundColor Yellow
& (Join-Path (Split-Path -Parent $MyInvocation.MyCommand.Path) 'install.ps1') @args
