# LM-Glass / build.ps1
# 薄包装：真正的构建逻辑在 build.mjs（见那个文件开头的说明）。
#   powershell -NoProfile -ExecutionPolicy Bypass -File .\build.ps1
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path

$node = (Get-Command node -ErrorAction SilentlyContinue).Source
if (-not $node) { throw '找不到 node。请先安装 Node.js 并保证 node 在 PATH 里。' }

& $node (Join-Path $root 'build.mjs')
if ($LASTEXITCODE -ne 0) { throw "构建失败（exit $LASTEXITCODE）" }
