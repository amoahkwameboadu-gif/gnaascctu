import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase, supabaseConfigured } from '../lib/supabase';

type Props = { children: ReactNode };

export default function AdminGate({ children }: Props) {
  const [session, setSession] = useState<Session | null>(null);
  const [checking, setChecking] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!supabase) { setChecking(false); return; }
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (active) { setSession(data.session); setChecking(false); }
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      setAuthorized(false);
    });
    return () => { active = false; listener.subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    if (!supabase || !session?.user) { setAuthorized(false); return; }
    let active = true;
    supabase.from('staff_roles').select('role').eq('user_id', session.user.id).maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        setAuthorized(Boolean(data && !error));
        if (error) setMessage(error.message);
        else if (!data) setMessage('This account has not been granted GNAAS CCTU staff access.');
      });
    return () => { active = false; };
  }, [session]);

  async function signIn(event: FormEvent) {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true); setMessage('');
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setMessage(error.message);
    setBusy(false);
  }

  if (!supabaseConfigured) return <main className="admin-shell"><section className="admin-panel"><h1>Admin setup required</h1><p>Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> to your Vercel project environment variables, then redeploy.</p></section></main>;
  if (checking) return <main className="admin-shell"><p className="panel-hint">Checking staff session…</p></main>;
  if (!session || !authorized) return (
    <main className="admin-shell">
      <section className="admin-panel" style={{ maxWidth: 460, margin: '8vh auto' }}>
        <a href="#home" className="back-link">← Public site</a>
        <h1>GNAAS CCTU Staff Login</h1>
        {!session ? <form className="admin-form" onSubmit={signIn}>
          <label htmlFor="staff-email">Email</label>
          <input id="staff-email" type="email" autoComplete="username" required value={email} onChange={e => setEmail(e.target.value)} />
          <label htmlFor="staff-password">Password</label>
          <input id="staff-password" type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} />
          <button type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        </form> : <button type="button" onClick={() => supabase?.auth.signOut()}>Sign out</button>}
        {message && <p role="alert" className="panel-hint">{message}</p>}
      </section>
    </main>
  );
  return <><div style={{ display: 'flex', justifyContent: 'flex-end', padding: '8px 20px' }}><button type="button" onClick={() => supabase?.auth.signOut()}>Sign out</button></div>{children}</>;
}
