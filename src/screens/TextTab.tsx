import { TEXT_COLORS, TEXT_COLOR_IDS, TEXT_FONTS, TEXT_FONT_IDS, TEXT_MAX, type Sticker } from '../card/data'
import type { Word } from '../card/Words'

const IDEAS = ['Chúc mừng năm mới', 'Tiền vô như nước', 'Học giỏi thi đỗ', 'Vui như dê gặp cỏ', 'Cả nhà bình an']

type Props = { word: Word | null; onWord: (text: string | null) => void; hasWords: boolean; current: Sticker | undefined; full: boolean; onAdd: (text: string) => void; onEdit: (p: Partial<Sticker>) => void }

/** Viết chữ thẳng lên thiệp. Đang chọn dòng chữ nào thì sửa dòng đó */
export function TextTab({ word, onWord, hasWords, current, full, onAdd, onEdit }: Props) {
  if (word) {
    return (
      <div className="text-tab">
        <textarea
          key={word.k}
          aria-label="Sửa chữ của mẫu"
          placeholder="Để trống thì chữ này ẩn đi"
          rows={2}
          maxLength={word.max}
          autoFocus
          onFocus={(e) => e.target.setSelectionRange(e.target.value.length, e.target.value.length)}
          value={word.text}
          onChange={(e) => onWord(e.target.value)}
        />
        <button type="button" className="btn btn-line text-add" disabled={word.text === word.base} onClick={() => onWord(null)}>Về chữ gốc</button>
      </div>
    )
  }
  if (!current) {
    return (
      <div className="text-tab">
        {hasWords && <p className="text-hint">Bấm vào chữ trên lì xì để sửa</p>}
        <button type="button" className="btn btn-line text-add" disabled={full} onClick={() => onAdd('')}>Viết chữ lên lì xì</button>
        <div className="text-ideas">
          {IDEAS.map((t) => <button key={t} type="button" disabled={full} onClick={() => onAdd(t)}>{t}</button>)}
        </div>
      </div>
    )
  }
  return (
    <div className="text-tab">
      <textarea
        aria-label="Chữ trên lì xì"
        placeholder="Viết gì đó thật vui"
        rows={2}
        maxLength={TEXT_MAX}
        autoFocus={!current.text}
        value={current.text ?? ''}
        onChange={(e) => onEdit({ text: e.target.value })}
      />
      <div className="text-row">
        {TEXT_COLOR_IDS.map((id) => (
          <button key={id} type="button" className="text-color" aria-label={`Màu ${TEXT_COLORS[id].name}`} aria-pressed={current.color === id} onClick={() => onEdit({ color: id })}>
            <i style={{ background: TEXT_COLORS[id].fill, borderColor: TEXT_COLORS[id].edge }} />
          </button>
        ))}
      </div>
      <div className="text-row">
        {TEXT_FONT_IDS.map((id) => (
          <button key={id} type="button" className="text-font" aria-pressed={current.font === id} style={{ font: TEXT_FONTS[id].css.replace('SIZE', '17px/1.2') }} onClick={() => onEdit({ font: id })}>
            {TEXT_FONTS[id].name}
          </button>
        ))}
      </div>
    </div>
  )
}
