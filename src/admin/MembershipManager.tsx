import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
type Member={user_id:string;full_name:string;phone:string;church_name:string;ministry:string;bio:string;avatar_path:string|null;status:'pending'|'approved'|'rejected';admin_note:string|null;created_at:string};
const photo=(path:string|null)=>path&&supabase?supabase.storage.from('member-avatars').getPublicUrl(path).data.publicUrl:'';
export default function MembershipManager(){
 const [members,setMembers]=useState<Member[]>([]);const [filter,setFilter]=useState<'pending'|'approved'|'rejected'|'all'>('pending');const [busy,setBusy]=useState('');const [error,setError]=useState('');
 async function load(){if(!supabase)return;const q=supabase.from('member_profiles').select('*').order('created_at',{ascending:false});const {data,error}=filter==='all'?await q:await q.eq('status',filter);if(error)setError(error.message);else setMembers((data??[]) as Member[]);}
 useEffect(()=>{void load();},[filter]);
 async function update(member:Member,status:'approved'|'rejected'){if(!supabase)return;setBusy(member.user_id);setError('');const {error}=await supabase.from('member_profiles').update({status}).eq('user_id',member.user_id);if(error)setError(error.message);else await load();setBusy('');}
 return <div><header className="panel-header"><div><h2>Membership applications</h2><span className="panel-hint">Review member details and profile pictures before publishing them.</span></div><button className="admin-secondary" onClick={()=>void load()}>Refresh</button></header>
 <div className="member-admin-filters">{(['pending','approved','rejected','all'] as const).map(s=><button key={s} className={filter===s?'active':''} onClick={()=>setFilter(s)}>{s[0].toUpperCase()+s.slice(1)}</button>)}</div>
 {error&&<p role="alert" className="panel-hint">{error}</p>}
 <div className="admin-list">{members.map(m=><article className="member-review-card" key={m.user_id}>{photo(m.avatar_path)?<img src={photo(m.avatar_path)} alt="Member profile"/>:<div className="member-avatar-placeholder">G</div>}<div className="member-review-info"><strong>{m.full_name||'Name not provided'}</strong><span>{m.phone||'No phone'} · {m.church_name||'No church/institution'}</span><span>{m.ministry||'No ministry selected'}</span><p>{m.bio}</p><small>Submitted {new Date(m.created_at).toLocaleDateString()}</small><b className={'member-status-tag '+m.status}>{m.status}</b></div><div className="member-review-actions">{m.status!=='approved'&&<button className="admin-primary" disabled={busy===m.user_id} onClick={()=>void update(m,'approved')}>Approve</button>}{m.status!=='rejected'&&<button className="admin-secondary" disabled={busy===m.user_id} onClick={()=>void update(m,'rejected')}>Reject</button>}</div></article>)}</div>
 {!members.length&&<p className="panel-hint">No {filter==='all'?'':filter+' '}membership applications found.</p>}
 </div>;
}
