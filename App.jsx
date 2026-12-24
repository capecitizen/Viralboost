import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient'
import Analyze from './Analyze.jsx'

const NICHES = ['Comedy', 'Music', 'Dance', 'Education', 'Lifestyle', 'Sports', 'Business']
const TABS = [['home', '🏠', 'Home'], ['analyze', '🎬', 'Analyze'], ['calendar', '📅', 'Calendar'], ['boost', '🚀', 'Boost'], ['profile', '👤', 'Profile']]

const primary = 'w-full rounded-full bg-neon px-6 py-4 font-bold text-black active:scale-95'
const secondary = 'w-full rounded-full border-2 border-white px-6 py-4 font-bold active:scale-95'
const title = 'font-display text-3xl font-black leading-tight'

const Logo = () => <p className="font-display text-xl font-black">Viral<span className="text-neon">Boost</span></p>
const Screen = ({ children }) => <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-5 px-6 pt-8 pb-28">{children}</main>

function Landing({ onStart }) {
  return (
    <Screen>
      <Logo />
      <div className="my-auto">
        <h1 className="font-display text-4xl font-black leading-tight text-neon">Make your next post hit harder.</h1>
        <p className="mt-4 text-lg">A home for creators to plan, review and grow their videos.</p>
      </div>
      <button className={primary} onClick={() => onStart('signup')}>Create free account</button>
      <button className={secondary} onClick={() => onStart('login')}>Log in</button>
    </Screen>
  )
}

function Auth({ initialMode, onBack }) {
  const [mode, setMode] = useState(initialMode)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const signup = mode === 'signup'

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setMessage('')
    const { data, error } = signup
      ? await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin } })
      : await supabase.auth.signInWithPassword({ email, password })
    if (error) setMessage(error.message)
    else if (signup && !data.session) setMessage('Check your email to confirm your account, then log in.')
    setBusy(false)
  }

  async function google() {
    const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin } })
    if (error) setMessage(error.message)
  }

  const input = 'w-full rounded-xl border border-white/40 bg-black px-4 py-4 focus:border-neon'
  return (
    <Screen>
      <button className="self-start text-neon" onClick={onBack}>Back</button>
      <Logo />
      <h1 className={title}>{signup ? 'Create your account' : 'Welcome back'}</h1>
      <form onSubmit={submit} className="flex flex-col gap-3">
        <input className={input} type="email" required aria-label="Email" placeholder="Email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} />
        <input className={input} type="password" required minLength={6} aria-label="Password" placeholder="Password (6+ characters)" autoComplete={signup ? 'new-password' : 'current-password'} value={password} onChange={e => setPassword(e.target.value)} />
        <button className={primary} disabled={busy}>{busy ? 'Please wait…' : signup ? 'Sign up' : 'Log in'}</button>
      </form>
      <button className={secondary} onClick={google}>Continue with Google</button>
      {message && <p role="alert" className="text-neon">{message}</p>}
      <button className="underline" onClick={() => { setMode(signup ? 'login' : 'signup'); setMessage('') }}>
        {signup ? 'Have an account? Log in' : 'New here? Sign up'}
      </button>
    </Screen>
  )
}

function Onboarding({ userId, initial = [], onSaved, onCancel }) {
  const [picked, setPicked] = useState(initial)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const toggle = n => setPicked(p => p.includes(n) ? p.filter(x => x !== n) : [...p, n])

  async function save() {
    setBusy(true)
    setError('')
    const { data, error } = await supabase.from('profiles')
      .upsert({ id: userId, niches: picked, updated_at: new Date().toISOString() })
      .select().single()
    setBusy(false)
    if (error) setError(`Couldn’t save: ${error.message}`)
    else onSaved(data)
  }

  return (
    <Screen>
      <Logo />
      <h1 className={title}>What do you post?</h1>
      <p>Pick all that apply.</p>
      <div className="flex flex-wrap gap-3">
        {NICHES.map(n => (
          <button key={n} aria-pressed={picked.includes(n)} onClick={() => toggle(n)}
            className={`rounded-full border-2 px-5 py-3 font-bold ${picked.includes(n) ? 'border-neon bg-neon text-black' : 'border-white/40'}`}>{n}</button>
        ))}
      </div>
      {error && <p role="alert" className="text-neon">{error}</p>}
      <button className={`${primary} mt-auto`} disabled={!picked.length || busy} onClick={save}>{busy ? 'Saving…' : 'Save niches'}</button>
      {onCancel && <button className={secondary} onClick={onCancel}>Cancel</button>}
    </Screen>
  )
}

function Main({ user, profile, onProfile }) {
  const [tab, setTab] = useState('home')
  const [editing, setEditing] = useState(false)

  if (editing) return <Onboarding userId={user.id} initial={profile.niches} onCancel={() => setEditing(false)}
    onSaved={p => { onProfile(p); setEditing(false) }} />

  const soon = (heading, text) => (
    <>
      <h1 className={title}>{heading}</h1>
      <p>{text}</p>
      <button className={secondary} onClick={() => setTab('home')}>Back to Home</button>
    </>
  )

  return (
    <Screen>
      <Logo />
      {tab === 'home' && <>
        <h1 className={title}>Welcome, {user.user_metadata?.full_name || user.email.split('@')[0]}</h1>
        <section className="rounded-3xl bg-neon p-5 text-black">
          <h2 className="font-bold">Your niche</h2>
          <p className="font-display text-xl font-black">{profile.niches.join(', ')}</p>
        </section>
        <button className={primary} onClick={() => setTab('analyze')}>Analyze New Video</button>
        <button className={secondary} onClick={() => setTab('history')}>View History</button>
      </>}
      {tab === 'analyze' && <Analyze userId={user.id} />}
      {tab === 'history' && soon('History', 'No analyses yet. They’ll appear here once video analysis is live.')}
      {tab === 'calendar' && soon('Calendar', 'Post planning arrives in a later phase.')}
      {tab === 'boost' && soon('Boost', 'Growth tools arrive in a later phase.')}
      {tab === 'profile' && <>
        <h1 className={title}>Profile</h1>
        <p className="break-all">{user.email}</p>
        <p className="text-neon">{profile.niches.join(', ')}</p>
        <button className={primary} onClick={() => setEditing(true)}>Edit niches</button>
        <button className={secondary} onClick={() => supabase.auth.signOut()}>Log out</button>
      </>}
      <nav className="fixed inset-x-0 bottom-0 border-t border-white/20 bg-black pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto grid max-w-md grid-cols-5">
          {TABS.map(([id, icon, label]) => (
            <button key={id} onClick={() => setTab(id)} aria-current={tab === id ? 'page' : undefined}
              className={`py-3 text-xs ${tab === id ? 'font-bold text-neon' : 'text-white'}`}>
              <span className="block text-xl" aria-hidden="true">{icon}</span>{label}
            </button>
          ))}
        </div>
      </nav>
    </Screen>
  )
}

export default function App() {
  const [session, setSession] = useState(undefined) // undefined = still checking
  const [loaded, setLoaded] = useState(null) // { userId, profile, error }
  const [authMode, setAuthMode] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const userId = session?.user.id

  useEffect(() => {
    if (!supabase) return
    const { data } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s)
      if (s) setAuthMode(null)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    setLoaded(null)
    if (!userId) return
    let stale = false
    supabase.from('profiles').select('*').eq('id', userId).maybeSingle()
      .then(({ data, error }) => { if (!stale) setLoaded({ userId, profile: data, error }) })
    return () => { stale = true }
  }, [userId, attempt])

  if (!supabase) return <Screen><Logo /><p>Add your Supabase URL and anon key to a .env file, then restart the dev server.</p></Screen>
  if (session === undefined) return <Screen><Logo /><p>Loading…</p></Screen>
  if (!session) return authMode
    ? <Auth initialMode={authMode} onBack={() => setAuthMode(null)} />
    : <Landing onStart={setAuthMode} />
  if (loaded?.userId !== userId) return <Screen><Logo /><p>Loading your profile…</p></Screen>
  if (loaded.error) return (
    <Screen>
      <Logo />
      <p role="alert">Couldn’t load your profile: {loaded.error.message}</p>
      <button className={primary} onClick={() => setAttempt(a => a + 1)}>Try again</button>
      <button className={secondary} onClick={() => supabase.auth.signOut()}>Log out</button>
    </Screen>
  )
  const setProfile = profile => setLoaded({ userId, profile })
  if (!loaded.profile?.niches.length) return <Onboarding userId={userId} onSaved={setProfile} />
  return <Main user={session.user} profile={loaded.profile} onProfile={setProfile} />
}
