# Đưa TapMyLuck lên VPS, thay chỗ Threadrop.
#   .\len-vps.ps1                        dùng tên miền trong deploy\ten-mien.txt
#   .\len-vps.ps1 -Domain tenmien.com    dùng tên miền đã trỏ về VPS
[CmdletBinding()]
param(
    [string]$Domain = '',
    [string]$Target = 'root@103.74.103.134'
)
$ErrorActionPreference = 'Stop'
if (-not $Domain) { $Domain = (Get-Content -LiteralPath (Join-Path $PSScriptRoot 'deploy\ten-mien.txt') -Raw).Trim() }
[Console]::OutputEncoding = [Text.Encoding]::UTF8
function Run([string]$Cmd, [string[]]$Params) {
    & $Cmd @Params
    if ($LASTEXITCODE -ne 0) { throw "$Cmd bị lỗi (mã $LASTEXITCODE)." }
}
$release = (Get-Date -Format 'yyyyMMdd-HHmmss')
$archive = Join-Path ([IO.Path]::GetTempPath()) "tapmyluck-$release.tar.gz"
try {
    Write-Host 'Đóng gói code...'
    Run "$env:SystemRoot\System32\tar.exe" @('-czf', $archive, '-C', $PSScriptRoot, 'src', 'shared', 'worker', 'public', 'migrations', 'deploy', 'index.html', 'package.json', 'package-lock.json', 'tsconfig.json', 'tsconfig.worker.json', 'vite.config.ts')
    Write-Host "Gửi lên $Target..."
    Run scp @($archive, "${Target}:/tmp/tapmyluck-$release.tar.gz")
    Run ssh @($Target, "tar -xzOf /tmp/tapmyluck-$release.tar.gz deploy/tren-vps.sh | tr -d '\r' > /tmp/tml-$release.sh && bash /tmp/tml-$release.sh $release $Domain; r=`$?; rm -f /tmp/tml-$release.sh; exit `$r")
} finally {
    if (Test-Path -LiteralPath $archive) { Remove-Item -LiteralPath $archive -Force }
}
