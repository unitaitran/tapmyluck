import type { TemplateId } from '../card/data'
import { SCENES } from '../card/scenes'
import { Scaled } from '../card/Scaled'
import { TemplateArt, TemplateBack } from '../card/TemplateArt'
import { BagScene, SceneBack } from '../motion/BagScene'
import '../card/CardView.css'
import '../card/templates.css'
import '../card/backgrounds.css'

/**
 * Trang để scripts/anh-link.mjs chụp lại thành ảnh:
 * /ve-anh/og/T8 khổ 1200x630, /ve-anh/lop/... khổ 390x520 cho từng lớp của thiệp (xem src/lib/paintCard.ts)
 */
export default function Shot({ path }: { path: string }) {
  const [, , kind, name] = path.split('/')
  if (kind === 'lop') return <Layer name={name} />
  const scene = SCENES[name as TemplateId]
  return (
    <div className="shot is-og" style={{ position: 'relative', overflow: 'hidden', width: 1200, height: 630 }}>
      <SceneBack scene={scene} />
      <Scaled w={390} h={744} style={{ position: 'absolute', left: '50%', transform: 'translateX(-50%)', width: 429, top: scene.who ? (scene.who === 'wgoat' ? -14 : -78) : scene.extra === 'chat' ? -66 : -130 }}>
        {(scale) => <BagScene scene={scene} scale={scale} />}
      </Scaled>
    </div>
  )
}

function Layer({ name }: { name: string }) {
  const [id, part] = name.split('-')
  return (
    <div className="shot" style={{ position: 'relative', overflow: 'hidden', width: 390, height: 520 }}>
      {/* Chữ để trống, lúc lưu ảnh mới viết vào, xem src/lib/paintWords.ts */}
      <style>{'html, body { background: none !important } [data-word] { color: transparent !important; text-shadow: none !important } [data-box] { background: none !important; box-shadow: none !important } .t13-top img { visibility: hidden }'}</style>
      {id === 'bg' ? <div className={`card-bg ${name}`} />
        : part === 'duoi' ? <TemplateBack id={id as TemplateId} />
          : <TemplateArt id={id as TemplateId} sender="" darkText={false} noLip />}
    </div>
  )
}
