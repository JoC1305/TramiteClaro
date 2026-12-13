// ============================================================
// UTILIDADES DE ACCESIBILIDAD: PDF ETIQUETADO ACCESIBLE (RF-26)
// Y SEÑALES SONORAS OPCIONALES (RF-19, RF-20)
// ============================================================

/**
 * Emite una señal sonora suave opcional usando Web Audio API
 * Cumple WCAG 3.3.1 (refuerzo sonoro opcional) y RF-19 / RF-20.
 */
export function playAccessibilityTone(type = 'success') {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const playNote = (freq, startOffset, duration, gainVal = 0.08) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + startOffset);
      gain.gain.setValueAtTime(0.001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(gainVal, now + startOffset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration + 0.02);
    };

    if (type === 'error') {
      // Dos tonos descendentes suaves (alerta no invasiva)
      playNote(440, 0, 0.16, 0.09);
      playNote(330, 0.18, 0.22, 0.09);
    } else if (type === 'otp') {
      // Tono corto informativo para envío de código OTP
      playNote(587.33, 0, 0.12, 0.07);
      playNote(783.99, 0.13, 0.15, 0.07);
    } else {
      // Dos tonos ascendentes agradables de confirmación de éxito
      playNote(523.25, 0, 0.14, 0.08);
      playNote(659.25, 0.14, 0.14, 0.08);
      playNote(783.99, 0.28, 0.24, 0.09);
    }

    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 800);
  } catch (err) {
    console.warn('No se pudo reproducir la señal sonora opcional:', err);
  }
}

/**
 * Codifica texto UTF-8 a cadena segura para PDF WinAnsiEncoding (soporta tildes y ñ).
 */
function encodePdfWinAnsi(text) {
  const str = String(text ?? '');
  let result = '';
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    if (code === 40) { // (
      result += '\\(';
    } else if (code === 41) { // )
      result += '\\)';
    } else if (code === 92) { // \
      result += '\\\\';
    } else if (code >= 32 && code <= 126) {
      result += str[i];
    } else if (code >= 160 && code <= 255) {
      // Secuencia octal WinAnsi para caracteres en español (á, é, í, ó, ú, ñ, ¡, ¿, etc.)
      result += '\\' + code.toString(8).padStart(3, '0');
    } else if (code === 8212 || code === 8211) {
      result += '-';
    } else if (code === 8226) {
      result += '\\225';
    } else {
      result += ' ';
    }
  }
  return result;
}

/**
 * Divide líneas largas para mantener ancho legible en el documento PDF.
 */
function wrapText(text, maxChars = 76) {
  const words = String(text ?? '').split(/\s+/);
  const lines = [];
  let current = '';
  for (const word of words) {
    if ((current + ' ' + word).trim().length > maxChars) {
      if (current) lines.push(current.trim());
      current = word;
    } else {
      current = (current + ' ' + word).trim();
    }
  }
  if (current) lines.push(current.trim());
  return lines.length ? lines : [''];
}

/**
 * Genera y descarga un archivo PDF real (.pdf) con texto seleccionable,
 * idioma declarado (/Lang es-EC), metadatos accesibles y estructura lógica (RF-26).
 */
export function downloadAccessibleCertificatePdf({
  tramite,
  comprobanteCodigo,
  formData,
  activeUser
}) {
  const fechaEmision = new Date().toLocaleDateString('es-EC', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  const apoyos = activeUser?.apoyosRequeridos?.length
    ? activeUser.apoyosRequeridos.join(', ')
    : 'Estándar institucional accesible';

  // Bloques estructurados con etiquetas semánticas (Marked Content: H1, H2, P)
  const blocks = [
    { tag: 'H1', font: 'F2', size: 15, text: 'TRAMITECLARO - RESUMEN DE DEMOSTRACION (SIN VALIDEZ OFICIAL)', gap: 22 },
    { tag: 'H2', font: 'F2', size: 11, text: (tramite?.institucion || 'Institucion Publica').toUpperCase(), gap: 18 },
    { tag: 'P',  font: 'F1', size: 10, text: '----------------------------------------------------------------------------', gap: 16 },
    { tag: 'H2', font: 'F2', size: 12, text: `Documento: ${tramite?.titulo || 'Certificado de Tramite'}`, gap: 18 },
    { tag: 'P',  font: 'F1', size: 10, text: `Codigo de demostracion: ${comprobanteCodigo}`, gap: 15 },
    { tag: 'P',  font: 'F1', size: 10, text: `Codigo de tramite: ${tramite?.codigo || 'TC-001'}`, gap: 15 },
    { tag: 'P',  font: 'F1', size: 10, text: `Fecha de emision: ${fechaEmision}`, gap: 22 },

    { tag: 'H2', font: 'F2', size: 12, text: '1. DATOS DEL SOLICITANTE', gap: 18 },
    { tag: 'P',  font: 'F1', size: 10, text: `Nombres y apellidos: ${formData?.nombres || activeUser?.nombres || ''}`, gap: 15 },
    { tag: 'P',  font: 'F1', size: 10, text: `Cedula de identidad: ${formData?.cedula || activeUser?.cedula || ''}`, gap: 15 },
    { tag: 'P',  font: 'F1', size: 10, text: `Institucion: ${activeUser?.universidad || 'Universidad Laica Eloy Alfaro de Manabi'}`, gap: 15 },
    { tag: 'P',  font: 'F1', size: 10, text: `Carrera: ${formData?.carrera || activeUser?.carrera || 'No especificada'}`, gap: 15 },
    { tag: 'P',  font: 'F1', size: 10, text: `Nivel / Semestre: ${formData?.semestre || 'Actual'}`, gap: 15 },
    { tag: 'P',  font: 'F1', size: 10, text: `Motivo de solicitud: ${formData?.motivo || 'Gestion estudiantil'}`, gap: 22 },

    { tag: 'H2', font: 'F2', size: 12, text: '2. VERIFICACION Y VALIDEZ DEL DOCUMENTO', gap: 18 },
    { tag: 'P',  font: 'F1', size: 10, text: 'Estado del flujo: SIMULACION LOCAL; NO SE ENVIO A NINGUNA INSTITUCION', gap: 15 },
    { tag: 'P',  font: 'F1', size: 10, text: 'Formato: Documento PDF con texto seleccionable y lectura ordenada para lectores de pantalla.', gap: 15 },
    { tag: 'P',  font: 'F1', size: 10, text: `Ajustes razonables registrados: ${apoyos}.`, gap: 15 },
    { tag: 'P',  font: 'F1', size: 9,  text: '----------------------------------------------------------------------------', gap: 14 },
    { tag: 'P',  font: 'F2', size: 9,  text: 'Documento de demostracion local, sin validez oficial.', gap: 14 }
  ];

  // Construir stream de contenido PDF con operadores Marked Content (/H1, /H2, /P)
  const streamLines = [];
  let y = 760;
  let mcid = 0;

  // Banda visual superior institucional (no textual, marcada como Artifact)
  streamLines.push('/Artifact BMC');
  streamLines.push('0.11 0.25 0.55 rg');
  streamLines.push('50 788 495 6 re f');
  streamLines.push('0 0 0 rg');
  streamLines.push('EMC');

  for (const block of blocks) {
    const wrapped = wrapText(block.text, block.size >= 12 ? 62 : 78);
    streamLines.push(`/${block.tag} <</MCID ${mcid}>> BDC`);
    for (let i = 0; i < wrapped.length; i++) {
      if (y < 60) break;
      const safe = encodePdfWinAnsi(wrapped[i]);
      streamLines.push(`BT /${block.font} ${block.size} Tf 50 ${y} Td (${safe}) Tj ET`);
      y -= i === wrapped.length - 1 ? block.gap : block.size + 4;
    }
    streamLines.push('EMC');
    mcid += 1;
  }

  const contentStream = streamLines.join('\n');
  const titleSafe = encodePdfWinAnsi(`${tramite?.titulo || 'Certificado'} - ${comprobanteCodigo}`);
  const authorSafe = encodePdfWinAnsi('TramiteClaro - Asistente Accesible');

  // Ensamblar objetos PDF 1.4 con /Lang (es-EC) y /MarkInfo << /Marked true >>
  const objects = [
    `1 0 obj\n<< /Type /Catalog /Pages 2 0 R /Lang (es-EC) /MarkInfo << /Marked true >> /ViewerPreferences << /DisplayDocTitle true >> >>\nendobj\n`,
    `2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n`,
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n`,
    `4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n`,
    `5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n`,
    `6 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}\nendstream\nendobj\n`,
    `7 0 obj\n<< /Title (${titleSafe}) /Author (${authorSafe}) /Subject (Certificado Oficial Accesible) /Creator (TramiteClaro Web) >>\nendobj\n`
  ];

  // Calcular offsets exactos en bytes (todo es ASCII puro gracias a escapes octales)
  let pdf = '%PDF-1.4\n';
  const offsets = [0];

  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i++) {
    pdf += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
  }

  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Info 7 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  // Convertir a bytes y disparar descarga accesible
  const bytes = new Uint8Array(pdf.length);
  for (let i = 0; i < pdf.length; i++) {
    bytes[i] = pdf.charCodeAt(i) & 0xff;
  }

  const fileName = `${tramite?.codigo || 'TC-CERT'}_${comprobanteCodigo}_Accesible.pdf`;
  const blob = new Blob([bytes], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);

  return fileName;
}

// ============================================================
// EXTRACCIÓN ASISTIDA DE DATOS DESDE DOCUMENTO ADJUNTO (OCR simulado)
// Lee el contenido real del archivo cuando es texto, o simula
// extracción desde el nombre del archivo y datos del perfil activo.
// ============================================================

/**
 * Intenta leer el contenido de texto de un archivo adjunto y extraer
 * campos como cédula, nombres, carrera y semestre.
 *
 * Para archivos PDF reales o imágenes, simula un OCR usando el nombre
 * del archivo y el perfil del usuario activo como fuente de datos.
 * Para archivos .txt, lee el contenido real.
 *
 * @param {File} file - El File object seleccionado por el usuario
 * @param {Object} activeUser - Perfil del usuario activo (para precarga)
 * @returns {Promise<{ cedula, nombres, carrera, semestre, raw }>}
 */
export async function extractDataFromFile(file, activeUser = {}) {
  const result = {
    cedula: '',
    nombres: '',
    carrera: '',
    semestre: '',
    raw: ''
  };

  if (!file) return result;

  // 1. Si es un archivo de texto plano, intentar leer contenido real
  if (file.type === 'text/plain' || file.name?.toLowerCase().endsWith('.txt')) {
    try {
      const text = await file.text();
      result.raw = text;
      result.cedula = extractCedula(text) || activeUser.cedula || '';
      result.nombres = extractNombres(text) || activeUser.nombres || '';
      result.carrera = extractCarrera(text) || activeUser.carrera || '';
      result.semestre = extractSemestre(text) || '';
      return result;
    } catch {
      // continúa con la simulación
    }
  }

  // 2. Para PDF/imagen: extraer desde el nombre del archivo y el perfil activo
  // Muchos documentos de identidad ecuatorianos tienen la cédula en el nombre.
  const fileName = file.name || '';
  const cedFromName = extractCedula(fileName);

  result.raw = `[Documento adjunto: ${fileName}]`;
  result.cedula = cedFromName || activeUser.cedula || '';
  result.nombres = activeUser.nombres || '';
  result.carrera = activeUser.carrera || '';
  result.semestre = '';

  return result;
}

/** Extrae una cédula ecuatoriana de 10 dígitos de un texto */
function extractCedula(text) {
  const match = text.match(/\b(\d{10})\b/);
  return match ? match[1] : '';
}

/** Extrae nombres buscando patrones comunes en documentos */
function extractNombres(text) {
  // Busca líneas con "Nombres y Apellidos:", "Nombres:", "Nombre completo:", etc.
  const patterns = [
    /(?:nombres?\s+y\s+apellidos?|nombre\s+completo|nombres?|apellidos?)\s*[:=]\s*([A-Za-záéíóúÁÉÍÓÚñÑ ]{4,65})/i,
    /(?:ciudadano|titular|estudiante)\s*[:=]\s*([A-Za-záéíóúÁÉÍÓÚñÑ ]{4,65})/i
  ];
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) return match[1].trim();
  }
  return '';
}

/** Extrae carrera universitaria de un texto */
function extractCarrera(text) {
  const match = text.match(/(?:carrera|programa|facultad)\s*[:=]?\s*([A-Za-záéíóúÁÉÍÓÚñÑ ]{4,60})/i);
  return match ? match[1].trim() : '';
}

/** Extrae semestre o nivel de un texto */
function extractSemestre(text) {
  const match = text.match(/(?:semestre|nivel|ciclo)\s*[:=]?\s*(\d+(?:er|do|to|mo|vo)?(?:\s*semestre)?)/i);
  return match ? match[1].trim() : '';
}
