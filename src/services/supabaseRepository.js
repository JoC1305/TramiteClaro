import { requireSupabase } from '../lib/supabaseClient';

const DOCUMENT_BUCKET = 'tramite-documentos';

export function getDocumentMimeType(file) {
  if (file.type) return file.type;
  const extension = file.name?.split('.').pop()?.toLowerCase();
  return ({ pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', txt: 'text/plain' })[extension] || '';
}

export async function getRemoteProfile(userId) {
  const client = requireSupabase();
  const [{ data: profile, error: profileError }, { data: inclusion, error: inclusionError }] = await Promise.all([
    client.from('profiles').select('*').eq('id', userId).single(),
    client.from('inclusion_profiles').select('*').eq('user_id', userId).maybeSingle()
  ]);
  if (profileError) throw profileError;
  if (inclusionError) throw inclusionError;
  return {
    id: userId,
    correo: profile.email || '',
    nombres: profile.nombres || '',
    cedula: profile.cedula || '',
    telefono: profile.telefono || '',
    avatar: '👤',
    perfilTitulo: 'Cuenta personal',
    perfilDescripcion: 'Perfil asociado a tu cuenta.',
    tramitesHistorial: [],
    ...(inclusion?.profile_data || {}),
    a11yPreferences: inclusion?.a11y_preferences || {}
  };
}

export async function saveRemoteProfileData(userId, patch) {
  const client = requireSupabase();
  const profileFields = {};
  if ('nombres' in patch) profileFields.nombres = patch.nombres;
  if ('cedula' in patch) profileFields.cedula = patch.cedula || null;
  if ('telefono' in patch) profileFields.telefono = patch.telefono || null;
  if (Object.keys(profileFields).length) {
    const { error } = await client.from('profiles').update(profileFields).eq('id', userId);
    if (error) throw error;
  }
  const inclusionFields = { ...patch };
  ['nombres', 'cedula', 'telefono', 'correo', 'contrasena', 'a11yPreferences', 'tramitesHistorial', 'id'].forEach((key) => delete inclusionFields[key]);
  if (Object.keys(inclusionFields).length || patch.a11yPreferences) {
    const { error } = await client.rpc('save_inclusion_profile', {
      p_profile_data: inclusionFields,
      p_a11y_preferences: patch.a11yPreferences || {}
    });
    if (error) throw error;
  }
}

export async function getRemoteHistory(userId) {
  const client = requireSupabase();
  const { data, error } = await client.from('tramite_history').select('*').eq('user_id', userId).order('completed_at', { ascending: false });
  if (error) throw error;
  return (data || []).map((item) => ({
    id: item.id,
    tramiteCodigo: item.tramite_code,
    tramiteTitulo: item.title,
    comprobanteCodigo: item.receipt_code,
    formData: item.submitted_data,
    fechaCompletado: item.completed_at,
    estado: item.status === 'submitted' ? 'enviado' : 'completado'
  }));
}

export async function saveRemoteHistory(userId, tramiteData) {
  const client = requireSupabase();
  const { error } = await client.rpc('complete_tramite_demo', {
    p_draft_id: tramiteData.draftId,
    p_tramite_code: tramiteData.tramiteCodigo,
    p_title: tramiteData.tramiteTitulo,
    p_receipt_code: tramiteData.comprobanteCodigo,
    p_submitted_data: tramiteData.formData || {}
  });
  if (error) throw error;
}

export async function findOrCreateDraft(userId, tramiteCode) {
  const client = requireSupabase();
  const { data: draft, error } = await client.from('tramite_drafts').select('*')
    .eq('user_id', userId).eq('tramite_code', tramiteCode).eq('status', 'draft').maybeSingle();
  if (error) throw error;
  if (draft) return draft;
  const { data, error: insertError } = await client.from('tramite_drafts').insert({ user_id: userId, tramite_code: tramiteCode }).select().single();
  if (insertError?.code === '23505') {
    // React StrictMode or two tabs can race between the select and insert.
    // Reuse the open draft created by the request that won the unique-index race.
    const { data: existingDraft, error: readError } = await client.from('tramite_drafts').select('*')
      .eq('user_id', userId).eq('tramite_code', tramiteCode).eq('status', 'draft').maybeSingle();
    if (readError) throw readError;
    if (existingDraft) return existingDraft;
  }
  if (insertError) throw insertError;
  return data;
}

export async function saveRemoteDraft(draftId, changes) {
  const client = requireSupabase();
  const { error } = await client.from('tramite_drafts').update({ ...changes, updated_at: new Date().toISOString() }).eq('id', draftId);
  if (error) throw error;
}

export async function listRemoteDocuments(draftId) {
  const client = requireSupabase();
  const { data, error } = await client.from('documents').select('*').eq('draft_id', draftId).order('created_at');
  if (error) throw error;
  return data || [];
}

export async function uploadRemoteDocument(userId, draftId, file) {
  const client = requireSupabase();
  const mimeType = getDocumentMimeType(file);
  const id = crypto.randomUUID();
  const safeName = file.name.replace(/[^\p{L}\p{N}._-]/gu, '_').slice(-100) || 'documento';
  const storagePath = `${userId}/${draftId}/${id}-${safeName}`;
  const { error: uploadError } = await client.storage.from(DOCUMENT_BUCKET).upload(storagePath, file, {
    contentType: mimeType, upsert: false
  });
  if (uploadError) throw uploadError;
  const { data, error } = await client.from('documents').insert({
    id, user_id: userId, draft_id: draftId, storage_path: storagePath,
    original_name: file.name, mime_type: mimeType, size_bytes: file.size,
    processing_status: 'uploaded'
  }).select().single();
  if (error) {
    await client.storage.from(DOCUMENT_BUCKET).remove([storagePath]);
    throw error;
  }
  return data;
}

export async function processRemoteDocument(documentId) {
  const client = requireSupabase();
  const { data, error } = await client.functions.invoke('process-document', { body: { documentId } });
  if (error) {
    const response = error.context;
    if (response instanceof Response) {
      const body = await response.clone().json().catch(() => null);
      if (body?.error) {
        const upstream = body.upstreamStatus
          ? ` (respuesta de Google: HTTP ${body.upstreamStatus}${body.upstreamCode ? `, ${body.upstreamCode}` : ''})`
          : '';
        throw new Error(`${body.error}${upstream}`);
      }
    }
    throw error;
  }
  return data;
}

export async function confirmRemoteDocument(documentId, extractedData) {
  const client = requireSupabase();
  const { error } = await client.rpc('confirm_reviewed_document', {
    p_document_id: documentId,
    p_extracted_data: extractedData
  });
  if (error) throw error;
}

export async function deleteRemoteDocument(document) {
  const client = requireSupabase();
  const { error: storageError } = await client.storage.from(DOCUMENT_BUCKET).remove([document.storage_path]);
  if (storageError) throw storageError;
  const { error } = await client.from('documents').delete().eq('id', document.id);
  if (error) throw error;
}
