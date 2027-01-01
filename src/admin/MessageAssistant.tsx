import { useMemo, useState } from 'react';

type Kind = 'announcement' | 'meeting' | 'reminder' | 'prayer' | 'roster' | 'appreciation';
const templates: Record<Kind,(topic:string,date:string,place:string,details:string)=>string> = {
 announcement:(t,d,p,x)=>`Builders for Christ! 🙏\n\nGNAAS CCTU NOTICE\n\n${t||'Important chapter announcement'}${d?'\nDate: '+d:''}${p?'\nVenue: '+p:''}${x?'\n\n'+x:''}\n\nLet us stay informed, united and committed to our mission.\n\nTheme: RESHARE\nGNAAS CCTU`,
 meeting:(t,d,p,x)=>`Builders for Christ! 🙏\n\nYou are warmly invited to our ${t||'chapter meeting'}.${d?'\nDate/Time: '+d:''}${p?'\nVenue: '+p:''}${x?'\n\nDetails: '+x:''}\n\nYour presence and participation matter. Kindly be punctual.\n\nGNAAS CCTU | RESHARE`,
 reminder:(t,d,p,x)=>`Builders for Christ! 👋\n\nA kind reminder about ${t||'our upcoming chapter activity'}.${d?'\nWhen: '+d:''}${p?'\nWhere: '+p:''}${x?'\n\n'+x:''}\n\nThank you for your cooperation.\nGNAAS CCTU | RESHARE`,
 prayer:(t,d,p,x)=>`Builders for Christ! 🙏\n\nLet us remember ${t||'our chapter and campus community'} in prayer.${d?'\nPrayer meeting: '+d:''}${p?'\nVenue: '+p:''}${x?'\n\nPrayer focus: '+x:''}\n\nMay we continue to grow in faith and service.\nGNAAS CCTU | RESHARE`,
 roster:(t,d,p,x)=>`Builders for Christ! 📋\n\nWEEKLY DUTY / SERVICE ROSTER\n${t||'Chapter service assignments'}${d?'\nWeek/Date: '+d:''}${p?'\nLocation: '+p:''}${x?'\n\n'+x:''}\n\nPlease check your assignment and contact the coordinator if you need assistance.\nGNAAS CCTU | RESHARE`,
 appreciation:(t,d,p,x)=>`Builders for Christ! 💛\n\nGNAAS CCTU appreciates ${t||'every member and volunteer'}.${d?'\nOccasion: '+d:''}${p?'\n'+p:''}${x?'\n\n'+x:''}\n\nThank you for serving with love and commitment. May God bless you.\nGNAAS CCTU | RESHARE`
};

export default function MessageAssistant() {
 const [kind,setKind]=useState<Kind>('announcement'),[topic,setTopic]=useState(''),[date,setDate]=useState(''),[place,setPlace]=useState(''),[details,setDetails]=useState(''),[draft,setDraft]=useState(''),[phone,setPhone]=useState(''),[notice,setNotice]=useState('');
 const generated=useMemo(()=>templates[kind](topic.trim(),date.trim(),place.trim(),details.trim()),[kind,topic,date,place,details]);
 const generate=()=>{setDraft(generated);setNotice('Draft prepared. Review and edit it before sharing.');};
 const copy=async()=>{try{await navigator.clipboard.writeText(draft);setNotice('Message copied.');}catch{setNotice('Clipboard access was blocked. Select the draft and copy it manually.');}};
 const whatsapp=()=>{if(!draft.trim())return;const digits=phone.replace(/\D/g,'');if(phone.trim()&&digits.length<8){setNotice('Enter a valid phone number with country code, or leave it blank to choose a recipient in WhatsApp.');return;}const url=digits?'https://wa.me/'+digits+'?text='+encodeURIComponent(draft):'https://wa.me/?text='+encodeURIComponent(draft);window.open(url,'_blank','noopener,noreferrer');setNotice('WhatsApp opened with your draft. Review it and press Send there.');};
 return <div className="message-assistant">
  <header className="panel-header"><div><h2>Chapter message assistant</h2><span className="panel-hint">Free built-in message helper. No paid AI or messaging service is connected.</span></div></header>
  <div className="admin-form">
   <div className="form-group"><label htmlFor="assistant-kind">Message type</label><select id="assistant-kind" value={kind} onChange={e=>setKind(e.target.value as Kind)}><option value="announcement">Chapter announcement</option><option value="meeting">Meeting invitation</option><option value="reminder">Reminder</option><option value="prayer">Prayer notice</option><option value="roster">Weekly roster</option><option value="appreciation">Appreciation</option></select></div>
   <div className="form-group"><label htmlFor="assistant-topic">Subject / activity</label><input id="assistant-topic" value={topic} onChange={e=>setTopic(e.target.value)} placeholder="e.g. Friday fellowship"/></div>
   <div className="form-row"><div className="form-group"><label htmlFor="assistant-date">Date / time (optional)</label><input id="assistant-date" value={date} onChange={e=>setDate(e.target.value)} placeholder="e.g. Friday, 5:00 PM"/></div><div className="form-group"><label htmlFor="assistant-place">Venue / location (optional)</label><input id="assistant-place" value={place} onChange={e=>setPlace(e.target.value)} placeholder="e.g. CCTU Auditorium"/></div></div>
   <div className="form-group"><label htmlFor="assistant-details">Additional information</label><textarea id="assistant-details" rows={4} value={details} onChange={e=>setDetails(e.target.value)} placeholder="Add instructions, assignments or other important information."/></div>
   <div className="form-actions"><button type="button" className="admin-primary" onClick={generate}>Generate message draft</button></div>
   <div className="form-group"><label htmlFor="assistant-draft">Review and edit before sharing</label><textarea id="assistant-draft" rows={12} value={draft} onChange={e=>setDraft(e.target.value)} placeholder="Your message draft will appear here…"/></div>
   <div className="form-group"><label htmlFor="assistant-phone">WhatsApp recipient number (optional, include country code)</label><input id="assistant-phone" value={phone} onChange={e=>setPhone(e.target.value)} placeholder="e.g. 233XXXXXXXXX"/><small className="field-hint">Leave blank to choose a recipient in WhatsApp. Only contact people you are authorized to message.</small></div>
   <div className="form-actions"><button type="button" className="admin-secondary" disabled={!draft.trim()} onClick={()=>void copy()}>Copy message</button><button type="button" className="admin-primary" disabled={!draft.trim()} onClick={whatsapp}>Open WhatsApp draft</button></div>
   {notice&&<p className="panel-hint" role="status">{notice}</p>}
   <p className="field-hint">This helper uses editable templates rather than a paid AI API. It never sends messages automatically. WhatsApp opens a draft; an administrator must review and press Send. Normal internet or mobile data charges may apply.</p>
  </div>
 </div>;
}
