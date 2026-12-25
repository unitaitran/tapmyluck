# Xem thiệp bị báo xấu:  .\deploy\bao-xau.ps1
# Xoá:                   .\deploy\bao-xau.ps1 xoa <mã>
# Bỏ báo xấu:            .\deploy\bao-xau.ps1 bo <mã>
param([ValidatePattern('^(xoa|bo)?$')][string]$Viec = '', [ValidatePattern('^[A-Za-z0-9]*$')][string]$Ma = '')
[Console]::OutputEncoding = [Text.Encoding]::UTF8
ssh root@103.74.103.134 "docker compose -f /opt/tapmyluck/current/deploy/compose.yaml exec -T app node server.mjs bao-xau $Viec $Ma"
