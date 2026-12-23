interface Props<T extends string | number> { name: string; legend: string; value: T; onChange: (v: T) => void; options: (readonly [T, string])[] }
/** 几选一 */
export function Segmented<T extends string | number>({ name, legend, value, onChange, options }: Props<T>) {
  return <div className="seg" role="radiogroup" aria-label={legend}>
    {options.map(([v, label]) => <label key={v}><input type="radio" name={name} checked={v === value} onChange={() => onChange(v)} />{label}</label>)}
  </div>
}
