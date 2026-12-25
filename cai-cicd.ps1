# Chạy MỘT LẦN: nối GitHub với VPS rồi deploy lần đầu (Threadrop được sao lưu và dừng).
# Đổi tên miền thì chạy lại:  .\cai-cicd.ps1 -Domain tenmien.com
[CmdletBinding()]
param(
    [string]$Domain = 'tapmyluck.103-74-103-134.sslip.io',
    [string]$VpsHost = '103.74.103.134',
    [string]$Repo = 'unitaitran/tapmyluck'
)
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.Encoding]::UTF8
function Check([string]$What) { if ($LASTEXITCODE -ne 0) { throw "$What bị lỗi (mã $LASTEXITCODE)." } }

$gh = (Get-Command gh -ErrorAction SilentlyContinue).Source
if (-not $gh) { $gh = Get-ChildItem 'D:\Github CLI', "$env:ProgramFiles\GitHub CLI" -Filter gh.exe -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty FullName }
if (-not $gh) { throw 'Chưa có GitHub CLI. Chạy: winget install GitHub.cli, mở lại terminal rồi thử lại.' }
& $gh api user --silent
if ($LASTEXITCODE -ne 0) { & $gh auth login --hostname github.com --git-protocol https --web; Check 'Đăng nhập GitHub' }

Write-Host "Tạo khoá riêng cho GitHub trên VPS (hỏi mật khẩu VPS thì bạn tự gõ)..."
$make = @'
set -eu
umask 077
t=$(mktemp -d)
ssh-keygen -q -t ed25519 -N '' -C tapmyluck-cicd -f $t/k
mkdir -p /root/.ssh
touch /root/.ssh/authorized_keys
[ -z "$(tail -c1 /root/.ssh/authorized_keys)" ] || echo >> /root/.ssh/authorized_keys
sed -i '/ tapmyluck-cicd$/d' /root/.ssh/authorized_keys
echo "restrict $(cat $t/k.pub)" >> /root/.ssh/authorized_keys
cat $t/k
rm -rf $t
'@
$b64 = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes(($make -replace "`r`n", "`n")))
$key = (& ssh "root@$VpsHost" "echo $b64 | base64 -d | bash") -join "`n"
Check 'Kết nối VPS'
if ($key -notmatch 'BEGIN OPENSSH PRIVATE KEY') { throw 'VPS không trả về khoá.' }
$known = (& ssh-keygen -F $VpsHost | Where-Object { $_ -notmatch '^#' }) -join "`n"
if (-not $known) { throw "Không thấy $VpsHost trong known_hosts." }

$key | & $gh secret set VPS_SSH_KEY --repo $Repo; Check 'Lưu khoá'
$known | & $gh secret set VPS_KNOWN_HOSTS --repo $Repo; Check 'Lưu known_hosts'
$key = $null
& $gh variable set SITE_DOMAIN --repo $Repo --body $Domain; Check 'Lưu tên miền'
& $gh variable set VPS_HOST --repo $Repo --body $VpsHost; Check 'Lưu địa chỉ VPS'

& $gh workflow run deploy.yml --repo $Repo --ref main; Check 'Chạy deploy'
Write-Host "Đang deploy. Theo dõi: https://github.com/$Repo/actions"
Write-Host "Xong thì mở: https://$Domain"
