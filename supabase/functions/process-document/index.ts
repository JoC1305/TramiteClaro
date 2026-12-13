import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function base64Url(bytes: Uint8Array) {
  let binary = '';
  bytes.forEach((byte) => binary += String.fromCharCode(byte));
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function encodeJson(value: unknown) {
  return base64Url(new TextEncoder().encode(JSON.stringify(value)));
}

function encodeBase64(bytes: Uint8Array) {
  let binary = '';
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  return btoa(binary);
}

class DocumentAiUpstreamError extends Error {
  constructor(message: string, readonly upstreamStatus: number, readonly upstreamCode: string) {
    super(message);
    this.name = 'DocumentAiUpstreamError';
  }
}

function pemToBytes(pem: string) {
  const base64 = pem.replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\s/g, '');
  return Uint8Array.from(atob(base64), (character) => character.charCodeAt(0));
}

function getRequiredEnv(name: string) {
  const value = Deno.env.get(name)?.trim();
  if (!value) throw new Error(`Falta configurar ${name} en la Edge Function.`);
  return value;
}

async function getGoogleAccessToken() {
  const email = getRequiredEnv('GOOGLE_CLIENT_EMAIL');
  const privateKey = getRequiredEnv('GOOGLE_PRIVATE_KEY').replace(/\\n/g, '\n');
  const now = Math.floor(Date.now() / 1000);
  const unsigned = `${encodeJson({ alg: 'RS256', typ: 'JWT' })}.${encodeJson({
    iss: email,
    scope: 'https://www.googleapis.com/auth/cloud-platform',
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600,
  })}`;
  const key = await crypto.subtle.importKey('pkcs8', pemToBytes(privateKey), {
    name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256',
  }, false, ['sign']);
  const signature = new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(unsigned)));
  const assertion = `${unsigned}.${base64Url(signature)}`;
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }),
  });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error_description || 'No se pudo autorizar Document AI.');
  return payload.access_token as string;
}

function extractValue(text: string, patterns: RegExp[]) {
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match?.[1]) return match[1].trim().replace(/\s{2,}/g, ' ');
  }
  return null;
}

function cleanName(value: string | undefined) {
  if (!value) return null;
  const candidate = value.replace(/\s+/g, ' ').trim().replace(/^[\s:.-]+|[\s:.-]+$/g, '');
  if (candidate.length < 5 || candidate.length > 100 || !/^\p{L}[\p{L} .'-]*$/u.test(candidate)) return null;
  return candidate;
}

function extractNames(text: string) {
  const lines = text.replace(/\r/g, '').split('\n').map((line) => line.replace(/[\t\u00a0]+/g, ' ').trim()).filter(Boolean);
  const isFieldLabel = (line: string) => /^(?:APELLIDOS?(?:\s+Y\s+NOMBRES?)?|NOMBRES?(?:\s+COMPLETOS?)?|CEDULA|IDENTIFICACION|FECHA\s+DE\s+NACIMIENTO)\s*[:.-]?$/i.test(line);
  const findValue = (label: RegExp) => {
    for (let index = 0; index < lines.length; index += 1) {
      const match = lines[index].match(label);
      if (!match) continue;
      const sameLine = cleanName(match[1]);
      if (sameLine) return sameLine;
      for (let next = index + 1; next < Math.min(lines.length, index + 4); next += 1) {
        if (isFieldLabel(lines[next])) break;
        const followingLine = cleanName(lines[next]);
        if (followingLine) return followingLine;
      }
    }
    return null;
  };

  const combined = findValue(/^(?:APELLIDOS?\s+Y\s+NOMBRES?|NOMBRES?\s+Y\s+APELLIDOS?|NOMBRES?\s+COMPLETOS?)\s*[:.-]?\s*(.*)$/i);
  if (combined) return combined;

  const surnames = findValue(/^(?:APELLIDOS?|SURNAME)\s*[:.-]?\s*(.*)$/i);
  const givenNames = findValue(/^(?:NOMBRES?|GIVEN\s+NAMES?)\s*[:.-]?\s*(.*)$/i);
  if (surnames && givenNames) return cleanName(`${surnames} ${givenNames}`);
  return surnames || givenNames || null;
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (request.method !== 'POST') return Response.json({ error: 'Método no permitido.' }, { status: 405, headers: corsHeaders });

  let adminClient: any = null;
  let failedDocumentId: string | null = null;
  let failedUserId: string | null = null;
  try {
    const authorization = request.headers.get('Authorization');
    if (!authorization?.startsWith('Bearer ')) return Response.json({ error: 'Se requiere iniciar sesión.' }, { status: 401, headers: corsHeaders });
    const { documentId } = await request.json();
    if (typeof documentId !== 'string' || !/^[0-9a-f-]{36}$/i.test(documentId)) {
      return Response.json({ error: 'Identificador de documento inválido.' }, { status: 400, headers: corsHeaders });
    }
    failedDocumentId = documentId;
    const url = Deno.env.get('SUPABASE_URL')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const client = createClient(url, anonKey, { global: { headers: { Authorization: authorization } } });
    adminClient = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: { user }, error: authError } = await client.auth.getUser();
    if (authError || !user) return Response.json({ error: 'Sesión no válida.' }, { status: 401, headers: corsHeaders });
    failedUserId = user.id;

    const { data: doc, error: docError } = await client.from('documents').select('*').eq('id', documentId).eq('user_id', user.id).single();
    if (docError || !doc) return Response.json({ error: 'Documento no encontrado.' }, { status: 404, headers: corsHeaders });
    const { data: draft } = await client.from('tramite_drafts').select('id').eq('id', doc.draft_id).eq('user_id', user.id).single();
    if (!draft) return Response.json({ error: 'Borrador no autorizado.' }, { status: 403, headers: corsHeaders });
    if (!['application/pdf', 'image/jpeg', 'image/png'].includes(doc.mime_type) || doc.size_bytes > 5 * 1024 * 1024) {
      return Response.json({ error: 'Formato o tamaño de archivo no permitido.' }, { status: 415, headers: corsHeaders });
    }

    await adminClient.from('documents').update({ processing_status: 'processing', processing_error: null }).eq('id', documentId).eq('user_id', user.id);
    const { data: file, error: downloadError } = await client.storage.from('tramite-documentos').download(doc.storage_path);
    if (downloadError || !file) throw new Error('No se pudo leer el archivo privado.');
    const bytes = new Uint8Array(await file.arrayBuffer());
    const accessToken = await getGoogleAccessToken();
    // Trim secrets because values pasted from the Cloud Console can contain
    // surrounding whitespace, which makes Google's REST path invalid.
    const projectId = getRequiredEnv('GOOGLE_PROJECT_ID');
    const location = getRequiredEnv('GOOGLE_LOCATION');
    const configuredProcessor = getRequiredEnv('GOOGLE_PROCESSOR_ID');
    const fullProcessorName = configuredProcessor.match(/^projects\/([^/]+)\/locations\/([^/]+)\/processors\/([^/]+)$/);
    if (fullProcessorName && (fullProcessorName[1] !== projectId || fullProcessorName[2] !== location)) {
      throw new Error('El proyecto o la ubicación del procesador no coincide con la configuración de Document AI.');
    }
    const processorId = fullProcessorName?.[3] || configuredProcessor;
    if (!/^[a-z0-9-]+$/i.test(projectId) || !/^[a-z0-9-]+$/i.test(location) || !/^[a-z0-9-]+$/i.test(processorId)) {
      throw new Error('La configuración del proyecto, ubicación o ID del procesador Document AI no es válida.');
    }
    const endpoint = `https://${location}-documentai.googleapis.com/v1/projects/${projectId}/locations/${location}/processors/${processorId}:process`;
    const documentResponse = await fetch(endpoint, {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ rawDocument: { content: encodeBase64(bytes), mimeType: doc.mime_type } }),
    });
    const result = await documentResponse.json();
    if (!documentResponse.ok) {
      const googleError = result.error || {};
      const googleMessage = googleError.message || 'Document AI no pudo procesar el archivo.';
      const badRequest = googleError.details?.find((detail: any) =>
        detail['@type']?.endsWith('google.rpc.BadRequest')
      );
      const violations = (badRequest?.fieldViolations || badRequest?.field_violations || [])
        .map((item: any) => [item.field, item.description].filter(Boolean).join(': '))
        .filter(Boolean);
      const detailedMessage = violations.length
        ? `${googleMessage} Detalle: ${violations.join('; ')}`
        : googleMessage;
      const needsEntitySchema = violations.some((violation: string) =>
        /entity_types.*at least one entity type/i.test(violation)
      );
      const actionableMessage = needsEntitySchema
        ? `${detailedMessage} El procesador configurado es de extracción de entidades y no tiene campos. Usa un procesador Document OCR (OCR_PROCESSOR) y actualiza GOOGLE_PROCESSOR_ID en los secretos de Supabase.`
        : detailedMessage;
      console.error('Document AI request rejected:', JSON.stringify({
        httpStatus: documentResponse.status,
        status: googleError.status || 'unknown',
        details: googleError.details || [],
      }));
      throw new DocumentAiUpstreamError(
        `Document AI rechazó la solicitud: ${actionableMessage}`,
        documentResponse.status,
        googleError.status || 'UNKNOWN'
      );
    }

    const text = result.document?.text || '';
    const cedula = extractValue(text, [/(?:c[eé]dula|identificaci[oó]n|documento)\D{0,20}(\d{10})/i, /\b(\d{10})\b/]);
    const nombres = extractNames(text);
    const weakText = text.trim().length < 12;
    const confidence = (result.document?.pages || []).flatMap((page: any) => page.tokens || [])
      .map((token: any) => token.layout?.confidence).filter((value: unknown) => typeof value === 'number');
    const averageConfidence = confidence.length ? confidence.reduce((sum: number, value: number) => sum + value, 0) / confidence.length : null;
    const readable = Boolean(cedula || nombres) && !weakText;
    const processingStatus = !readable ? 'failed'
      : cedula && nombres && averageConfidence !== null && averageConfidence >= 0.8 ? 'processed'
      : 'review_required';
    const extractedData = {
      cedula: { value: cedula, confidence: averageConfidence },
      nombres: { value: nombres, confidence: averageConfidence },
      carrera: { value: null, confidence: null },
      semestre: { value: null, confidence: null },
    };
    const { error: updateError } = await adminClient.from('documents').update({
      processing_status: processingStatus,
      extracted_data: extractedData,
      field_confidence: { average: averageConfidence },
      processing_error: processingStatus === 'failed' ? 'No se detectaron datos legibles. Sube otra imagen más nítida.' : null,
      updated_at: new Date().toISOString(),
    }).eq('id', documentId).eq('user_id', user.id);
    if (updateError) throw updateError;
    return Response.json({ documentId, status: processingStatus, extractedData }, { headers: corsHeaders });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Error inesperado al procesar el documento.';
    const upstreamError = error instanceof DocumentAiUpstreamError ? error : null;
    if (adminClient && failedDocumentId && failedUserId) {
      await adminClient.from('documents').update({
        processing_status: 'failed',
        processing_error: 'No se pudo procesar el documento. Bórralo o inténtalo de nuevo.',
        updated_at: new Date().toISOString(),
      }).eq('id', failedDocumentId).eq('user_id', failedUserId);
    }
    console.error('process-document failed:', message);
    // A provider rejection is a gateway failure. Preserve Google's HTTP code
    // and status in the body instead of disguising every upstream 4xx as 500.
    return Response.json({
      error: message,
      ...(upstreamError ? { upstreamStatus: upstreamError.upstreamStatus, upstreamCode: upstreamError.upstreamCode } : {}),
    }, { status: upstreamError ? 502 : 500, headers: corsHeaders });
  }
});
