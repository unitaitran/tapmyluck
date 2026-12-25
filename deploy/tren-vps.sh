#!/usr/bin/env bash
# Chạy trên VPS, do len-vps.ps1 gọi. Dựng bản mới trước, Threadrop chỉ dừng sau khi đã dựng xong.
set -euo pipefail
umask 077
release="$1"; domain="$2"
root=/opt/tapmyluck
say() { printf '\n== %s\n' "$*"; }

command -v docker >/dev/null && docker compose version >/dev/null || { echo "VPS chưa có Docker." >&2; exit 1; }
[[ "$domain" =~ ^[A-Za-z0-9.-]+$ ]] || { echo "Tên miền không hợp lệ: $domain" >&2; exit 1; }
mkdir -p "$root"
exec 9>"$root/.lock"; flock -n 9 || { echo "Đang có lần deploy khác chạy." >&2; exit 1; }

dir="$root/releases/$release"
mkdir -p "$dir"
tar -xzf "/tmp/tapmyluck-$release.tar.gz" -C "$dir"
rm -f "/tmp/tapmyluck-$release.tar.gz"
chmod -R a+rX "$dir"
export SITE_DOMAIN="$domain"
dc=(docker compose -f "$dir/deploy/compose.yaml")

say "Dựng TapMyLuck (vài phút, web đang chạy chưa bị ảnh hưởng)"
"${dc[@]}" build app
"${dc[@]}" pull -q web

old=$(docker ps -q --filter label=com.docker.compose.project=threadrop)
restore() {
  trap - ERR HUP INT TERM
  "${dc[@]}" logs --tail 40 >&2 || true
  [ -n "$old" ] || { echo "Có lỗi, xem ở trên." >&2; return; }
  echo "Có lỗi. Tắt TapMyLuck và bật lại Threadrop." >&2
  "${dc[@]}" stop >/dev/null 2>&1 || true
  docker start $old >/dev/null || true
}

if [ -n "$old" ]; then
  backup="/root/threadrop-backup/$(date +%Y%m%d-%H%M%S)"
  mkdir -p "$backup"
  say "Sao lưu Threadrop vào $backup"
  dbc=$(docker ps -q --filter label=com.docker.compose.project=threadrop --filter label=com.docker.compose.service=db | head -1)
  [ -z "$dbc" ] || docker exec "$dbc" pg_dump -U threadrop -d threadrop -Fc > "$backup/database.dump"
  trap restore ERR; trap 'restore; exit 1' HUP INT TERM
  docker stop $old >/dev/null
  # Tắt hẳn rồi mới chép để dữ liệu không bị lệch
  for v in $(docker volume ls -q --filter label=com.docker.compose.project=threadrop); do
    case "$v" in *caddy*) continue ;; esac
    tar -czf "$backup/$v.tar.gz" -C "$(docker volume inspect -f '{{.Mountpoint}}' "$v")" .
  done
  [ ! -f /opt/threadrop/.env ] || cp /opt/threadrop/.env "$backup/env.txt"
  tar -tzf "$backup/threadrop_db.tar.gz" >/dev/null
  ln -sfn "$backup" /root/threadrop-backup/latest
  du -sh "$backup"
else
  trap restore ERR; trap 'restore; exit 1' HUP INT TERM
fi

say "Bật TapMyLuck"
"${dc[@]}" up -d --remove-orphans
ok=
for _ in $(seq 30); do
  if "${dc[@]}" exec -T app wget -qO- http://127.0.0.1:8080/ 2>/dev/null | grep -q 'id="root"' \
     && [ -n "$("${dc[@]}" ps -q --status running web)" ]; then ok=1; break; fi
  sleep 2
done
[ -n "$ok" ] || false
trap - ERR HUP INT TERM
ln -sfn "$dir" "$root/current"
printf 'SITE_DOMAIN=%s\n' "$domain" > "$root/current/deploy/.env"

if [ -n "$old" ]; then
  # Chỉ bỏ container. Dữ liệu vẫn còn cho tới khi chạy don-threadrop.ps1
  docker compose -p threadrop down >/dev/null 2>&1 || docker rm $old >/dev/null
fi

say "Chờ chứng chỉ https cho $domain"
if curl --resolve "$domain:443:127.0.0.1" --retry 12 --retry-all-errors --retry-delay 5 --max-time 10 -fsS -o /dev/null "https://$domain/"; then
  echo "XONG: https://$domain"
else
  echo "Web đã chạy nhưng https chưa được. Kiểm tra tên miền đã trỏ về VPS và cổng 80, 443 đã mở."
fi
