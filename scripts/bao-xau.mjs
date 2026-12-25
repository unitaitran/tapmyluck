// Xem và xử lý thiệp bị báo xấu.
//   npm run bao-xau               xem danh sách, kèm link để mở
//   npm run bao-xau -- xoa <mã>   xoá thiệp đó
//   npm run bao-xau -- bo <mã>    thiệp không sao, bỏ báo xấu
// Thêm --local để làm trên dữ liệu thử trong máy.
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'

const args = process.argv.slice(2)
const local = args.includes('--local')
const [action, id] = args.filter((a) => a !== '--local')
const site = (existsSync('.env') && /^VITE_SITE_URL=(.+)$/m.exec(readFileSync('.env', 'utf8'))?.[1].trim()) || (local ? 'http://localhost:5180' : 'https://TEN-MIEN')

const sql = (command) =>
  JSON.parse(execFileSync(process.execPath, ['node_modules/wrangler/bin/wrangler.js', 'd1', 'execute', 'openmyluck', local ? '--local' : '--remote', '--json', '--command', command], { encoding: 'utf8' }))[0].results

if (!action) {
  const rows = sql('SELECT r.card, r.key, r.reason, r.at, c.name FROM reports r JOIN cards c ON c.id = r.card ORDER BY r.at DESC LIMIT 100')
  const why = { anh: 'dùng ảnh người khác', lua: 'lừa đảo, giả mạo', xau: 'lời lẽ xấu' }
  for (const r of rows) console.log(`${new Date(r.at).toLocaleString('vi-VN')} | ${why[r.reason]} | ${r.name || 'không tên'} | ${site}/${r.key.length === 8 ? r.key : `t/${r.card}#${r.key}`} | mã ${r.card}`)
  if (!rows.length) console.log('Không có thiệp nào bị báo xấu.')
} else if ((action === 'xoa' || action === 'bo') && /^[A-Za-z0-9]{10}$/.test(id ?? '')) {
  if (action === 'xoa') sql(`DELETE FROM cards WHERE id = '${id}'`)
  sql(`DELETE FROM reports WHERE card = '${id}'`)
  console.log(action === 'xoa' ? `Đã xoá thiệp ${id}.` : `Đã bỏ báo xấu của thiệp ${id}.`)
} else {
  console.error('Dùng: npm run bao-xau, hoặc npm run bao-xau -- xoa <mã 10 ký tự>, hoặc npm run bao-xau -- bo <mã 10 ký tự>')
  process.exit(1)
}
