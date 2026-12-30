import { useEffect, useRef, useState } from 'react'

function CopyButton({ text, label = 'Copy' }) {
  const [status, setStatus] = useState('')
  const timer = useRef()
  useEffect(() => () => clearTimeout(timer.current), [])
  async function copy() {
    try { await navigator.clipboard.writeText(text); setStatus('Copied!') }
    catch { setStatus('Couldn’t copy') }
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setStatus(''), 2000)
  }
  return <button type="button" onClick={copy} className="shrink-0 rounded-full border border-[#00FF88] bg-black px-3 py-1 text-xs font-bold text-[#00FF88]">{status || label}</button>
}

export function Result({ item }) {
  return (
    <div className="flex flex-col gap-4">
      {item.source === 'mock' && <p className="rounded-xl bg-white p-3 text-sm font-bold text-black">Demo result: sample text built from the file name and length. The video wasn’t watched.</p>}
      <section className="rounded-3xl bg-neon p-5 text-black">
        <p className="break-all text-sm font-bold">{item.platform}, {item.file_name}</p>
        <p className="font-display text-5xl font-black">{item.viral_score}<span className="text-lg">/100</span></p>
      </section>
      {!item.package?.length && <p>This older result has no content package. Analyze the video again.</p>}
      {item.package?.map(s => {
        const texts = s.items.map(i => i.text ?? i)
        return (
          <section key={s.heading} className="rounded-3xl border-2 border-white/30 p-4">
            <h2 className="mb-2 font-display font-bold text-neon">{s.heading}</h2>
            <div className="flex gap-2">
              <CopyButton label={s.heading === 'Hashtags' ? 'Copy All Hashtags' : 'Copy All'} text={texts.join(s.heading === 'Hashtags' ? ' ' : s.join ?? '\n')} />
              {s.top && <CopyButton label={`Copy ${s.top}`} text={texts.slice(0, s.top).join(' ')} />}
            </div>
            {s.note && <p className="mt-2 text-sm text-white/70">{s.note}</p>}
            <ul className="mt-3 flex flex-col gap-3">
              {s.items.map((entry, i) => (
                <li key={i} className="flex items-start justify-between gap-3">
                  <span className="min-w-0 whitespace-pre-line break-words">{texts[i]}{entry.score != null && <b className="block text-xs text-neon">Viral score {entry.score}</b>}</span>
                  {/Titles|Caption|Description|Hook/.test(s.heading) && <CopyButton text={texts[i]} />}
                </li>
              ))}
            </ul>
          </section>
        )
      })}
      <details><summary className="font-bold">Transcript</summary><p>{item.transcript}</p></details>
    </div>
  )
}

