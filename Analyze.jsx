import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient'

const PLATFORMS = [
  { name: 'TikTok', icon: '🎵', label: '5 min', seconds: 300, ratio: '9:16', mb: 150 },
  { name: 'YouTube Shorts', icon: '⚡', label: '60 sec', seconds: 60, ratio: '9:16', mb: 100 },
  { name: 'YouTube Long', icon: '📺', label: '10 min', seconds: 600, ratio: '16:9', mb: 500 },
  { name: 'Instagram Reels', icon: '📸', label: '2 min', seconds: 120, ratio: '9:16', mb: 150 },
]
const primary = 'w-full rounded-full bg-neon px-6 py-4 font-bold text-black active:scale-95'
const option = 'block w-full cursor-pointer rounded-2xl border-2 border-white/40 p-4 text-center font-bold focus-within:border-neon'
const title = 'font-display text-3xl font-black leading-tight'
const clock = s => { const t = Math.round(s); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}` }

export default function Analyze({ userId }) {
  const [platform, setPlatform] = useState(null)
  const [picking, setPicking] = useState(true)
  const [file, setFile] = useState(null)
  const [url, setUrl] = useState('')
  const [meta, setMeta] = useState(null) // { duration, width, height } or { failed: true }
  const [link, setLink] = useState('')
  const [savedLink, setSavedLink] = useState('')
  const [status, setStatus] = useState('')
  const [analyzing, setAnalyzing] = useState(false)
const [result, setResult] = useState(null)
  const [busy, setBusy] = useState(false)
  const [stored, setStored] = useState(false)

  useEffect(() => {
    if (!file) return setUrl('')
    const next = URL.createObjectURL(file)
    setUrl(next)
    return () => URL.revokeObjectURL(next)
  }, [file])

  function choose(next) {
    setFile(next)
    setMeta(null)
    setSavedLink('')
    setStatus('')
    setStored(false)
  }

  function pick(e) {
    const next = e.target.files[0]
    e.target.value = ''
    if (next) choose(next)
  }

  function useLink(e) {
    e.preventDefault()
    if (!/^https?:\/\/\S+\.\S+/.test(link.trim())) return setStatus('Enter a full link starting with https://')
    choose(null)
    setSavedLink(link.trim())
  }

  if (picking) return (
    <>
      <h1 className={title}>Where are you posting?</h1>
      <div className="grid grid-cols-2 gap-3">
        {PLATFORMS.map(p => (
          <button key={p.name} onClick={() => { setPlatform(p); setPicking(false); setStatus('') }}
            className={`rounded-3xl border-2 p-4 text-left active:scale-95 ${platform?.name === p.name ? 'border-neon' : 'border-white/40'}`}>
            <span className="text-3xl" aria-hidden="true">{p.icon}</span>
            <span className="my-2 block font-bold text-neon">{p.name}</span>
            <span className="block text-sm">Up to {p.label}<br />{p.ratio}<br />Max {p.mb}MB</span>
          </button>
        ))}
      </div>
    </>
  )

  const duration = meta?.duration
  const readable = Number.isFinite(duration) && duration > 0
  const problems = []
  if (readable && duration > platform.seconds)
    problems.push(`Your video is too long for ${platform.name}. Trim to ${platform.label} or change platform`)
  if (file && file.size > platform.mb * 1024 * 1024)
    problems.push(`Your file is too big for ${platform.name}. Keep it under ${platform.mb}MB or change platform`)
  if (meta && !readable)
    problems.push('We couldn’t read this video’s length. Try an MP4 (H.264) file.')
  const wrongShape = meta?.width > 0 &&
    Math.abs(meta.width / meta.height - (platform.ratio === '9:16' ? 9 / 16 : 16 / 9)) > 0.05
async function extractFrames() {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video')
    video.muted = true
    video.playsInline = true
    video.src = URL.createObjectURL(file)
    video.onloadedmetadata = async () => {
      try {
        const canvas = document.createElement('canvas')
        const scale = Math.min(1, 512 / video.videoWidth)
        canvas.width = Math.round(video.videoWidth * scale)
        canvas.height = Math.round(video.videoHeight * scale)
        const ctx = canvas.getContext('2d')
        const times = [0.1, 0.25, 0.5, 0.75, 0.95].map(p => Math.max(0.1, video.duration * p))
        const frames = []
        for (const t of times) {
          await new Promise(done => {
            video.onseeked = done
            video.currentTime = t
          })
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
          frames.push(canvas.toDataURL('image/jpeg', 0.7).split(',')[1])
        }
        URL.revokeObjectURL(video.src)
        resolve(frames)
      } catch (e) { reject(e) }
    }
    video.onerror = () => reject(new Error('Could not read video frames'))
  })
}

async function analyze() {
  if (!file) { setStatus('Choose a video file first. Links cannot be analyzed yet.'); return }
  setAnalyzing(true)
  setResult(null)
  setStatus('Analyzing your video with AI...')
  try {
    const frames = await extractFrames()
    const r = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        frames,
        platform: platform.name,
        niches: [],
        duration: meta?.duration || 0,
        fileName: file.name
      })
    })
    const data = await r.json()
    if (!r.ok) throw new Error(data.error || 'Analysis failed')
    setResult(data)
    setStatus('Analysis ready.')
  } catch (e) {
    setStatus('Analysis failed: ' + e.message)
  } finally {
    setAnalyzing(false)
  }
}
  async function upload() {
    setBusy(true)
    setStatus('')
    const extension = file.name.split('.').pop().toLowerCase().replace(/[^a-z0-9]/g, '') || 'mp4'
    const path = `${userId}/${platform.name.toLowerCase().replaceAll(' ', '-')}/${Date.now()}.${extension}`
    const { error } = await supabase.storage.from('videos').upload(path, file, { contentType: file.type })
    setBusy(false)
    if (error) return setStatus(`Upload failed: ${error.message}`)
    setStored(true)
    setStatus('Video saved.')
  }

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <p className="rounded-full bg-neon px-4 py-2 text-sm font-bold text-black">Platform: {platform.name}</p>
        <button className="text-sm underline disabled:opacity-40" disabled={busy} onClick={() => setPicking(true)}>Change Platform</button>
      </div>
      <h1 className={title}>Add your video</h1>
      <fieldset disabled={busy} className="flex flex-col gap-3">
        <label className={option}>Upload from Gallery
          <input type="file" accept="video/*" className="sr-only" onChange={pick} />
        </label>
        <label className={option}>Record
          <input type="file" accept="video/*" capture="environment" className="sr-only" onChange={pick} />
        </label>
        <form onSubmit={useLink} className="flex gap-2">
          <input type="url" aria-label="Video link" placeholder="Paste Link" value={link} onChange={e => setLink(e.target.value)}
            className="min-w-0 flex-1 rounded-2xl border-2 border-white/40 bg-black px-4" />
          <button className="rounded-2xl bg-white px-4 py-3 font-bold text-black">Add</button>
        </form>
      </fieldset>

      {url && <>
        <video key={url} src={url} controls playsInline preload="metadata" className="max-h-96 w-full rounded-2xl"
          onLoadedMetadata={e => setMeta({ duration: e.target.duration, width: e.target.videoWidth, height: e.target.videoHeight })}
          onError={() => setMeta({ failed: true })} />
        <p>Duration: {readable ? clock(duration) : meta ? 'unknown' : 'reading…'}<br />File size: {(file.size / 1048576).toFixed(1)}MB</p>
        {problems.map(p => <p key={p} role="alert" className="rounded-2xl border-2 border-neon p-4 font-bold">⚠️ {p}</p>)}
        {wrongShape && <p className="text-neon">Tip: {platform.name} works best in {platform.ratio}.</p>}
        <button className={primary} disabled={!readable || problems.length > 0 || busy || stored} onClick={upload}>
          {busy ? 'Uploading…' : stored ? 'Saved' : 'Save video'}
        </button>
      </>}

      {savedLink && <div className="rounded-2xl border-2 border-white/40 p-4">
        <video key={savedLink} src={savedLink} controls playsInline className="w-full" onError={e => { e.target.hidden = true }} />
        <a href={savedLink} target="_blank" rel="noreferrer" className="break-all text-neon underline">{savedLink}</a>
        <p className="mt-2 text-sm">Links aren’t saved to storage, and their length and size aren’t checked. Upload the file to save it.</p>
      </div>}

      <button className={primary} disabled={!file || analyzing} onClick={analyze}>
  {analyzing ? 'Analyzing...' : 'Analyze with AI'}
</button>

{result && <div className="rounded-2xl border-2 border-white/40 p-4 space-y-3">
  <p><strong>Hook score:</strong> {result.hookScore}/100</p>
  <p>{result.summary}</p>
  <p><strong>Hook:</strong> {result.hookFeedback}</p>
  <div><strong>Titles</strong>{result.titles?.map(t => <p key={t}>• {t}</p>)}</div>
  <p><strong>Description:</strong> {result.description}</p>
  <p><strong>Hashtags:</strong> {result.hashtags?.join(' ')}</p>
  <p><strong>Best time:</strong> {result.bestTime}</p>
  <p>{result.bestTimeReason}</p>
  <p><strong>Cover text:</strong> {result.coverText}</p>
  <div><strong>Improve</strong>{result.improvements?.map(t => <p key={t}>• {t}</p>)}</div>
</div>}
      {status && <p role="status" className="text-neon">{status}</p>}
    </>
  )
}
