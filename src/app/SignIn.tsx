import { useState, type FormEvent, type ReactNode } from 'react'
import { useSearchParams } from 'react-router'
import { backend } from '../data/backend'
import { Go, go } from './Go'
import { enter, say } from './session'

function Sheet({ title, sub, children }: { title: string; sub: string; children: ReactNode }) {
  return (
    <main className="gate">
      <section className="glass card">
        <div className="brand"><i></i>Daysbook</div>
        <h1 className="h2">{title}</h1>
        <p className="muted">{sub}</p>
        {children}
      </section>
    </main>
  )
}

/** Runs a form's action, shows its error, and blocks a second click meanwhile */
function useForm(action: (data: Record<string, string>) => Promise<string | void>) {
  const [error, setError] = useState(''), [busy, setBusy] = useState(false)
  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (busy) return
    const data = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>
    setBusy(true); setError('')
    try { setError((await action(data)) || '') } catch { setError('No connection. Check your internet and try again.') } finally { setBusy(false) }
  }
  return { error, busy, onSubmit }
}

const Field = ({ label, ...rest }: { label: string } & React.ComponentProps<'input'>) => (
  <label><span className="lab">{label}</span><input className="in" required {...rest} /></label>
)
const Fault = ({ text }: { text: string }) => <div role="alert" className="fault">{text}</div>

export function SignIn() {
  const f = useForm(async ({ email, password }) => {
    const { data, error } = await backend.auth.signIn.email({ email: email.trim(), password })
    if (error) return say(error)
    if (data?.user) await enter(data.user)
  })
  return (
    <Sheet title="Sign in" sub="Pick up where you left off.">
      <form onSubmit={f.onSubmit}>
        <Field label="Email" name="email" type="email" autoComplete="email" />
        <Field label="Password" name="password" type="password" autoComplete="current-password" />
        <Fault text={f.error} />
        <button className="btn btn-main" disabled={f.busy}>{f.busy ? 'Signing in' : 'Sign in'}</button>
      </form>
      <div className="ways"><Go className="link" href="/sign-up">Create an account</Go><Go className="link" href="/forgot-password">Forgot password?</Go></div>
    </Sheet>
  )
}

export function SignUp() {
  const f = useForm(async ({ name, email, password }) => {
    const { data, error } = await backend.auth.signUp.email({ name: name.trim(), email: email.trim(), password })
    if (error) return say(error)
    if (data?.user) await enter(data.user)
  })
  return (
    <Sheet title="Create your account" sub="Workouts, food, health, books, learning and goals in one place.">
      <form onSubmit={f.onSubmit}>
        <Field label="Your name" name="name" autoComplete="name" maxLength={80} />
        <Field label="Email" name="email" type="email" autoComplete="email" />
        <Field label="Password, at least 8 characters" name="password" type="password" autoComplete="new-password" minLength={8} />
        <Fault text={f.error} />
        <button className="btn btn-main" disabled={f.busy}>{f.busy ? 'Creating account' : 'Create account'}</button>
      </form>
      <div className="ways"><Go className="link" href="/sign-in">I already have an account</Go></div>
    </Sheet>
  )
}

export const Goodbye = () => (
  <Sheet title="Your data is deleted" sub="Everything you stored has been erased. Your email address and sign-in are removed within about a week. If you sign in before then, you start again with an empty Daysbook.">
    <div className="ways"><Go className="link" href="/sign-in">Back to sign in</Go></div>
  </Sheet>
)

export function ForgotPassword() {
  const [sent, setSent] = useState('')
  const f = useForm(async ({ email }) => {
    const { error } = await backend.auth.requestPasswordReset({ email: email.trim(), redirectTo: location.origin + '/reset-password' })
    if (error) return say(error)
    setSent(email.trim())
  })
  if (sent) return <Sheet title="Check your email" sub={`If there is an account for ${sent}, a link to choose a new password is on its way.`}><div className="ways"><Go className="link" href="/sign-in">Back to sign in</Go></div></Sheet>
  return (
    <Sheet title="Forgot your password?" sub="Enter your email and we will send you a link to choose a new one.">
      <form onSubmit={f.onSubmit}>
        <Field label="Email" name="email" type="email" autoComplete="email" />
        <Fault text={f.error} />
        <button className="btn btn-main" disabled={f.busy}>{f.busy ? 'Sending' : 'Send the link'}</button>
      </form>
      <div className="ways"><Go className="link" href="/sign-in">Back to sign in</Go></div>
    </Sheet>
  )
}

export function ResetPassword() {
  const [params] = useSearchParams(), token = params.get('token') ?? '', [done, setDone] = useState(false)
  const f = useForm(async ({ password }) => {
    const { error } = await backend.auth.resetPassword({ token, newPassword: password })
    if (error) return say(error)
    setDone(true)
  })
  if (done) return <Sheet title="Password changed" sub="Sign in with your new password."><button className="btn btn-main" onClick={() => go('/sign-in')}>Sign in</button></Sheet>
  if (!token) return <Sheet title="This link does not work" sub="It may have expired or been used already."><div className="ways"><Go className="link" href="/forgot-password">Ask for a new link</Go></div></Sheet>
  return (
    <Sheet title="Choose a new password" sub="You will use it the next time you sign in.">
      <form onSubmit={f.onSubmit}>
        <Field label="New password, at least 8 characters" name="password" type="password" autoComplete="new-password" minLength={8} />
        <Fault text={f.error} />
        <button className="btn btn-main" disabled={f.busy}>{f.busy ? 'Saving' : 'Save password'}</button>
      </form>
    </Sheet>
  )
}
