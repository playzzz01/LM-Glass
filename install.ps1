# LM-Glass / install.ps1
# 兜底安装（当没有 DSH「插件 → 添加插件」入口时用）。
#
#   powershell -NoProfile -ExecutionPolicy Bypass -File .\install.ps1
#
# 它做的事：把本目录以 link: 依赖登记进当前 profile，并加入 bundles。
# 不复制文件、不杀进程 —— 登记是 link，源码改了重启即生效。
#
# 说明：正常路径应优先用 DSH 客户端「插件 → 添加插件 → 选择本地目录」，
# 那条路径由宿主自己写 profile，最不容易出错。本脚本是等价的手工兜底。

param([string]$ProfileDir)

$ErrorActionPreference = 'Stop'
$src = Split-Path -Parent $MyInvocation.MyCommand.Path
$pkgName = 'LM-Glass'

if ($ProfileDir) {
    $profile = $ProfileDir
} elseif ($env:DSH_PROFILE_DIR) {
    $profile = $env:DSH_PROFILE_DIR
} else {
    $profile = Join-Path $env:USERPROFILE '.dsh\profiles\desktop'
}

$pj = Join-Path $profile 'package.json'
if (-not (Test-Path -LiteralPath $pj)) {
    throw "找不到 profile 的 package.json：$pj`n用 -ProfileDir 指定，或先启动一次 DSH 让 profile 生成。"
}

Write-Host "profile: $profile" -ForegroundColor Cyan

# node_modules junction（link: 依赖的解析目标）
$nm = Join-Path $profile 'node_modules'
$dst = Join-Path $nm $pkgName
if (-not (Test-Path -LiteralPath $nm)) { New-Item -ItemType Directory -Force -Path $nm | Out-Null }
if (Test-Path -LiteralPath $dst) {
    $item = Get-Item -LiteralPath $dst -Force
    if ($item.LinkType -eq 'Junction' -or $item.LinkType -eq 'SymbolicLink') { $item.Delete() }
    else { throw "$dst 已存在且不是链接，请先手动移走（避免覆盖你自己的东西）。" }
}
New-Item -ItemType Junction -Path $dst -Target $src | Out-Null
Write-Host "链接: $dst -> $src" -ForegroundColor Green

# package.json 登记（带备份，幂等）
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
Copy-Item -LiteralPath $pj -Destination "$pj.bak-lmglass-$stamp" -Force

$cfg = [System.IO.File]::ReadAllText($pj, [System.Text.Encoding]::UTF8) | ConvertFrom-Json
if (-not $cfg.PSObject.Properties['dependencies']) {
    $cfg | Add-Member -NotePropertyName dependencies -NotePropertyValue ([pscustomobject]@{}) -Force
}
$linkValue = 'link:' + ($src -replace '\\', '/')
$cfg.dependencies | Add-Member -NotePropertyName $pkgName -NotePropertyValue $linkValue -Force

if (-not $cfg.PSObject.Properties['dsh']) {
    $cfg | Add-Member -NotePropertyName dsh -NotePropertyValue ([pscustomobject]@{}) -Force
}
if (-not $cfg.dsh.PSObject.Properties['profile']) {
    $cfg.dsh | Add-Member -NotePropertyName profile -NotePropertyValue ([pscustomobject]@{}) -Force
}
$bundles = @()
if ($cfg.dsh.profile.PSObject.Properties['bundles']) { $bundles = @($cfg.dsh.profile.bundles) }
if ($bundles -notcontains $pkgName) {
    $cfg.dsh.profile.bundles = @($bundles + $pkgName)
}

[System.IO.File]::WriteAllText($pj, (($cfg | ConvertTo-Json -Depth 20) + "`n"), (New-Object System.Text.UTF8Encoding($false)))

# 复核：写坏了就立刻停下，别让宿主读到半截 JSON
$check = [System.IO.File]::ReadAllText($pj, [System.Text.Encoding]::UTF8) | ConvertFrom-Json
if (@($check.dsh.profile.bundles) -notcontains $pkgName) { throw 'bundles 登记失败（未写入）' }
if (-not $check.dependencies.PSObject.Properties[$pkgName]) { throw 'dependencies 登记失败（未写入）' }

Write-Host '登记完成。完全退出 DSH 再启动，皮肤生效。' -ForegroundColor Green
Write-Host '验证：侧栏底部应出现「LM Glass」按钮，左侧小圆点为绿色。' -ForegroundColor Gray
