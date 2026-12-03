# LM-Glass / uninstall.ps1
# 撤掉 profile 里的登记（不动源码目录）。
#
#   powershell -NoProfile -ExecutionPolicy Bypass -File .\uninstall.ps1

param([string]$ProfileDir)

$ErrorActionPreference = 'Stop'
$pkgName = 'LM-Glass'

if ($ProfileDir) { $profile = $ProfileDir }
elseif ($env:DSH_PROFILE_DIR) { $profile = $env:DSH_PROFILE_DIR }
else { $profile = Join-Path $env:USERPROFILE '.dsh\profiles\desktop' }

$pj = Join-Path $profile 'package.json'
if (-not (Test-Path -LiteralPath $pj)) { throw "找不到 profile：$pj" }

$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
Copy-Item -LiteralPath $pj -Destination "$pj.bak-unlmglass-$stamp" -Force

$cfg = [System.IO.File]::ReadAllText($pj, [System.Text.Encoding]::UTF8) | ConvertFrom-Json
if ($cfg.PSObject.Properties['dependencies'] -and $cfg.dependencies.PSObject.Properties[$pkgName]) {
    $cfg.dependencies.PSObject.Properties.Remove($pkgName)
}
if ($cfg.PSObject.Properties['dsh'] -and $cfg.dsh.PSObject.Properties['profile'] -and $cfg.dsh.profile.PSObject.Properties['bundles']) {
    $cfg.dsh.profile.bundles = @(@($cfg.dsh.profile.bundles) | Where-Object { $_ -ne $pkgName })
}
[System.IO.File]::WriteAllText($pj, (($cfg | ConvertTo-Json -Depth 20) + "`n"), (New-Object System.Text.UTF8Encoding($false)))

$dst = Join-Path (Join-Path $profile 'node_modules') $pkgName
if (Test-Path -LiteralPath $dst) {
    $item = Get-Item -LiteralPath $dst -Force
    if ($item.LinkType -eq 'Junction' -or $item.LinkType -eq 'SymbolicLink') { $item.Delete() }
}

Write-Host '已撤除登记。重启 DSH 后恢复原版界面。' -ForegroundColor Green
