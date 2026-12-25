import { Fragment, useState } from 'react'
import { Petals } from '../motion/Petals'
import { useParallax } from '../motion/useParallax'
import { Link } from '../router'
import { Sheet } from './Sheet'
import './Home.css'

export function Home({ hasDraft, clearDraft }: { hasDraft: boolean; clearDraft: () => void }) {
  const [asking, setAsking] = useState(false)
  const room = useParallax<HTMLElement>()
  return (
    <main className="home" ref={room}>
      <div className="home-photo" />
      <Petals className="home-petals" count={18} />
      <header className="home-title">
        <h1 aria-label="Cốc Cốc, Lộc Lộc">
          {['Cốc', 'Cốc,', 'Lộc', 'Lộc'].map((w, i) => (
            <Fragment key={i}>{i === 2 && <br />}<span aria-hidden="true" style={{ animationDelay: `${0.35 + i * 0.16}s` }}>{w}</span></Fragment>
          ))}
        </h1>
      </header>
      <div className="home-art">
        <img className="goat" src="/img/wgoat.webp" alt="Dê trắng đeo khăn đỏ ngậm bao lì xì" />
        <img className="envelope" src="/img/envl.webp" alt="" />
        <img className="lip" src="/img/wlip.webp" alt="" />
      </div>
      <div className="home-paper" />
      <nav className="home-actions">
        <Link to="/mau?loai=qr" className="btn btn-main shine">Xin lộc</Link>
        <Link to="/mau?loai=chuc" className="btn btn-line">Chúc Tết</Link>
        <div className="home-more">
          {hasDraft && <Link to="/trang-tri" className="text-link">Làm tiếp thiệp đang dở</Link>}
          {hasDraft && <button type="button" className="text-link" aria-label="Xoá thiệp đang dở" onClick={() => setAsking(true)}>Xoá</button>}
          <Link to="/rieng-tu" className="text-link">Riêng tư</Link>
        </div>
      </nav>
      {asking && (
        <Sheet title="Xoá thiệp đang dở?" onClose={() => setAsking(false)}>
          <p>Ảnh, mã QR và phần trang trí đang lưu trên máy này sẽ mất.</p>
          <button type="button" className="btn btn-main" onClick={() => { setAsking(false); clearDraft() }}>Xoá, làm lại</button>
          <button type="button" className="btn btn-line" onClick={() => setAsking(false)}>Giữ lại</button>
        </Sheet>
      )}
    </main>
  )
}
