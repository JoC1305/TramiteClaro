// ============================================================
// PERFILES DE USUARIOS OFICIALES - TRÁMITECLARO
// Basado en F1 y F2 (U1, U2, U3)
// ============================================================

export const INITIAL_USERS = [
  {
    id: 'user-comun',
    perfilCodigo: 'U1',
    cedula: '1718293041',
    nombres: 'José Carlos Fernández Morales',
    correo: 'jose.fernandez@universidad.edu.ec',
    contrasena: '123456',
    telefono: '0995123456',
    ciudad: 'Quito, Pichincha',
    universidad: 'Universidad Central del Ecuador (UCE)',
    carrera: 'Ingeniería Civil — 7mo Semestre',
    avatar: '👨‍💼',
    perfilTitulo: 'Usuario Común (U1)',
    perfilDescripcion: 'Busca rapidez, formularios claros y trámites eficientes sin burocracia.',
    tieneDiscapacidad: 'no',
    tiposDiscapacidad: [],
    descripcionDiscapacidad: '',
    porcentajeDiscapacidad: '',
    carnetNumero: '',
    formatoInstrucciones: 'texto_claro',
    apoyosRequeridos: [],
    personaApoyo: null,
    consentimiento: true,
    fechaActualizacion: '2026-11-18T10:00:00.000Z',
    a11yPreferences: {
      textSize: 'normal',
      theme: 'standard',
      spacing: false,
      plainLanguage: true,
      focusHighlight: false,
      soundAlerts: false,
      muteAssistantVoice: false
    }
  },
  {
    id: 'user-cognitivo',
    perfilCodigo: 'U2',
    cedula: '0912345678',
    nombres: 'Carlos Alberto Andrade Zambrano',
    correo: 'carlos.andrade@universidad.edu.ec',
    contrasena: '123456',
    telefono: '0984567890',
    ciudad: 'Guayaquil, Guayas',
    universidad: 'Universidad de Guayaquil (UG)',
    carrera: 'Ingeniería en Sistemas — 3er Semestre',
    avatar: '🧑‍🦽',
    perfilTitulo: 'Discapacidad Cognitiva y Motora (U2)',
    perfilDescripcion: 'Requiere pictogramas, audios descriptivos, lenguaje claro sin tecnicismos y asistente guiado.',
    tieneDiscapacidad: 'si',
    tiposDiscapacidad: ['cognitiva', 'motora'],
    descripcionDiscapacidad: 'Dificultad de procesamiento ante textos burocráticos extensos y movilidad reducida.',
    porcentajeDiscapacidad: 52,
    carnetNumero: 'MSP-09-441289',
    formatoInstrucciones: 'pictogramas',
    apoyosRequeridos: [
      'tiempo_extendido',
      'navegacion_simplificada',
      'acompanante_tutor'
    ],
    personaApoyo: {
      nombre: 'Mariana Zambrano de Andrade',
      parentesco: 'Madre / Tutora',
      telefono: '0991122334'
    },
    consentimiento: true,
    fechaActualizacion: '2026-11-15T14:30:00.000Z',
    a11yPreferences: {
      textSize: 'normal',
      theme: 'standard',
      spacing: true,
      plainLanguage: true,
      focusHighlight: true,
      soundAlerts: true,
      muteAssistantVoice: false
    }
  },
  {
    id: 'user-visual',
    perfilCodigo: 'U3',
    cedula: '1723456789',
    nombres: 'Sofía Valentina Mendoza Carrera',
    correo: 'sofia.mendoza@universidad.edu.ec',
    contrasena: '123456',
    telefono: '0998123456',
    ciudad: 'Quito, Pichincha',
    universidad: 'Universidad Central del Ecuador (UCE)',
    carrera: 'Derecho — 5to Semestre',
    avatar: '👩‍🦯',
    perfilTitulo: 'Estudiante con Ceguera (U3)',
    perfilDescripcion: 'Navegación con lector de pantalla y teclado, verificación por voz o SMS y asistente en modo silencioso.',
    tieneDiscapacidad: 'si',
    tiposDiscapacidad: ['visual'],
    descripcionDiscapacidad: 'Ceguera total bilateral. Navegación exclusiva por teclado y lector de pantalla.',
    porcentajeDiscapacidad: 85,
    carnetNumero: 'CONADIS-17-098234',
    formatoInstrucciones: 'audio_tts',
    apoyosRequeridos: [
      'tiempo_extendido',
      'lectura_voz_alta',
      'alto_contraste_default'
    ],
    personaApoyo: {
      nombre: 'Carlos Mendoza Valencia',
      parentesco: 'Padre',
      telefono: '0987654321'
    },
    consentimiento: true,
    fechaActualizacion: '2026-11-16T09:15:00.000Z',
    a11yPreferences: {
      textSize: 'large',
      theme: 'high-contrast',
      spacing: true,
      plainLanguage: true,
      focusHighlight: true,
      soundAlerts: true,
      muteAssistantVoice: true
    }
  }
];

export const DISABILITY_TYPES = [
  {
    id: 'visual',
    name: 'Visual',
    shortDesc: 'Ceguera total, baja visión o reducción del campo visual.',
    icon: 'Eye',
    ejemplo: 'Requiere lectores de pantalla, fuentes grandes o alto contraste.'
  },
  {
    id: 'auditiva',
    name: 'Auditiva',
    shortDesc: 'Sordera o hipoacusia parcial.',
    icon: 'Ear',
    ejemplo: 'Requiere subtítulos, transcripciones o Lengua de Señas Ecuatoriana (LSEC).'
  },
  {
    id: 'motora',
    name: 'Motora / Física',
    shortDesc: 'Dificultad de movilidad en extremidades o uso de silla de ruedas/muletas.',
    icon: 'Accessibility',
    ejemplo: 'Requiere navegación por teclado, sin límite de tiempo y áreas táctiles amplias.'
  },
  {
    id: 'cognitiva',
    name: 'Cognitiva / Intelectual / Neurodivergencia',
    shortDesc: 'Dificultad de procesamiento, memoria, atención, autismo o TDAH.',
    icon: 'Brain',
    ejemplo: 'Requiere lenguaje claro sin tecnicismos, pasos cortos y sin distracciones.'
  },
  {
    id: 'habla',
    name: 'Del Habla / Comunicación',
    shortDesc: 'Dificultad para articular palabras o emitir voz en trámites presenciales.',
    icon: 'MessageSquare',
    ejemplo: 'Requiere comunicación escrita por chat o pictogramas en lugar de llamada telefónica.'
  }
];

export const REASONABLE_ACCOMMODATIONS = [
  {
    id: 'tiempo_extendido',
    label: 'Tiempo extendido en formularios y trámites',
    description: 'No cerrar sesión por inactividad y permitir pausas sin perder lo avanzado.',
    icon: 'Clock'
  },
  {
    id: 'acompanante_tutor',
    label: 'Asistencia y autorización de persona de apoyo / tutor',
    description: 'Permitir que un familiar o tutor valide o reciba copias del trámite.',
    icon: 'Users'
  },
  {
    id: 'navegacion_simplificada',
    label: 'Navegación simplificada (sin ventanas emergentes ni sobrecarga)',
    description: 'Oculta distracciones y animaciones que puedan desorientar.',
    icon: 'Compass'
  },
  {
    id: 'alto_contraste_default',
    label: 'Visualización predeterminada en Alto Contraste',
    description: 'Fondo oscuro con textos de alto contraste.',
    icon: 'Sun'
  },
  {
    id: 'lectura_voz_alta',
    label: 'Lectura asistida en voz alta activada',
    description: 'Reproducir las instrucciones habladas automáticamente al ingresar a un paso.',
    icon: 'Volume2'
  }
];

export const FORMAT_OPTIONS = [
  {
    id: 'texto_claro',
    title: 'Texto en Lenguaje Claro',
    subtitle: 'Frases cortas, sin burocracia ni palabras confusas.',
    icon: 'FileText'
  },
  {
    id: 'audio_tts',
    title: 'Audio / Lectura en Voz Alta',
    subtitle: 'Voz sintética que lee el contenido de cada pantalla.',
    icon: 'Volume2'
  },
  {
    id: 'pictogramas',
    title: 'Pictogramas y Apoyo Visual',
    subtitle: 'Iconos y esquemas paso a paso con poco texto.',
    icon: 'Image'
  },
  {
    id: 'lsec',
    title: 'Video en Lengua de Señas (LSEC)',
    subtitle: 'Interpretación en señas ecuatorianas para personas sordas.',
    icon: 'Video'
  }
];
