import { useEffect, useState, type FormEvent } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

type Profile = { user_id: string; full_name: string; phone: string; church_name: string; ministry: string; bio: string; avatar_path: string | null; status: 'pending'|'approved'|'rejected'; admin_note?: string | null; phone_verified?: boolean };
const avatarUrl = (path: string | null) => path && supabase ? supabase.storage.from('member-avatars').getPublicUrl(path).data.publicUrl : '';

// Always send auth confirmation links to the live website, never the local development server.
const MEMBER_REDIRECT_URL = 'https://gnaascctu.vercel.app/#/members';

export default function MemberPortal() {
  const [user,setUser] = useState<User|null>(null);
  const [profile,setProfile] = useState<Profile|null>(null);
  const [pendingEmail,setPendingEmail] = useState('');
  const [mode,setMode] = useState<'login'|'register'>('register');
  const [email,setEmail] = useState(''); const [password,setPassword] = useState('');
  const [fullName,setFullName] = useState(''); const [phone,setPhone] = useState('');
  const [church,setChurch] = useState(''); const [ministry,setMinistry] = useState('');
  const [bio,setBio] = useState(''); const [photo,setPhoto] = useState<File|null>(null);
  const [busy,setBusy] = useState(false); const [message,setMessage] = useState('');
  const [otpCode,setOtpCode] = useState(''); const [otpBusy,setOtpBusy] = useState(false);

  async function loadProfile(current: User) {
    if (!supabase) return;
    const {data,error} = await supabase.from('member_profiles').select('*').eq('user_id',current.id).maybeSingle();
    if (error) { setMessage(error.message); return; }
    if (data) { setProfile(data as Profile); setFullName(data.full_name||''); setPhone(data.phone||''); setChurch(data.church_name||''); setMinistry(data.ministry||''); setBio(data.bio||''); }
  }
  useEffect(() => {
    if (!supabase) return;
    let alive=true;
    supabase.auth.getSession().then(async ({data})=>{ if(!alive)return; const current=data.session?.user??null; setUser(current); if(current) await loadProfile(current); });
    const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,session)=>{ setUser(session?.user??null); if(session?.user) window.setTimeout(()=>{ if(alive) void loadProfile(session.user); },0); else setProfile(null); });
    return ()=>{alive=false;subscription.unsubscribe();};
  },[]);

  async function authenticate(event: FormEvent) {
    event.preventDefault(); if(!supabase)return; setBusy(true);setMessage('');
    try {
      if(mode==='register') {
        const {data,error}=await supabase.auth.signUp({email,password,options:{data:{full_name:fullName},emailRedirectTo:MEMBER_REDIRECT_URL}});
        if(error)throw error;
        if(data.session?.user){setUser(data.session.user);await loadProfile(data.session.user);setMessage('Account created. Complete your profile and submit it for approval.');}
        else { setPendingEmail(email); setMessage('Your account request was received. Check your inbox and spam folder for the GNAAS CCTU confirmation email. Confirm your email before signing in.'); }
      } else {
        const {data,error}=await supabase.auth.signInWithPassword({email,password}); if(error)throw error;
        setUser(data.user); await loadProfile(data.user);
      }
    } catch(e){setMessage(e instanceof Error?e.message:String(e));} finally{setBusy(false);}
  }
  async function resendConfirmation() {
    if(!supabase||!pendingEmail)return; setBusy(true);setMessage('');
    try { const {error}=await supabase.auth.resend({type:'signup',email:pendingEmail,options:{emailRedirectTo:MEMBER_REDIRECT_URL}}); if(error)throw error; setMessage('A new confirmation email has been requested. Check your inbox and spam folder. If it still does not arrive, the chapter administrator must configure the project email service.'); } catch(e) { setMessage(e instanceof Error?e.message:String(e)); } finally { setBusy(false); }
  }

  async function verifyPhoneCode(event: FormEvent) {
    event.preventDefault(); if(!supabase)return; setOtpBusy(true); setMessage('');
    try { const {data,error}=await supabase.functions.invoke('member-phone-otp',{body:{action:'verify_code',code:otpCode}}); if(error)throw error; if(data?.error)throw new Error(data.error); setProfile(current=>current?{...current,phone_verified:true}:current); setOtpCode(''); setMessage(data?.message||'Phone number verified.'); }
    catch(e){setMessage(e instanceof Error?e.message:String(e));} finally{setOtpBusy(false);}
  }

  async function saveProfile(event: FormEvent) {
    event.preventDefault(); if(!supabase||!user)return; setBusy(true);setMessage('');
    try {
      let avatar_path=profile?.avatar_path??null;
      if(photo){
        if(photo.size>5*1024*1024)throw new Error('Profile picture must be 5 MB or smaller.');
        if(!['image/jpeg','image/png','image/webp'].includes(photo.type))throw new Error('Use a JPG, PNG or WEBP profile picture.');
        const ext=photo.name.split('.').pop()?.toLowerCase()||'jpg'; const path=user.id+'/'+crypto.randomUUID()+'.'+ext;
        const {error:uploadError}=await supabase.storage.from('member-avatars').upload(path,photo,{contentType:photo.type,upsert:false});
        if(uploadError)throw uploadError; avatar_path=path;
      }
      const payload={user_id:user.id,full_name:fullName.trim(),phone:phone.trim(),church_name:church.trim(),ministry:ministry.trim(),bio:bio.trim(),avatar_path,phone_verified:profile?.phone_verified??false,status:profile?.status==='approved'?'pending':profile?.status??'pending'};
      const {data,error}=await supabase.from('member_profiles').upsert(payload).select('*').single(); if(error)throw error;
      setProfile(data as Profile);setPhoto(null);setMessage('Your profile has been submitted/saved. Any changes to an approved profile are sent back for administrator approval before they appear in the public directory.');
    } catch(e){setMessage(e instanceof Error?e.message:String(e));} finally{setBusy(false);}
  }

  return <main className="member-page"><div className="member-wrap">
    <a className="back-link" href="#home">← Back to website</a>
    <header className="member-heading"><p className="eyebrow">GNAAS CCTU COMMUNITY</p><h1>Member profiles</h1><p>Create your account, keep your details up to date and connect with fellow members.</p></header>
    {!supabase ? <p role="alert">Member accounts are not configured. Please contact the chapter administrator.</p> : !user ? <section className="member-card">
      <div className="member-switch"><button className={mode==='register'?'selected':''} onClick={()=>setMode('register')}>Create account</button><button className={mode==='login'?'selected':''} onClick={()=>setMode('login')}>Member login</button></div>
      <form className="member-form" onSubmit={authenticate}>
        {mode==='register'&&<label>Full name<input required value={fullName} onChange={e=>setFullName(e.target.value)} autoComplete="name"/></label>}
        <label>Email address<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email"/></label>
        <label>Password<input type="password" required minLength={8} value={password} onChange={e=>setPassword(e.target.value)} autoComplete={mode==='register'?'new-password':'current-password'}/></label>
        <button className="btn btn-primary" disabled={busy}>{busy?'Please wait…':mode==='register'?'Create member account':'Sign in'}</button>
      </form>
    </section> : <section className="member-card">
      <div className="member-top"><div><p className="eyebrow">YOUR ACCOUNT</p><h2>My profile</h2></div><button className="member-signout" onClick={()=>supabase?.auth.signOut()}>Sign out</button></div>
      <div className="member-status">Application status: <strong>{profile?.status??'Pending'}</strong></div>
      {profile?.admin_note&&<p className="member-note">Admin message: {profile.admin_note}</p>}
      {profile?.status==='approved' && <section className="member-phone-verification"><h3>Phone number verification</h3>{profile.phone_verified ? <p>Your phone number has been verified.</p> : <><p>Ask a chapter administrator for your six-digit one-time code. The code expires after five minutes and can be used once.</p><form className="member-form" onSubmit={verifyPhoneCode}><label>Six-digit verification code<input inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={otpCode} onChange={e=>setOtpCode(e.target.value.replace(/\D/g,'').slice(0,6))}/></label><button className="btn btn-primary" disabled={otpBusy||otpCode.length!==6}>{otpBusy?'Verifying…':'Verify phone number'}</button></form></>}</section>}
      <form className="member-form" onSubmit={saveProfile}>
        <div className="member-avatar-row">{avatarUrl(profile?.avatar_path??null)?<img src={avatarUrl(profile?.avatar_path??null)} alt="Your profile"/>:<div className="member-avatar-placeholder">Add photo</div>}<label>Profile picture<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>setPhoto(e.target.files?.[0]??null)}/><small>JPG, PNG or WEBP. Maximum 5 MB.</small></label></div>
        <label>Full name<input required value={fullName} onChange={e=>setFullName(e.target.value)}/></label>
        <label>Phone number<input value={phone} onChange={e=>setPhone(e.target.value)} /></label>
        <label>Church / institution<input value={church} onChange={e=>setChurch(e.target.value)} placeholder="e.g. CCTU / home church"/></label>
        <label>Ministry / department<input value={ministry} onChange={e=>setMinistry(e.target.value)} placeholder="e.g. Music, Welfare, Evangelism"/></label>
        <label>About me<textarea rows={4} maxLength={500} value={bio} onChange={e=>setBio(e.target.value)}/></label>
        <button className="btn btn-primary" disabled={busy}>{busy?'Saving…':'Save and submit profile'}</button>
      </form>
    </section>}
    {message&&<p className="member-message" role="status">{message}</p>}
    {!user&&pendingEmail&&<section className="member-card"><h2>Confirm your email</h2><p>Confirmation sent to <strong>{pendingEmail}</strong>.</p><button className="btn btn-primary" type="button" disabled={busy} onClick={resendConfirmation}>{busy?'Sending…':'Resend confirmation email'}</button></section>}

  </div></main>;
}
