import { SCENES } from '../card/scenes'
import type { TemplateId } from '../card/data'
import { Scaled } from '../card/Scaled'
import { BagScene, SceneBack } from '../motion/BagScene'

/** /ve-anh/og/T8 khổ 1200x630, /ve-anh/story/T8 khổ 390x693. Script scripts/anh-link.mjs chụp lại thành ảnh */
export default function Shot({ path }: { path: string }) {
  const [, , kind, id] = path.split('/')
  const scene = SCENES[id as TemplateId]
  const og = kind === 'og'
  return (
    <div className={`shot is-${kind}`} style={{ position: 'relative', overflow: 'hidden', width: og ? 1200 : 390, height: og ? 630 : 446 }}>
      <SceneBack scene={scene} />
      <Scaled w={390} h={744} style={{ position: 'absolute', left: '50%', transform: 'translateX(-50%)', ...(og ? scene.who ? { width: 429, top: scene.who === 'wgoat' ? -14 : -78 } : { width: 429, top: scene.extra === 'chat' ? -66 : -130 } : scene.who ? { width: 205, top: scene.who === 'wgoat' ? 116 : 122 } : { width: 222, top: scene.extra === 'chat' ? 118 : 72 }) }}>
        {(scale) => <BagScene scene={scene} scale={scale} />}
      </Scaled>
    </div>
  )
}
