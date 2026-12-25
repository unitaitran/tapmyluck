import { SCENES, STORY } from '../card/scenes'
import type { TemplateId } from '../card/data'
import { Scaled } from '../card/Scaled'
import { BagScene, SceneBack } from '../motion/BagScene'
import { ShotGif } from './ShotGif'

/** /ve-anh/og/T8 khổ 1200x630, /ve-anh/story/T8 khổ 390x693. Script scripts/anh-link.mjs chụp lại thành ảnh */
export default function Shot({ path }: { path: string }) {
  const [, , kind, id] = path.split('/')
  if (kind === 'gif') return <ShotGif id={id as TemplateId} />
  const scene = SCENES[id as TemplateId]
  const story = STORY.stage(scene.who, scene.extra)
  const og = kind === 'og'
  return (
    <div className={`shot is-${kind}`} style={{ position: 'relative', overflow: 'hidden', width: og ? 1200 : 390, height: og ? 630 : 693.4 }}>
      <SceneBack scene={scene} />
      <Scaled w={390} h={744} style={{ position: 'absolute', left: '50%', transform: 'translateX(-50%)', ...(og ? scene.who ? { width: 429, top: scene.who === 'wgoat' ? -14 : -78 } : { width: 429, top: scene.extra === 'chat' ? -66 : -130 } : { width: 390 * story.zoom, top: story.top }) }}>
        {(scale) => <BagScene scene={scene} scale={scale} forQr={!og} />}
      </Scaled>
    </div>
  )
}
