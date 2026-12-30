import { useState } from 'preact/hooks';
import { sb } from './sb';
import { Icon } from './ui';

type Mode = 'signin' | 'signup' | 'reset' | 'newpass';

export function Login({ mode: initial = 'signin', onDone }: { mode?: Mode; onDone?: () => void }) {
  const [mode, setMode] = useState<Mode>(initial);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const redirect = `${location.origin}/admin`;

  async function submit(e: Event) {
    e.preventDefault(); setBusy(true); setMsg(null);
    try {
      if (mode === 'signin') {
        const { error } = await sb.auth.signInWithPassword({ email, password });
        if (error) throw new Error(/confirm/i.test(error.message) ? 'Confirm your email first: open the link we sent you.' : 'Wrong email or password.');
      } else if (mode === 'signup') {
        if (password.length < 10) throw new Error('Use at least 10 characters for your password.');
        const { error } = await sb.auth.signUp({ email, password, options: { emailRedirectTo: redirect } });
        if (error) throw error;
        setMsg({ kind: 'ok', text: 'Check your inbox and open the confirmation link, then sign in here.' }); setMode('signin');
      } else if (mode === 'reset') {
        const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: `${redirect}#reset` });
        if (error) throw error;
        setMsg({ kind: 'ok', text: 'If that email has an account, a reset link is on its way.' });
      } else {
        if (password.length < 10) throw new Error('Use at least 10 characters for your password.');
        const { error } = await sb.auth.updateUser({ password });
        if (error) throw error;
        history.replaceState(null, '', '/admin'); onDone?.();
      }
    } catch (err) { setMsg({ kind: 'error', text: (err as Error).message }); }
    finally { setBusy(false); }
  }

  const title = { signin: 'Welcome back', signup: 'Create your admin account', reset: 'Reset your password', newpass: 'Choose a new password' }[mode];
  const lead = {
    signin: 'Sign in to manage donations, applications and the website.',
    signup: 'Only emails approved by the foundation can access the dashboard.',
    reset: 'We’ll email you a link to choose a new password.',
    newpass: 'Pick something long and unique to you.',
  }[mode];

  return (
    <div class="login">
      <section class="login-art">
        <a class="login-brand" href="/"><img src="/logo-mark.png" alt="" width="52" height="52" /><span>Oscar Wizzy<small>Foundation</small></span></a>
        <div>
          <p class="login-quote">Every young person deserves a fair start.</p>
          <ul>
            <li><Icon name="check" />Follow donations as they arrive</li>
            <li><Icon name="check" />Reply to volunteers, partners and messages</li>
            <li><Icon name="check" />Update projects, news and photos live</li>
          </ul>
        </div>
        <p class="login-foot">© {new Date().getFullYear()} Oscar Wizzy Foundation</p>
      </section>
      <section class="login-panel">
        <a class="back-site" href="/"><Icon name="back" size={16} />Back to website</a>
        <form class="login-card" onSubmit={submit}>
          <h1>{title}</h1>
          <p class="muted">{lead}</p>
          {mode !== 'newpass' && (
            <label class="fld"><span>Email</span><input type="email" required autocomplete="email" value={email} onInput={(e) => setEmail(e.currentTarget.value)} /></label>
          )}
          {mode !== 'reset' && (
            <label class="fld"><span>{mode === 'newpass' ? 'New password' : 'Password'}</span>
              <input type="password" required minLength={mode === 'signin' ? 1 : 10} autocomplete={mode === 'signin' ? 'current-password' : 'new-password'} value={password} onInput={(e) => setPassword(e.currentTarget.value)} />
            </label>
          )}
          {msg && <p class={`login-msg ${msg.kind}`} role="alert">{msg.text}</p>}
          <button class="b primary big" disabled={busy}>{busy ? 'Please wait…' : { signin: 'Sign in', signup: 'Create account', reset: 'Send reset link', newpass: 'Save password' }[mode]}</button>
          {mode === 'signin' && (
            <div class="login-links">
              <button type="button" class="linkish" onClick={() => { setMode('reset'); setMsg(null); }}>Forgot password?</button>
              <button type="button" class="linkish" onClick={() => { setMode('signup'); setMsg(null); }}>First time? Create your account</button>
            </div>
          )}
          {(mode === 'signup' || mode === 'reset') && <button type="button" class="linkish" onClick={() => { setMode('signin'); setMsg(null); }}>Back to sign in</button>}
        </form>
      </section>
    </div>
  );
}
