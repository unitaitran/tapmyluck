# Tải bản sao lưu Threadrop về máy, rồi XOÁ HẲN dữ liệu Threadrop trên VPS.
# Chỉ chạy sau khi len-vps.ps1 đã xong.
[CmdletBinding()]
param([string]$Target = 'root@103.74.103.134', [string]$SaveTo = 'D:\threadrop-backup')
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.Encoding]::UTF8
function Run([string]$Cmd, [string[]]$Params) {
    & $Cmd @Params
    if ($LASTEXITCODE -ne 0) { throw "$Cmd bị lỗi (mã $LASTEXITCODE). Chưa xoá gì." }
}
$name = (& ssh $Target 'basename "$(readlink -e /root/threadrop-backup/latest)"')
if ($LASTEXITCODE -ne 0 -or $name -notmatch '^\d{8}-\d{6}$') { throw 'Không thấy bản sao lưu trên VPS. Chưa xoá gì.' }
New-Item -ItemType Directory -Force -Path $SaveTo | Out-Null
$dest = Join-Path $SaveTo $name
if (Test-Path -LiteralPath $dest) { throw "$dest đã có sẵn, đổi tên thư mục đó rồi chạy lại. Chưa xoá gì." }
Run scp @('-r', "${Target}:/root/threadrop-backup/$name", $SaveTo)
$db = Join-Path $dest 'threadrop_db.tar.gz'
Run "$env:SystemRoot\System32\tar.exe" @('-tzf', $db) | Out-Null
Write-Host "Đã lưu về $dest (có file env.txt chứa mật khẩu, đừng gửi cho ai)."
Write-Host 'Sắp xoá hẳn trên VPS: database, ảnh tải lên, code và image của Threadrop. Không lấy lại được trên VPS.'
if ((Read-Host 'Gõ XOA để xoá') -cne 'XOA') { Write-Host 'Đã dừng, không xoá gì.'; return }
$remote = @'
set -eu
p=label=com.docker.compose.project=threadrop
c=$(docker ps -aq --filter $p); [ -z "$c" ] || docker rm -f $c
v=$(docker volume ls -q --filter $p); [ -z "$v" ] || docker volume rm $v
n=$(docker network ls -q --filter $p); [ -z "$n" ] || docker network rm $n
i=$(docker image ls -q --filter $p | sort -u); [ -z "$i" ] || docker image rm -f $i
rm -rf /opt/threadrop
df -h / | tail -1
echo "Da don xong Threadrop. Ban sao luu van con o /root/threadrop-backup"
'@
$b64 = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes(($remote -replace "`r`n", "`n")))
Run ssh @($Target, "echo $b64 | base64 -d | bash")
