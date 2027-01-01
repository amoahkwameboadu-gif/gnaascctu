import {
  adminAddEvent as localAdminAddEvent,
  adminAddMediaUpdate as localAdminAddMediaUpdate,
  adminDeleteEvent as localAdminDeleteEvent,
  adminDeleteMediaUpdate as localAdminDeleteMediaUpdate,
  adminLoadContent as localAdminLoadContent,
  adminSaveMessage as localAdminSaveMessage,
  adminUploadMedia as localAdminUploadMedia,
  fetchPublicContent as localFetchPublicContent,
  getModeInfo as localGetModeInfo,
  subscribeToContentChanges as localSubscribeToContentChanges,
  type ChapterContent,
  type ChapterEvent,
  type MediaUpdate,
  type ChapterExecutive,
  type SlideshowImage,
  type MinistryMedia,
} from './content';
import { supabase } from './supabase';

export type { ChapterContent, ChapterEvent, MediaUpdate, ChapterExecutive, SlideshowImage, MinistryMedia, ContentMode } from './content';

type ModeInfo = ReturnType<typeof localGetModeInfo>;
const BUCKET = 'chapter-media';

const publicMediaUrl = (path?: string | null) => path && supabase ? supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl : undefined;

const mapContent = (latest: any, events: any[] = [], media: any[] = []): ChapterContent => ({
  latestMessage: latest ? {
    title: latest.title,
    body: latest.body,
    mediaUrl: publicMediaUrl(latest.media_path),
    mediaType: latest.media_type ?? undefined,
    updatedAt: latest.updated_at,
  } : null,
  events: events.map((row): ChapterEvent => ({
    id: row.id,
    title: row.title,
    description: row.description ?? '',
    eventDate: row.event_date,
    category: row.category,
  })),
  mediaUpdates: media.map((row): MediaUpdate => ({
    id: row.id,
    title: row.title,
    body: row.body ?? '',
    mediaUrl: publicMediaUrl(row.media_path) ?? '',
    mediaType: row.media_type,
    createdAt: row.created_at,
  })),
  executives: [],
  slideshowImages: [],
  ministryMedia: [],
});

async function readContent(): Promise<ChapterContent> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const [latest, events, media, executives, slides, ministry] = await Promise.all([
    supabase.from('latest_messages').select('*').eq('id', 'current').maybeSingle(),
    supabase.from('chapter_events').select('*').order('event_date', { ascending: true }),
    supabase.from('media_updates').select('*').order('created_at', { ascending: false }),
    supabase.from('chapter_executives').select('*').eq('is_published', true).order('sort_order').order('created_at'),
    supabase.from('chapter_slideshow').select('*').eq('is_published', true).order('sort_order').order('created_at'),
    supabase.from('ministry_media').select('*').eq('is_published', true).order('sort_order').order('created_at', { ascending: false }),
  ]);
  const error = latest.error ?? events.error ?? media.error ?? executives.error ?? slides.error ?? ministry.error;
  if (error) throw error;
  const data = mapContent(latest.data, events.data ?? [], media.data ?? []);
  data.executives = (executives.data ?? []).map((row): ChapterExecutive => ({
    id: row.id, name: row.name, role: row.role, bio: row.bio ?? '',
    photoUrl: row.photo_url || publicMediaUrl(row.photo_path), groupName: row.group_name, sortOrder: row.sort_order,
  }));
  data.slideshowImages = (slides.data ?? []).map((row): SlideshowImage => ({
    id: row.id, title: row.title, caption: row.caption ?? '',
    imageUrl: publicMediaUrl(row.image_path) ?? '', sortOrder: row.sort_order,
  }));
  data.ministryMedia = (ministry.data ?? []).map((row): MinistryMedia => ({
    id: row.id, ministryKey: row.ministry_key, title: row.title, albumTitle: row.album_title ?? undefined,
    description: row.description ?? '', mediaUrl: publicMediaUrl(row.media_path) ?? '', mediaType: row.media_type, sortOrder: row.sort_order,
  }));
  return data;
}

async function requireStaff() {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) throw new Error('Please sign in to continue.');
  const { data: role, error } = await supabase.from('staff_roles').select('role').eq('user_id', user.id).maybeSingle();
  if (error) throw error;
  if (!role) throw new Error('Your account has not been granted GNAAS CCTU staff access.');
  return user;
}

export async function fetchPublicContent(): Promise<ChapterContent | null> {
  if (!supabase) return localFetchPublicContent();
  try {
    return await readContent();
  } catch (error) {
    console.error('Supabase public content load failed:', error);
    return localFetchPublicContent();
  }
}

export const subscribeToContentChanges = (callback: () => void) => localSubscribeToContentChanges(callback);

export function getModeInfo(): ModeInfo {
  if (!supabase) return localGetModeInfo();
  return { ...localGetModeInfo(), mode: 'api', backend: 'Supabase' as ModeInfo['backend'], volatile: false };
}

export async function adminLoadContent(): Promise<{ data: ChapterContent; info: ModeInfo }> {
  if (!supabase) return localAdminLoadContent();
  await requireStaff();
  return { data: await readContent(), info: getModeInfo() };
}

export async function adminUploadMedia(file: File): Promise<{ url: string; type: string; path?: string }> {
  if (file.size > 25 * 1024 * 1024) throw new Error('Every media file must be 25 MB or smaller.');
  const extension = file.name.split('.').pop()?.toLowerCase() || 'bin';
  const mimeByExtension: Record<string, string> = {
    jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif',
    mp4: 'video/mp4', webm: 'video/webm', pdf: 'application/pdf', doc: 'application/msword',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ppt: 'application/vnd.ms-powerpoint', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    xls: 'application/vnd.ms-excel', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', txt: 'text/plain',
  };
  const mimeType = file.type || mimeByExtension[extension] || '';
  const allowed = ['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm','application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.ms-powerpoint','application/vnd.openxmlformats-officedocument.presentationml.presentation','application/vnd.ms-excel','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','text/plain'];
  if (!allowed.includes(mimeType)) throw new Error(`${file.name}: unsupported file type. Use JPG, PNG, WEBP, GIF, MP4, WEBM, PDF, DOC, DOCX, PPT, PPTX, XLS, XLSX or TXT.`);
  if (!supabase) return localAdminUploadMedia(new File([file], file.name, { type: mimeType }));
  await requireStaff();
  const path = `${crypto.randomUUID()}.${extension}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: mimeType, upsert: false });
  if (error) throw error;
  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
  const type = mimeType.startsWith('image/') ? 'image' : mimeType.startsWith('video/') ? 'video' : 'document';
  return { url: data.publicUrl, type, path };
}

export async function adminSaveMessage(payload: { title: string; body: string; mediaUrl?: string; mediaType?: string }): Promise<ChapterContent> {
  if (!supabase) return localAdminSaveMessage(payload);
  const user = await requireStaff();
  const mediaPath = payload.mediaUrl?.split('/').pop() ?? null;
  const { data: existing } = await supabase.from('latest_messages').select('media_path, media_type').eq('id', 'current').maybeSingle();
  const { error } = await supabase.from('latest_messages').upsert({
    id: 'current', title: payload.title, body: payload.body,
    media_path: mediaPath ?? existing?.media_path ?? null, media_type: payload.mediaType ?? existing?.media_type ?? null,
    is_published: true, updated_by: user.id, updated_at: new Date().toISOString(),
  });
  if (error) throw error;
  return readContent();
}

export async function adminAddEvent(payload: { title: string; description: string; eventDate: string; category: string }): Promise<ChapterContent> {
  if (!supabase) return localAdminAddEvent(payload);
  const user = await requireStaff();
  const { error } = await supabase.from('chapter_events').insert({
    title: payload.title, description: payload.description, event_date: new Date(payload.eventDate).toISOString(),
    category: payload.category, is_published: true, created_by: user.id,
  });
  if (error) throw error;
  return readContent();
}

export async function adminDeleteEvent(id: string): Promise<ChapterContent> {
  if (!supabase) return localAdminDeleteEvent(id);
  await requireStaff();
  const { error } = await supabase.from('chapter_events').delete().eq('id', id);
  if (error) throw error;
  return readContent();
}

export async function adminAddMediaUpdate(payload: { title: string; body: string; mediaUrl: string; mediaType: string }): Promise<ChapterContent> {
  if (!supabase) return localAdminAddMediaUpdate(payload);
  const user = await requireStaff();
  const mediaPath = payload.mediaUrl.split('/').pop();
  if (!mediaPath) throw new Error('The uploaded media path is invalid.');
  const { error } = await supabase.from('media_updates').insert({
    title: payload.title, body: payload.body, media_path: mediaPath,
    media_type: payload.mediaType, is_published: true, created_by: user.id,
  });
  if (error) throw error;
  return readContent();
}

export async function adminDeleteMediaUpdate(id: string): Promise<ChapterContent> {
  if (!supabase) return localAdminDeleteMediaUpdate(id);
  await requireStaff();
  const { error } = await supabase.from('media_updates').delete().eq('id', id);
  if (error) throw error;
  return readContent();
}


export type SiteBranding = { logoUrl?: string };

export async function fetchSiteBranding(): Promise<SiteBranding> {
  if (!supabase) return {};
  const { data, error } = await supabase.from('site_branding').select('logo_path').eq('id', 1).maybeSingle();
  if (error) throw error;
  return { logoUrl: publicMediaUrl(data?.logo_path) };
}

export async function adminSaveSiteLogo(file: File): Promise<SiteBranding> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const user = await requireStaff();
  const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  if (!allowed.includes(file.type)) throw new Error('Choose a JPG, PNG, WEBP or GIF logo.');
  if (file.size > 5 * 1024 * 1024) throw new Error('Logo must be 5 MB or smaller.');

  const extension = file.name.split('.').pop()?.toLowerCase() || 'png';
  const path = `branding/${crypto.randomUUID()}.${extension}`;
  const { error: uploadError } = await supabase.storage.from(BUCKET).upload(path, file, {
    contentType: file.type,
    cacheControl: '3600',
    upsert: false,
  });
  if (uploadError) throw uploadError;

  const { data: existing, error: readError } = await supabase
    .from('site_branding').select('logo_path').eq('id', 1).maybeSingle();
  if (readError) throw readError;

  const { error: saveError } = await supabase.from('site_branding').upsert({
    id: 1,
    logo_path: path,
    updated_by: user.id,
    updated_at: new Date().toISOString(),
  });
  if (saveError) {
    await supabase.storage.from(BUCKET).remove([path]).catch(() => undefined);
    throw saveError;
  }

  if (existing?.logo_path && existing.logo_path !== path) {
    await supabase.storage.from(BUCKET).remove([existing.logo_path]).catch(() => undefined);
  }
  return { logoUrl: publicMediaUrl(path) };
}


export async function adminSaveExecutive(payload: { id?: string; name: string; role: string; bio?: string; groupName?: string; sortOrder?: number; photo?: File | null }) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const user = await requireStaff();
  let photoPath: string | undefined;
  if (payload.photo) {
    const uploaded = await adminUploadMedia(payload.photo);
    photoPath = uploaded.path;
  }
  const record: Record<string, unknown> = {
    name: payload.name.trim(), role: payload.role.trim(), bio: payload.bio ?? '',
    group_name: payload.groupName || 'Executive Team', sort_order: payload.sortOrder ?? 0,
    is_published: true, updated_at: new Date().toISOString(), created_by: user.id,
  };
  if (photoPath) { record.photo_path = photoPath; record.photo_url = null; }
  let oldPhotoPath: string | null = null;
  if (payload.id && photoPath) {
    const { data: existing, error: readError } = await supabase.from('chapter_executives').select('photo_path').eq('id', payload.id).maybeSingle();
    if (readError) throw readError;
    oldPhotoPath = existing?.photo_path ?? null;
  }
  const query = payload.id
    ? supabase.from('chapter_executives').update(record).eq('id', payload.id)
    : supabase.from('chapter_executives').insert(record);
  const { error } = await query;
  if (error) throw error;
  if (oldPhotoPath && oldPhotoPath !== photoPath) await supabase.storage.from(BUCKET).remove([oldPhotoPath]);
  return readContent();
}

export async function adminDeleteExecutive(id: string) {
  if (!supabase) throw new Error('Supabase is not configured.');
  await requireStaff();
  const { data: existing, error: readError } = await supabase.from('chapter_executives').select('photo_path').eq('id', id).maybeSingle();
  if (readError) throw readError;
  const { error } = await supabase.from('chapter_executives').delete().eq('id', id);
  if (error) throw error;
  if (existing?.photo_path) await supabase.storage.from(BUCKET).remove([existing.photo_path]);
  return readContent();
}

export async function adminAddSlideshowImage(payload: { title: string; caption?: string; file: File; sortOrder?: number }) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const user = await requireStaff();
  if (!payload.file.type.startsWith('image/')) throw new Error('Choose an image for the slideshow.');
  const uploaded = await adminUploadMedia(payload.file);
  const { error } = await supabase.from('chapter_slideshow').insert({
    title: payload.title.trim() || 'Event highlight', caption: payload.caption ?? '',
    image_path: uploaded.path, sort_order: payload.sortOrder ?? 0, is_published: true, created_by: user.id,
  });
  if (error) throw error;
  return readContent();
}

export async function adminUpdateSlideshowImage(payload: { id: string; title: string; caption?: string; file?: File | null }) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const user = await requireStaff();
  const { data: existing, error: readError } = await supabase.from('chapter_slideshow').select('image_path').eq('id', payload.id).maybeSingle();
  if (readError) throw readError;
  let imagePath = existing?.image_path;
  if (payload.file) {
    if (!payload.file.type.startsWith('image/')) throw new Error('Choose an image for the slideshow.');
    const uploaded = await adminUploadMedia(payload.file);
    imagePath = uploaded.path;
  }
  const { error } = await supabase.from('chapter_slideshow').update({
    title: payload.title.trim() || 'Event highlight', caption: payload.caption ?? '',
    image_path: imagePath, updated_at: new Date().toISOString(), created_by: user.id,
  }).eq('id', payload.id);
  if (error) throw error;
  if (payload.file && existing?.image_path && existing.image_path !== imagePath) {
    await supabase.storage.from(BUCKET).remove([existing.image_path]);
  }
  return readContent();
}

export async function adminDeleteSlideshowImage(id: string) {
  if (!supabase) throw new Error('Supabase is not configured.');
  await requireStaff();
  const { data: existing, error: readError } = await supabase.from('chapter_slideshow').select('image_path').eq('id', id).maybeSingle();
  if (readError) throw readError;
  const { error } = await supabase.from('chapter_slideshow').delete().eq('id', id);
  if (error) throw error;
  if (existing?.image_path) await supabase.storage.from(BUCKET).remove([existing.image_path]);
  return readContent();
}

export async function adminAddMinistryMedia(payload: { ministryKey: string; title: string; albumTitle?: string; description?: string; file: File; sortOrder?: number }) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const user = await requireStaff();
  const uploaded = await adminUploadMedia(payload.file);
  const { error } = await supabase.from('ministry_media').insert({
    ministry_key: payload.ministryKey, title: payload.title.trim(), album_title: payload.albumTitle?.trim() || null,
    description: payload.description ?? '', media_path: uploaded.path, media_type: uploaded.type,
    sort_order: payload.sortOrder ?? 0, is_published: true, created_by: user.id,
  });
  if (error) throw error;
  return readContent();
}

export async function adminDeleteMinistryMedia(id: string) {
  if (!supabase) throw new Error('Supabase is not configured.');
  await requireStaff();
  const { data: existing, error: readError } = await supabase.from('ministry_media').select('media_path').eq('id', id).maybeSingle();
  if (readError) throw readError;
  const { error } = await supabase.from('ministry_media').delete().eq('id', id);
  if (error) throw error;
  if (existing?.media_path) await supabase.storage.from(BUCKET).remove([existing.media_path]);
  return readContent();
}
