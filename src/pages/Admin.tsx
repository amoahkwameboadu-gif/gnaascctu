/* ==========================================================================
   GNAAS CCTU CHAPTER — ADMIN PORTAL
   Deliberately simple: three panels for the three things the chapter
   publishes, plus a small status badge. Everything else is automatic.
   ========================================================================== */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import adminCss from '../styles/admin.css?raw';
import FileDropZone from '../admin/FileDropZone';
import { AutoTextarea, CharCounter, SubmitButton } from '../admin/fields';
import { ToastContainer, useToasts } from '../admin/toast';
import {
  adminAddEvent,
  adminAddMediaUpdate,
  adminDeleteEvent,
  adminDeleteMediaUpdate,
  adminLoadContent,
  adminSaveMessage,
  adminSaveSiteLogo,
  adminSaveExecutive,
  adminDeleteExecutive,
  adminAddSlideshowImage,
  adminUpdateSlideshowImage,
  adminDeleteSlideshowImage,
  adminAddMinistryMedia,
  adminDeleteMinistryMedia,
  fetchSiteBranding,
  adminUploadMedia,
  getModeInfo,
  type ChapterContent,
  type ChapterEvent,
  type ContentMode,
  type MediaUpdate,
  type ChapterExecutive,
  type SlideshowImage,
  type MinistryMedia,
} from '../lib/supabaseContent';
import { eventDateLabel } from '../lib/eventDate';
import MembershipManager from '../admin/MembershipManager';
import MessageAssistant from '../admin/MessageAssistant';

const SITE_TITLE = 'GNAAS CCTU Chapter | Ghana National Association of Adventist Students';
const ADMIN_TITLE = 'GNAAS CCTU | Admin';

type FormId = 'message-form' | 'media-update-form' | 'event-form' | 'executive-form' | 'slideshow-form' | 'ministry-form';
type MinistryKey = 'music' | 'welfare' | 'evangelism' | 'sports' | 'education' | 'social';
const MINISTRY_OPTIONS: { value: MinistryKey; label: string }[] = [
  { value: 'music', label: 'Music' }, { value: 'welfare', label: 'Welfare' },
  { value: 'evangelism', label: 'Evangelism' }, { value: 'sports', label: 'Sports' },
  { value: 'education', label: 'Education' }, { value: 'social', label: 'Social' },
];

const errorMessage = (error: unknown) => (error instanceof Error ? error.message : String(error));

/* ---------- Draft auto-save (same storage keys as the original admin.js) ---------- */
function readDraft(formId: FormId): Record<string, string> | null {
  try {
    const raw = localStorage.getItem(`draft_${formId}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
function saveDraft(formId: FormId, data: Record<string, string>) {
  try {
    localStorage.setItem(`draft_${formId}`, JSON.stringify(data));
  } catch {
    /* storage full or blocked */
  }
}
function clearDraft(formId: FormId) {
  try {
    localStorage.removeItem(`draft_${formId}`);
  } catch {
    /* ignore */
  }
}

export default function Admin() {
  const { toasts, showToast, dismissToast, removeToast } = useToasts();
  const [mode, setMode] = useState<ContentMode | null>(null);
  const [ready, setReady] = useState(false);
  const readyRef = useRef(false);
  const startedRef = useRef(false);

  const [events, setEvents] = useState<ChapterEvent[]>([]);
  const [mediaUpdates, setMediaUpdates] = useState<MediaUpdate[]>([]);
  const [executives, setExecutives] = useState<ChapterExecutive[]>([]);
  const [slideshowImages, setSlideshowImages] = useState<SlideshowImage[]>([]);
  const [ministryMedia, setMinistryMedia] = useState<MinistryMedia[]>([]);
  const [activeTab, setActiveTab] = useState<'overview' | 'message' | 'events' | 'media' | 'branding' | 'executives' | 'slideshow' | 'ministries' | 'members' | 'assistant'>('overview');
  const [logoPreview, setLogoPreview] = useState('');
  const [savingLogo, setSavingLogo] = useState(false);
  const logoFileRef = useRef<HTMLInputElement>(null);
  const executiveFileRef = useRef<HTMLInputElement>(null);
  const slideshowFileRef = useRef<HTMLInputElement>(null);
  const ministryFileRef = useRef<HTMLInputElement>(null);
  const ministryFolderRef = useRef<HTMLInputElement>(null);
  const [editingExecutiveId, setEditingExecutiveId] = useState<string | undefined>();
  const [executiveName, setExecutiveName] = useState('');
  const [executiveRole, setExecutiveRole] = useState('');
  const [executiveBio, setExecutiveBio] = useState('');
  const [executiveGroup, setExecutiveGroup] = useState('Core Executives');
  const [executiveOrder, setExecutiveOrder] = useState('0');
  const [editingSlideId, setEditingSlideId] = useState<string | undefined>();
  const [slideshowTitle, setSlideshowTitle] = useState('');
  const [slideshowCaption, setSlideshowCaption] = useState('');
  const [ministryKey, setMinistryKey] = useState<MinistryKey>('music');
  const [ministryTitle, setMinistryTitle] = useState('');
  const [ministryDescription, setMinistryDescription] = useState('');
  const [loadingForm, setLoadingForm] = useState<FormId | null>(null);

  // Latest message form
  const [messageTitle, setMessageTitle] = useState('');
  const [messageBody, setMessageBody] = useState('');
  const messageFileRef = useRef<HTMLInputElement>(null);

  // Media update form
  const [mediaTitle, setMediaTitle] = useState('');
  const [mediaBody, setMediaBody] = useState('');
  const mediaFileRef = useRef<HTMLInputElement>(null);
  const [mediaReset, setMediaReset] = useState(0);

  // Calendar event form
  const [eventTitle, setEventTitle] = useState('');
  const [eventCategory, setEventCategory] = useState('worship');
  const [eventDescription, setEventDescription] = useState('');
  const [eventDate, setEventDate] = useState('');

  /* The original admin page never loaded the theme script, so it is always light. */
  useEffect(() => {
    ministryFolderRef.current?.setAttribute('webkitdirectory', '');
    ministryFolderRef.current?.setAttribute('directory', '');
  }, []);

  useLayoutEffect(() => {
    const root = document.documentElement;
    const previousTheme = root.getAttribute('data-theme');
    root.removeAttribute('data-theme');
    document.title = ADMIN_TITLE;
    return () => {
      if (previousTheme) root.setAttribute('data-theme', previousTheme);
      document.title = SITE_TITLE;
    };
  }, []);

  const applyContent = useCallback((data: ChapterContent) => {
    setEvents(data.events);
    setMediaUpdates(data.mediaUpdates);
    setExecutives(data.executives ?? []);
    setSlideshowImages(data.slideshowImages ?? []);
    setMinistryMedia(data.ministryMedia ?? []);
  }, []);

  /** Keeps the little status badge honest after every save. */
  const refreshMode = useCallback(() => setMode(getModeInfo().mode), []);

  const restoreDrafts = useCallback(() => {
    const forms: [FormId, Record<string, (value: string) => void>][] = [
      ['message-form', { 'message-title': setMessageTitle, 'message-body': setMessageBody }],
      ['media-update-form', { 'media-update-title': setMediaTitle, 'media-update-body': setMediaBody }],
      ['event-form', { 'event-title': setEventTitle, 'event-description': setEventDescription }],
    ];
    forms.forEach(([formId, setters]) => {
      const draft = readDraft(formId);
      if (!draft) return;
      Object.entries(setters).forEach(([fieldId, set]) => {
        if (draft[fieldId]) set(draft[fieldId]);
      });
    });
  }, []);

  /* ---------- Load the current content once ---------- */
  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    (async () => {
      try {
        const { data, info } = await adminLoadContent();
        const branding = await fetchSiteBranding().catch(() => null);
        if (branding?.logoUrl) setLogoPreview(branding.logoUrl);
        applyContent(data);
        setMode(info.mode);

        if (!readyRef.current) {
          readyRef.current = true;
          if (data.latestMessage) {
            setMessageTitle(data.latestMessage.title);
            setMessageBody(data.latestMessage.body);
          }
          restoreDrafts();
          setReady(true);
        }
      } catch (error) {
        showToast(errorMessage(error), 'error');
      }
    })();
  }, [applyContent, restoreDrafts, showToast]);

  /* ---------- Clear draft on Ctrl/Cmd + S ---------- */
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 's') return;
      e.preventDefault();
      const activeForm = document.querySelector('form:focus-within') || document.querySelector('form');
      const submitBtn = activeForm?.querySelector<HTMLButtonElement>('button[type="submit"]');
      if (submitBtn && !submitBtn.disabled) submitBtn.click();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  /* ---------- Draft-aware field handlers ---------- */
  const draftValues: Record<FormId, Record<string, string>> = {
    'message-form': { 'message-title': messageTitle, 'message-body': messageBody },
    'media-update-form': { 'media-update-title': mediaTitle, 'media-update-body': mediaBody },
    'event-form': { 'event-title': eventTitle, 'event-description': eventDescription },
    'executive-form': {},
    'slideshow-form': {},
    'ministry-form': {},
  };

  const field =
    (formId: FormId, fieldId: string, setter: (value: string) => void) =>
    (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const value = event.target.value;
      setter(value);
      if (ready) saveDraft(formId, { ...draftValues[formId], [fieldId]: value });
    };

  /* ---------- Saving ---------- */
  const submitWith = async (formId: FormId, task: () => Promise<void>) => {
    if (ready) clearDraft(formId);
    setLoadingForm(formId);
    try {
      await task();
      refreshMode();
    } catch (error) {
      showToast(errorMessage(error), 'error');
    } finally {
      setLoadingForm(null);
    }
  };

  const handleMessageSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    submitWith('message-form', async () => {
      let mediaUrl: string | undefined;
      let mediaType: string | undefined;
      const file = messageFileRef.current?.files?.[0];
      if (file) {
        const uploaded = await adminUploadMedia(file);
        mediaUrl = uploaded.url;
        mediaType = uploaded.type;
      }
      applyContent(await adminSaveMessage({ title: messageTitle, body: messageBody, mediaUrl, mediaType }));
      showToast('Message saved', 'success');
    });
  };

  const handleMediaSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    submitWith('media-update-form', async () => {
      const file = mediaFileRef.current?.files?.[0];
      if (!file) throw new Error('Choose an image or video first.');
      const uploaded = await adminUploadMedia(file);
      const data = await adminAddMediaUpdate({
        title: mediaTitle,
        body: mediaBody,
        mediaUrl: uploaded.url,
        mediaType: uploaded.type,
      });
      setMediaUpdates(data.mediaUpdates);
      setMediaTitle('');
      setMediaBody('');
      if (mediaFileRef.current) mediaFileRef.current.value = '';
      setMediaReset((count) => count + 1);
      showToast('Media update published', 'success');
    });
  };

  const handleEventSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    submitWith('event-form', async () => {
      const data = await adminAddEvent({
        title: eventTitle,
        description: eventDescription,
        eventDate,
        category: eventCategory,
      });
      setEvents(data.events);
      setEventTitle('');
      setEventDescription('');
      setEventDate('');
      setEventCategory('worship');
      showToast('Event added', 'success');
    });
  };

  const handleLogoUpload = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const file = logoFileRef.current?.files?.[0];
    if (!file) { showToast('Choose a logo image first.', 'error'); return; }
    setSavingLogo(true);
    try {
      const branding = await adminSaveSiteLogo(file);
      if (branding.logoUrl) setLogoPreview(branding.logoUrl);
      if (logoFileRef.current) logoFileRef.current.value = '';
      showToast('Website logo updated successfully.', 'success');
    } catch (error) { showToast(errorMessage(error), 'error'); }
    finally { setSavingLogo(false); }
  };


  const handleExecutiveSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    submitWith('executive-form', async () => {
      const data = await adminSaveExecutive({
        id: editingExecutiveId, name: executiveName, role: executiveRole, bio: executiveBio,
        groupName: executiveGroup, sortOrder: Number(executiveOrder) || 0,
        photo: executiveFileRef.current?.files?.[0] ?? null,
      });
      applyContent(data);
      setEditingExecutiveId(undefined); setExecutiveName(''); setExecutiveRole(''); setExecutiveBio('');
      setExecutiveGroup('Core Executives'); setExecutiveOrder('0');
      if (executiveFileRef.current) executiveFileRef.current.value = '';
      showToast(editingExecutiveId ? 'Executive profile updated' : 'Executive profile added', 'success');
    });
  };

  const startExecutiveEdit = (person: ChapterExecutive) => {
    setEditingExecutiveId(person.id); setExecutiveName(person.name); setExecutiveRole(person.role);
    setExecutiveBio(person.bio ?? ''); setExecutiveGroup(person.groupName || 'Core Executives');
    setExecutiveOrder(String(person.sortOrder ?? 0)); setActiveTab('executives');
  };

  const handleExecutiveDelete = async (person: ChapterExecutive) => {
    if (!window.confirm(`Delete ${person.name} from the executive team?`)) return;
    try { applyContent(await adminDeleteExecutive(person.id)); showToast('Executive removed', 'success'); }
    catch (error) { showToast(errorMessage(error), 'error'); }
  };

  const handleSlideshowSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    submitWith('slideshow-form', async () => {
      const file = slideshowFileRef.current?.files?.[0];
      if (!file) throw new Error('Choose a slideshow image.');
      const data = editingSlideId
        ? await adminUpdateSlideshowImage({ id: editingSlideId, title: slideshowTitle, caption: slideshowCaption, file })
        : await adminAddSlideshowImage({ title: slideshowTitle, caption: slideshowCaption, file, sortOrder: slideshowImages.length });
      applyContent(data);
      setEditingSlideId(undefined); setSlideshowTitle(''); setSlideshowCaption('');
      if (slideshowFileRef.current) slideshowFileRef.current.value = '';
      showToast(editingSlideId ? 'Slideshow slide updated' : 'Slideshow image published', 'success');
    });
  };

  const startSlideEdit = (slide: SlideshowImage) => { setEditingSlideId(slide.id); setSlideshowTitle(slide.title); setSlideshowCaption(slide.caption ?? ''); setActiveTab('slideshow'); };

  const handleSlideshowDelete = async (slide: SlideshowImage) => {
    if (!window.confirm(`Remove "${slide.title}" from the slideshow?`)) return;
    try { applyContent(await adminDeleteSlideshowImage(slide.id)); showToast('Slideshow image removed', 'success'); }
    catch (error) { showToast(errorMessage(error), 'error'); }
  };

  const handleMinistrySubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    submitWith('ministry-form', async () => {
      const selectedFiles = [...Array.from(ministryFileRef.current?.files ?? []), ...Array.from(ministryFolderRef.current?.files ?? [])];
      const files = selectedFiles.filter((file, index, all) => all.findIndex((candidate) => candidate.name === file.name && candidate.webkitRelativePath === file.webkitRelativePath && candidate.size === file.size) === index);
      if (!files.length) throw new Error('Choose files or select a folder first.');
      const tooLarge = files.find((file) => file.size > 25 * 1024 * 1024);
      if (tooLarge) throw new Error(`${tooLarge.name} is larger than 25 MB. Every image, video and document must be 25 MB or smaller.`);
      const folderPath = files.find((file) => file.webkitRelativePath)?.webkitRelativePath;
      const albumTitle = folderPath?.split('/')[0] || ministryTitle.trim() || 'Ministry update';
      let latestData: ChapterContent | undefined;
      for (const file of files) {
        const title = file.name.replace(/\.[^.]+$/, '');
        latestData = await adminAddMinistryMedia({ ministryKey, title, albumTitle, description: ministryDescription, file });
      }
      if (latestData) applyContent(latestData);
      setMinistryTitle(''); setMinistryDescription('');
      if (ministryFileRef.current) ministryFileRef.current.value = '';
      if (ministryFolderRef.current) ministryFolderRef.current.value = '';
      showToast(`${files.length} file${files.length === 1 ? '' : 's'} published in "${albumTitle}" for ${MINISTRY_OPTIONS.find((item) => item.value === ministryKey)?.label}.`, 'success');
    });
  };

  const handleMinistryDelete = async (item: MinistryMedia) => {
    if (!window.confirm(`Delete "${item.title}" from ${item.ministryKey}?`)) return;
    try { applyContent(await adminDeleteMinistryMedia(item.id)); showToast('Ministry update deleted', 'success'); }
    catch (error) { showToast(errorMessage(error), 'error'); }
  };

  const handleDeleteEvent = async (item: ChapterEvent) => {
    if (!window.confirm(`Delete "${item.title}"?`)) return;
    try {
      const data = await adminDeleteEvent(item.id);
      setEvents(data.events);
      refreshMode();
      showToast('Event deleted', 'success');
    } catch (error) {
      showToast(errorMessage(error), 'error');
    }
  };

  const handleDeleteMedia = async (item: MediaUpdate) => {
    if (!window.confirm(`Delete "${item.title}"?`)) return;
    try {
      const data = await adminDeleteMediaUpdate(item.id);
      setMediaUpdates(data.mediaUpdates);
      refreshMode();
      showToast('Media update deleted', 'success');
    } catch (error) {
      showToast(errorMessage(error), 'error');
    }
  };

  const formClass = (formId: FormId) => `admin-form${loadingForm === formId ? ' loading' : ''}`;
  const live = mode === 'api';

  return (
    <>
      {/* admin.css is only active while the admin portal is shown */}
      <style id="admin-style">{adminCss}</style>

      <main className="admin-shell">
        <header className="admin-header">
          <a href="#home" className="back-link">← Public site</a>
          <h1>Chapter admin</h1>
          <div
            className="sync-indicator"
            data-status={live ? 'synced' : 'syncing'}
            title={live ? 'Connected — updates are published for everyone' : 'Saved in this browser'}
          >
            <span className="sync-dot"></span>
            <span>{live ? 'Live' : 'Saved in this browser'}</span>
          </div>
        </header>

        {!ready && <p className="panel-hint" role="status">Loading chapter content…</p>}

        <nav className="admin-tabs" aria-label="Dashboard sections">
          {([
            ['overview', 'Overview', '▦'], ['message', 'Messages', '✎'], ['events', 'Events', '◷'],
            ['media', 'Media updates', '▣'], ['slideshow', 'Slideshow', '▤'], ['executives', 'Executives', '♙'],
            ['ministries', 'Get Involved', '✚'], ['members', 'Membership', '♙'], ['assistant', 'Message assistant', '✉'], ['branding', 'Site branding', '◈'],
          ] as const).map(([id, label, icon]) => (
            <button key={id} type="button" className={activeTab === id ? 'active' : ''} aria-current={activeTab === id ? 'page' : undefined} onClick={() => setActiveTab(id)}>
              <span aria-hidden="true">{icon}</span>{label}
            </button>
          ))}
        </nav>

        <section id="dashboard" className="admin-panel" hidden={!ready}>
          <div className="admin-overview" hidden={activeTab !== 'overview'}>
            <div className="overview-welcome"><div><p className="admin-kicker">CHAPTER CONTENT CONTROL</p><h2>Welcome to your dashboard</h2><p>Manage what members and visitors see on the GNAAS CCTU website.</p></div><span className="overview-mark" aria-hidden="true">G</span></div>
            <div className="overview-stats">
              <article><span>Calendar events</span><strong>{events.length}</strong><small>Published and scheduled</small></article>
              <article><span>Media updates</span><strong>{mediaUpdates.length}</strong><small>Photos and videos</small></article>
              <article><span>Latest message</span><strong>{messageTitle.trim() ? '1' : '0'}</strong><small>{messageTitle.trim() ? 'Content ready' : 'No message saved yet'}</small></article>
              <article><span>Executives</span><strong>{executives.length}</strong><small>Published profiles</small></article>
              <article><span>Slideshow images</span><strong>{slideshowImages.length}</strong><small>Event highlights</small></article>
              <article><span>Ministry updates</span><strong>{ministryMedia.length}</strong><small>Photos and videos</small></article>
            </div>
            <div className="overview-actions"><div><h3>Quick actions</h3><p>Choose an area to make an update.</p></div><button type="button" onClick={() => setActiveTab('message')}>Write a message <span>→</span></button><button type="button" onClick={() => setActiveTab('events')}>Add an event <span>→</span></button><button type="button" onClick={() => setActiveTab('branding')}>Change website logo <span>→</span></button></div>
            <div className="overview-note"><span aria-hidden="true">✓</span><div><strong>Connected to the live website</strong><p>Changes saved here are stored in Supabase and become available on the public site.</p></div></div>
          </div>
          <div hidden={activeTab !== 'message'}>
          {/* ---------- Latest message ---------- */}
          <header className="panel-header">
            <h2>Latest message</h2>
            <span className="panel-hint">Shown in the Latest Message area on the home page</span>
          </header>
          <form id="message-form" className={formClass('message-form')} onSubmit={handleMessageSubmit}>
            <div className="form-group">
              <label htmlFor="message-title">Title <span className="required">*</span></label>
              <input
                id="message-title"
                type="text"
                required
                maxLength={180}
                placeholder="Enter message title…"
                value={messageTitle}
                onChange={field('message-form', 'message-title', setMessageTitle)}
              />
            </div>
            <div className="form-group">
              <label htmlFor="message-body">Body <span className="required">*</span></label>
              <AutoTextarea
                id="message-body"
                required
                maxLength={5000}
                rows={6}
                placeholder="Write your message…"
                autoExpand={ready}
                value={messageBody}
                onChange={field('message-form', 'message-body', setMessageBody)}
              />
              {ready && <CharCounter length={messageBody.length} max={5000} />}
            </div>
            <FileDropZone id="message-file" label="Media (image or video)" inputRef={messageFileRef} onToast={showToast} />
            <SubmitButton loading={loadingForm === 'message-form'}>Save &amp; Publish</SubmitButton>
          </form>

          </div>
          <div hidden={activeTab !== 'media'}>
          {/* ---------- Media update ---------- */}
          <header className="panel-header">
            <h2>Media update</h2>
            <span className="panel-hint">Shown in the Media/Reels row on the home page</span>
          </header>
          <form id="media-update-form" className={formClass('media-update-form')} onSubmit={handleMediaSubmit}>
            <div className="form-group">
              <label htmlFor="media-update-title">Title <span className="required">*</span></label>
              <input
                id="media-update-title"
                type="text"
                required
                maxLength={180}
                placeholder="Media update title…"
                value={mediaTitle}
                onChange={field('media-update-form', 'media-update-title', setMediaTitle)}
              />
            </div>
            <div className="form-group">
              <label htmlFor="media-update-body">Description</label>
              <AutoTextarea
                id="media-update-body"
                maxLength={2000}
                rows={4}
                placeholder="Optional description…"
                autoExpand={ready}
                value={mediaBody}
                onChange={field('media-update-form', 'media-update-body', setMediaBody)}
              />
              {ready && <CharCounter length={mediaBody.length} max={2000} />}
            </div>
            <FileDropZone
              id="media-update-file"
              label={<>Image or video <span className="required">*</span></>}
              required
              inputRef={mediaFileRef}
              onToast={showToast}
              resetSignal={mediaReset}
            />
            <SubmitButton loading={loadingForm === 'media-update-form'}>Publish media update</SubmitButton>
          </form>
          <div id="admin-media-updates" className="admin-list">
            {mediaUpdates.map((update) => (
              <article className="admin-event" key={update.id}>
                <div className="event-info">
                  <strong>{update.title}</strong>
                  <span className="event-category">{update.mediaType}</span>
                </div>
                <button type="button" className="delete-btn" title="Delete media update" onClick={() => handleDeleteMedia(update)}>
                  🗑
                </button>
              </article>
            ))}
          </div>

          </div>
          <div hidden={activeTab !== 'events'}>
          {/* ---------- Calendar event ---------- */}
          <header className="panel-header">
            <h2>Calendar event</h2>
            <span className="panel-hint">Shown in the Events calendar on the home page</span>
          </header>
          <form id="event-form" className={formClass('event-form')} onSubmit={handleEventSubmit}>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="event-title">Title <span className="required">*</span></label>
                <input
                  id="event-title"
                  type="text"
                  required
                  maxLength={180}
                  placeholder="Event title…"
                  value={eventTitle}
                  onChange={field('event-form', 'event-title', setEventTitle)}
                />
              </div>
              <div className="form-group">
                <label htmlFor="event-category">Category <span className="required">*</span></label>
                <select id="event-category" required value={eventCategory} onChange={(e) => setEventCategory(e.target.value)}>
                  <option value="worship">Worship</option>
                  <option value="social">Social</option>
                  <option value="outreach">Outreach</option>
                  <option value="sports">Sports</option>
                </select>
              </div>
            </div>
            <div className="form-group">
              <label htmlFor="event-description">Description</label>
              <AutoTextarea
                id="event-description"
                maxLength={1000}
                rows={3}
                placeholder="Event details…"
                autoExpand={ready}
                value={eventDescription}
                onChange={field('event-form', 'event-description', setEventDescription)}
              />
              {ready && <CharCounter length={eventDescription.length} max={1000} />}
            </div>
            <div className="form-group">
              <label htmlFor="event-date">Date &amp; time <span className="required">*</span></label>
              <input id="event-date" type="datetime-local" required value={eventDate} onChange={(e) => setEventDate(e.target.value)} />
            </div>
            <SubmitButton loading={loadingForm === 'event-form'}>Add event</SubmitButton>
          </form>
          <div id="admin-events" className="admin-list">
            {events.map((item) => (
              <article className="admin-event" key={item.id}>
                <div className="event-info">
                  <time>{eventDateLabel(item.eventDate)}</time>
                  <strong>{item.title}</strong>
                  <span className="event-category">{item.category}</span>
                </div>
                <button type="button" className="delete-btn" title="Delete event" onClick={() => handleDeleteEvent(item)}>
                  🗑
                </button>
              </article>
            ))}
          </div>
          </div>

          <div hidden={activeTab !== 'executives'}>
            <header className="panel-header"><div><h2>Executive team</h2><span className="panel-hint">Add, edit, replace photos or remove executive profiles.</span></div></header>
            <form className={formClass('executive-form')} onSubmit={handleExecutiveSubmit}>
              <div className="form-row">
                <div className="form-group"><label htmlFor="executive-name">Full name *</label><input id="executive-name" required maxLength={120} value={executiveName} onChange={e => setExecutiveName(e.target.value)} placeholder="Executive's full name" /></div>
                <div className="form-group"><label htmlFor="executive-role">Position / role *</label><input id="executive-role" required maxLength={120} value={executiveRole} onChange={e => setExecutiveRole(e.target.value)} placeholder="e.g. President, Secretary" /></div>
              </div>
              <div className="form-row">
                <div className="form-group"><label htmlFor="executive-group">Display group</label><select id="executive-group" value={executiveGroup} onChange={e => setExecutiveGroup(e.target.value)}><option>Core Executives</option><option>Department Leaders</option><option>Patrons &amp; Advisors</option></select></div>
                <div className="form-group"><label htmlFor="executive-order">Display order</label><input id="executive-order" type="number" value={executiveOrder} onChange={e => setExecutiveOrder(e.target.value)} /></div>
              </div>
              <div className="form-group"><label htmlFor="executive-bio">Short description (optional)</label><textarea id="executive-bio" rows={2} maxLength={500} value={executiveBio} onChange={e => setExecutiveBio(e.target.value)} placeholder="A short introduction…" /></div>
              <div className="form-group"><label htmlFor="executive-photo">Profile photo {editingExecutiveId ? '(choose a new photo to replace)' : '*'}</label><input ref={executiveFileRef} id="executive-photo" type="file" accept="image/png,image/jpeg,image/webp" required={!editingExecutiveId} /><p className="field-hint">Use a clear portrait photo. JPG, PNG or WEBP. Maximum 25 MB.</p></div>
              <div className="form-actions"><button className="admin-primary" type="submit" disabled={loadingForm === 'executive-form'}>{loadingForm === 'executive-form' ? 'Saving…' : editingExecutiveId ? 'Save executive changes' : 'Add executive'}</button>{editingExecutiveId && <button type="button" className="admin-secondary" onClick={() => { setEditingExecutiveId(undefined); setExecutiveName(''); setExecutiveRole(''); setExecutiveBio(''); setExecutiveGroup('Core Executives'); if (executiveFileRef.current) executiveFileRef.current.value=''; }}>Cancel editing</button>}</div>
            </form>
            <div className="admin-list">{executives.map(person => <article className="admin-event executive-admin-card" key={person.id}><div className="executive-admin-photo">{person.photoUrl && <img src={person.photoUrl} alt="" />}</div><div className="executive-admin-info"><strong>{person.name}</strong><span>{person.role} · {person.groupName}</span></div><button type="button" className="admin-secondary" onClick={() => startExecutiveEdit(person)}>Edit / replace photo</button><button type="button" className="delete-btn" title="Delete executive" onClick={() => handleExecutiveDelete(person)}>🗑</button></article>)}</div>
          </div>

          <div hidden={activeTab !== 'slideshow'}>
            <header className="panel-header"><div><h2>Event slideshow</h2><span className="panel-hint">Manage the photos shown in the public Event Highlights slideshow.</span></div></header>
            <form className={formClass('slideshow-form')} onSubmit={handleSlideshowSubmit}>
              <div className="form-group"><label htmlFor="slideshow-title">Slide title</label><input id="slideshow-title" value={slideshowTitle} onChange={e => setSlideshowTitle(e.target.value)} placeholder="e.g. Campus outreach" /></div>
              <div className="form-group"><label htmlFor="slideshow-caption">Short description</label><textarea id="slideshow-caption" rows={2} value={slideshowCaption} onChange={e => setSlideshowCaption(e.target.value)} placeholder="What is happening in this photo?" /></div>
              <div className="form-group"><label htmlFor="slideshow-file">Slide image *</label><input ref={slideshowFileRef} id="slideshow-file" type="file" accept="image/png,image/jpeg,image/webp" required /><p className="field-hint">Upload JPG, PNG or WEBP images. Images are added to the end of the slideshow.</p></div>
              <div className="form-actions"><button className="admin-primary" type="submit" disabled={loadingForm === 'slideshow-form'}>{loadingForm === 'slideshow-form' ? 'Saving…' : editingSlideId ? 'Save slide changes' : 'Add to slideshow'}</button>{editingSlideId && <button type="button" className="admin-secondary" onClick={() => { setEditingSlideId(undefined); setSlideshowTitle(''); setSlideshowCaption(''); if (slideshowFileRef.current) slideshowFileRef.current.value=''; }}>Cancel editing</button>}</div>
            </form>
            <div className="admin-gallery-grid">{slideshowImages.map((slide,index) => <article className="admin-gallery-card" key={slide.id}><img src={slide.imageUrl} alt={slide.title} /><div><strong>{index+1}. {slide.title}</strong><p>{slide.caption}</p><div className="form-actions"><button type="button" className="admin-secondary" onClick={() => startSlideEdit(slide)}>Edit / replace image</button><button type="button" className="delete-btn" onClick={() => handleSlideshowDelete(slide)}>Remove slide</button></div></div></article>)}</div>
            {!slideshowImages.length && <p className="panel-hint">No custom slides uploaded yet. The website will continue showing its existing slideshow until you add images.</p>}
          </div>

          <div hidden={activeTab !== 'ministries'}>
            <header className="panel-header"><div><h2>Get Involved content</h2><span className="panel-hint">Publish photos and videos to each ministry's own public detail page.</span></div></header>
            <form className={formClass('ministry-form')} onSubmit={handleMinistrySubmit}>
              <div className="form-row">
                <div className="form-group"><label htmlFor="ministry-select">Ministry *</label><select id="ministry-select" value={ministryKey} onChange={e => setMinistryKey(e.target.value as MinistryKey)}>{MINISTRY_OPTIONS.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}</select></div>
                <div className="form-group"><label htmlFor="ministry-title">Album / update title (optional)</label><input id="ministry-title" maxLength={160} value={ministryTitle} onChange={e => setMinistryTitle(e.target.value)} placeholder="Used when selecting individual files" /></div>
              </div>
              <div className="form-group"><label htmlFor="ministry-description">Short description</label><textarea id="ministry-description" rows={3} maxLength={1000} value={ministryDescription} onChange={e => setMinistryDescription(e.target.value)} placeholder="Describe what is happening…" /></div>
              <div className="form-group"><label htmlFor="ministry-folder">Upload an entire folder (recommended for photo albums)</label><input ref={ministryFolderRef} id="ministry-folder" type="file" multiple accept="image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm,.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt" /><p className="field-hint">Choose a folder from your computer. All supported files inside it will be uploaded together. The folder name becomes the album name.</p></div>
              <div className="form-group"><label htmlFor="ministry-file">Or select multiple individual files</label><input ref={ministryFileRef} id="ministry-file" type="file" accept="image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm,.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt" multiple /><p className="field-hint">Supports JPG, PNG, WEBP, GIF, MP4, WEBM, PDF, Word, PowerPoint, Excel and TXT. Maximum 25 MB for every single file, including photos, videos and documents.</p></div>
              <button className="admin-primary" type="submit" disabled={loadingForm === 'ministry-form'}>{loadingForm === 'ministry-form' ? 'Uploading files…' : 'Publish folder / selected files'}</button>
            </form>
            <div className="admin-list">{ministryMedia.map(item => <article className="admin-event" key={item.id}><div className="event-info"><strong>{item.title}</strong><span className="event-category">{MINISTRY_OPTIONS.find(option => option.value === item.ministryKey)?.label || item.ministryKey}</span><span className="event-category">{item.mediaType}</span></div><button type="button" className="delete-btn" title="Delete ministry media" onClick={() => handleMinistryDelete(item)}>🗑</button></article>)}</div>
          </div>

          <div hidden={activeTab !== 'members'}><MembershipManager /></div>
          <div hidden={activeTab !== 'assistant'}><MessageAssistant /></div>

          <div className="branding-panel" hidden={activeTab !== 'branding'}>
            <header className="panel-header"><div><h2>Website identity</h2><span className="panel-hint">Upload the official logo used across the public website.</span></div></header>
            <div className="branding-preview"><div className="branding-preview-frame">{logoPreview ? <img src={logoPreview} alt="Current website logo" /> : <img src="https://gnass-cctu.vercel.app/gnasscctulogo.png" alt="Current website logo" />}</div><div><strong>Current chapter logo</strong><p className="panel-hint">The logo will update in the website header and footer after saving.</p></div></div>
            <form className="admin-form branding-form" onSubmit={handleLogoUpload}>
              <div className="form-group"><label htmlFor="site-logo-file">New logo file</label><input ref={logoFileRef} id="site-logo-file" type="file" accept="image/png,image/jpeg,image/webp,image/gif" required /><p className="field-hint">PNG is recommended for transparent backgrounds. JPG, WEBP and GIF are also supported. Maximum 5 MB.</p></div>
              <button className="admin-primary" type="submit" disabled={savingLogo}>{savingLogo ? 'Uploading logo…' : 'Upload and publish logo'}</button>
            </form>
            <div className="branding-guidance"><strong>Branding tip</strong><p>Use a clean, high-resolution logo with enough clear space around the emblem. A transparent PNG usually works best.</p></div>
          </div>
        </section>
      </main>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} onRemove={removeToast} />
    </>
  );
}
