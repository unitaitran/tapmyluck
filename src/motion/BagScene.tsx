import type { ReactNode, Ref } from 'react'
import { stickerSrc, CHARACTERS, STICKERS } from '../card/data'
import { EffectLayer } from '../card/EffectLayer'
import type { Scene, Skin, Who } from '../card/scenes'
import { Envelope3D } from './Envelope3D'
import './BagScene.css'

/** Nhân vật đứng sao cho phong bao nằm đúng chỗ tay hoặc miệng. spread là khoảng đẩy hai bàn tay ra */
const STAND: Record<Who, { left: number; top: number; width: number; height: number; spread?: number }> = {
  wgoat: { left: -36, top: 4, width: 430, height: 744 },
  boy: { left: -52, top: 20, width: 494, height: 539, spread: 32 },
  girl: { left: -52, top: 20, width: 494, height: 539, spread: 32 },
  plush: { left: -52, top: 20, width: 494, height: 539, spread: 32 },
  lion: { left: -15, top: 50, width: 420, height: 459 },
}
const NAMES: Record<Who, string> = { wgoat: 'Dê trắng ngậm', boy: 'Bé trai cầm', girl: 'Bé gái cầm', plush: 'Dê bông cầm', lion: 'Lân ngậm' }

export function SceneBack({ scene }: { scene: Scene }) {
  return scene.bg.src ? <img className="scene-back" src={scene.bg.src} alt="" /> : <div className={`scene-back ${scene.bg.cls}`} />
}

/** Nhân vật, phong bao và đồ trang trí trong khung 390x744 */
export function BagScene({ scene, room, onOpen, scale = 1, forQr, children }: { scene: Scene; room?: Ref<HTMLDivElement>; onOpen?: () => void; scale?: number; /** Chừa chỗ trên phong bao để in mã, dùng cho ảnh story */ forQr?: boolean; children?: ReactNode }) {
  const { who, skin, extra } = scene
  const at = who && STAND[who]
  const figure = who && CHARACTERS[who]
  // Bay sau phong bao để không che chữ. Đào rơi thì cả trang đã có cánh hoa bay
  const effect = scene.effect !== 'petals' && scene.effect !== 'none' && <div className="bag-effect"><EffectLayer effect={scene.effect} scale={scale * 1.43} /></div>
  const items = (list: Scene['props']) => list.map(([kind, x, y, w, r], i) => (
    <img key={i} className="bag-prop" src={stickerSrc(kind)} alt="" style={{ left: x - w / 2, top: y - (w * STICKERS[kind].ratio) / 2, width: w, rotate: `${r}deg`, animationDelay: `${-i * 0.7}s` }} />
  ))
  return (
    <>
      {extra === 'sun' && <div className="bag-sun" />}
      {extra === 'window' && <div className="bag-window"><img src="/img/t_day.webp" alt="" /></div>}
      {extra === 'banners' && ['Tân niên hạnh phúc', 'Xuân nhật vinh hoa'].map((line, i) => <p key={line} className={`bag-banner${i ? ' is-right' : ''}`}><b>{line.split(' ').map((w) => <span key={w}>{w}</span>)}</b></p>)}
      {items(scene.props)}
      {effect}
      <div className={`bag-nudge has-${who ?? 'none'}`} ref={room}>
        {figure && at && <img className="bag-who" src={figure.body} alt={`${NAMES[who]} bao lì xì`} style={{ left: at.left, top: at.top, width: at.width, height: at.height }} />}
        {/* Chạm thẳng vào phong bao cũng bóc được */}
        <div className="bag-env" onClick={onOpen}>
          <Envelope3D skin={skin} print={skin && <Print skin={skin} forQr={forQr} />}>{children}</Envelope3D>
        </div>
        {figure && at && (at.spread ? [-1, 1].map((side) => (
          <div key={side} className="bag-who bag-hand" style={{ left: side < 0 ? at.left - at.spread! : at.left + at.width / 2 + at.spread!, top: at.top, width: at.width / 2, height: at.height }}>
            <img src={figure.front} alt="" style={{ width: at.width, height: at.height, marginLeft: side < 0 ? 0 : -at.width / 2 }} />
          </div>
        )) : <img className="bag-who is-lip" src={figure.front} alt="" style={{ left: at.left, top: at.top, width: at.width, height: at.height }} />)}
      </div>
      {extra === 'chat' && <div className="bag-chat"><p>Ê bạn ơi</p><p>Có cái này cho bạn nè</p></div>}
      {items(scene.front ?? [])}
    </>
  )
}

function Print({ skin, forQr }: { skin: Skin; forQr?: boolean }) {
  if (forQr) return <div className="print is-qr" style={{ color: skin.ink }}><strong>{skin.kind === 'calendar' ? 'Mùng 1' : skin.word}</strong>{skin.small && <span>{skin.kind === 'calendar' ? 'Tết Đinh Mùi' : skin.small}</span>}</div>
  const kind = skin.kind ?? 'ring'
  return (
    <div className={`print is-${kind}`} style={{ color: skin.ink }}>
      {kind === 'calendar' && <em>Tháng Giêng</em>}
      {kind === 'mail' && <svg className="print-mark" viewBox="0 0 70 40" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><circle cx="20" cy="20" r="17" /><path d="M40 12q5-4 9 0t9 0 9 0M40 20q5-4 9 0t9 0 9 0M40 28q5-4 9 0t9 0 9 0" /></svg>}
      {skin.art && <i><img src={stickerSrc(skin.art)} alt="" /></i>}
      {kind === 'diamond' && !skin.art && <i><b>{skin.word}</b></i>}
      {!(kind === 'diamond' && !skin.art) && <strong>{skin.word}</strong>}
      {skin.small && <span>{skin.small}</span>}
    </div>
  )
}
