export type Mood = 'calm' | 'happy' | 'cheer' | 'party'

const BROWS = { calm: ['M25 33 Q41 27 52 40', 'M95 33 Q79 27 68 40'], up: ['M25 28 Q40 18 52 29', 'M95 28 Q80 18 68 29'], soft: ['M26 36 Q38 27 52 30', 'M94 36 Q82 27 68 30'] }
const FACE: Record<Mood, { brows: string[]; mouth: string; open?: true }> = {
  calm: { brows: BROWS.calm, mouth: 'M47 78 Q60 87 73 78' },
  happy: { brows: BROWS.up, mouth: 'M44 74 Q60 94 76 74' },
  cheer: { brows: BROWS.soft, mouth: 'M50 80 Q60 85 70 80' },
  party: { brows: BROWS.up, mouth: 'M43 73 H77 Q74 91 60 91 Q46 91 43 73Z', open: true },
}

/**
 * 陪练的达摩。达摩的习俗是许愿时画一只眼，实现了再画另一只：
 * 这里的愿望是学完 N5，所以平时只有一只眼。
 * 旁边一定有文字说同样的意思，读屏软件不用读它。
 */
export function Daruma({ mood = 'calm', done, size = 72 }: { mood?: Mood; done?: boolean; size?: number }) {
  const f = FACE[mood]
  return (
    <svg className={`daruma ${mood}`} viewBox="0 0 120 120" width={size} height={size} aria-hidden="true">
      <path className="body" d="M60 3 C98 3 117 34 117 66 C117 98 95 117 60 117 C25 117 3 98 3 66 C3 34 22 3 60 3Z" />
      <g transform="translate(9.6 9) scale(.84)">
        <path className="skin" d="M60 27 C71 13 108 16 108 51 C108 79 88 93 60 93 C32 93 12 79 12 51 C12 16 49 13 60 27Z" />
        <g className="ink">
          {f.brows.map(d => <path key={d} d={d} strokeWidth={8.5} />)}
          <circle cx={39} cy={56} r={done ? 13.5 : 11} strokeWidth={5} className={done ? 'full' : undefined} />
          <circle cx={81} cy={56} r={13.5} className="full" />
          <path d={f.mouth} strokeWidth={5.5} className={f.open && 'full'} />
        </g>
        <path className="gold" d="M37 104 Q60 111 83 104" />
      </g>
    </svg>
  )
}
