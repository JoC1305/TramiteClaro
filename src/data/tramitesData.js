// ============================================================
// CATÁLOGO DE TRÁMITES PÚBLICOS Y UNIVERSITARIOS - TRÁMITECLARO
// Cumple con RF-03, RF-04, RF-13, RF-14, RF-15, RF-22
// ============================================================

export const GLOSARIO_BUROCRATICO = [
  {
    termino: 'Arancel Universitario',
    significadoClaro: 'Es el pago o costo que cobra la universidad por un servicio o trámite. Con carnet de discapacidad tienes 100% de exoneración.',
    ejemplo: 'Costo de matrícula o derechos de grado.'
  },
  {
    termino: 'Récord Académico',
    significadoClaro: 'Es tu historial de notas y materias aprobadas desde el primer semestre hasta hoy.',
    ejemplo: 'Hoja oficial donde constan tus calificaciones.'
  },
  {
    termino: 'Ficha Socioeconómica',
    significadoClaro: 'Documento donde indicas tus ingresos familiares, gastos y condición médica para solicitar becas o apoyos.',
    ejemplo: 'Formulario de bienestar estudiantil.'
  },
  {
    termino: 'Apostilla / Legalización',
    significadoClaro: 'Sello oficial del gobierno que certifica que un documento es auténtico y legal.',
    ejemplo: 'Sello del Ministerio de Relaciones Exteriores.'
  },
  {
    termino: 'Ajuste Razonable',
    significadoClaro: 'Adaptación que la ley exige a las instituciones (como darte más tiempo en exámenes o poner rampas).',
    ejemplo: 'Tener 45 minutos extra o que te lean el formulario.'
  }
];

export const TRAMITES_CATALOGO = [
  {
    id: 'tramite-matricula',
    codigo: 'TC-CERT-01',
    titulo: 'Certificado de Matrícula Universitaria',
    categoria: 'Académico',
    institucion: 'Secretaría General Universitaria',
    descripcionCorta: 'Documento oficial que certifica que eres estudiante regular legalmente matriculado en el semestre en curso.',
    descripcionSencilla: 'Una hoja oficial que demuestra que estás estudiando en la universidad en este ciclo académico.',
    icono: 'GraduationCap',
    pictograma: '🎓',
    colorTema: 'blue',
    tiempoEstimado: '3 minutos',
    requisitos: [
      'Cédula de identidad (PDF o imagen legible).',
      'Tener matrícula en el período actual.',
      'No tener pagos pendientes ni problemas administrativos.'
    ],
    audioGuia: 'Este trámite te permite obtener tu Certificado de Matrícula oficial. Solo necesitas adjuntar tu cédula y confirmar tus datos personales. El certificado se genera de inmediato en formato PDF accesible.',
    camposRequeridos: [
      { id: 'cedula', label: 'Cédula de Identidad', tipo: 'text', placeholder: '1723456789', ayuda: '10 dígitos sin guiones.' },
      { id: 'nombres', label: 'Nombres y Apellidos Completos', tipo: 'text', placeholder: 'Sofía Valentina Mendoza Carrera', ayuda: 'Tal como consta en tu cédula.' },
      { id: 'carrera', label: 'Carrera Universitaria', tipo: 'text', placeholder: 'Derecho / Ingeniería en Sistemas', ayuda: 'Tu carrera de grado actual.' },
      { id: 'semestre', label: 'Semestre o Nivel', tipo: 'select', opciones: ['1er Semestre', '2do Semestre', '3er Semestre', '4to Semestre', '5to Semestre', '6to Semestre', '7mo Semestre', '8vo Semestre'], ayuda: 'Nivel cursado actualmente.' },
      { id: 'motivo', label: 'Motivo de la solicitud', tipo: 'select', opciones: ['Trámite de Beca o Descuento', 'Pasantías / Prácticas Preprofesionales', 'Seguro Médico / IESS', 'Uso Personal'], ayuda: 'Para qué necesitas este documento.' }
    ]
  },
  {
    id: 'tramite-beca',
    codigo: 'TC-BECA-02',
    titulo: 'Beca de Inclusión Universitaria y Apoyo Económico',
    categoria: 'Bienestar Estudiantil',
    institucion: 'Dirección de Bienestar y Políticas de Inclusión',
    descripcionCorta: 'Subsidio económico mensual y asignación de ayudas técnicas para estudiantes con discapacidad o situación de vulnerabilidad.',
    descripcionSencilla: 'Apoyo de dinero y herramientas (computadoras adaptadas, transporte) para estudiantes que lo necesitan.',
    icono: 'Award',
    pictograma: '💰',
    colorTema: 'emerald',
    tiempoEstimado: '5 minutos',
    requisitos: [
      'Cédula de identidad o pasaporte.',
      'Carnet de discapacidad o certificado médico (si lo tienes).',
      'Explica brevemente qué apoyo necesitas para estudiar.'
    ],
    audioGuia: 'Trámite de postulación a Beca de Inclusión. Te guiaremos paso a paso para solicitar ayuda económica y adaptaciones académicas. Si ya registraste tu carnet CONADIS, tus datos se completarán solos.',
    camposRequeridos: [
      { id: 'cedula', label: 'Cédula de Identidad', tipo: 'text', placeholder: '1723456789', ayuda: '10 dígitos sin guiones.' },
      { id: 'nombres', label: 'Nombres y Apellidos Completos', tipo: 'text', placeholder: 'Sofía Valentina Mendoza', ayuda: 'Tu nombre completo.' },
      { id: 'ingresoFamiliar', label: 'Ingreso mensual aproximado del hogar ($ USD)', tipo: 'number', placeholder: '450', ayuda: 'Ingreso económico total de tu familia al mes.' },
      { id: 'tipoAyuda', label: 'Tipo de Apoyo Prioritario', tipo: 'select', opciones: ['Subsidio Económico Mensual', 'Equipos y Software Accesible', 'Transporte Adaptado', 'Exoneración Total de Aranceles'], ayuda: '¿Qué ayuda técnica necesitas prioritariamente?' },
      { id: 'justificacion', label: 'Descripción de necesidades de apoyo', tipo: 'textarea', placeholder: 'Requiero apoyo para transporte adaptado y licencias de lector de pantalla.', ayuda: 'Explica en tus propias palabras qué necesitas para estudiar mejor.' }
    ]
  },
  {
    id: 'tramite-exoneracion',
    codigo: 'TC-EXON-03',
    titulo: 'Exoneración de Aranceles y Matrícula por Discapacidad',
    categoria: 'Financiero',
    institucion: 'Dirección Financiera Universitaria',
    descripcionCorta: 'Aplicación del 100% de gratuidad y descuento en aranceles conforme a la Ley Orgánica de Discapacidades.',
    descripcionSencilla: 'Trámite para que no te cobren matrícula ni valores por estudiar si tienes carnet de discapacidad.',
    icono: 'FileCheck',
    pictograma: '🧾',
    colorTema: 'amber',
    tiempoEstimado: '4 minutos',
    requisitos: [
      'Carnet de discapacidad o informe médico oficial.',
      'Cédula ecuatoriana que no esté vencida.'
    ],
    audioGuia: 'Solicitud de exoneración total de aranceles. La ley te garantiza educación sin cobro de matrícula si tienes discapacidad. Tus datos serán cruzados con el MSP de forma inmediata.',
    camposRequeridos: [
      { id: 'cedula', label: 'Cédula de Identidad', tipo: 'text', placeholder: '0912345678', ayuda: '10 dígitos numéricos.' },
      { id: 'nombres', label: 'Nombres Completos', tipo: 'text', placeholder: 'Carlos Alberto Andrade', ayuda: 'Tus nombres.' },
      { id: 'porcentaje', label: 'Porcentaje registrado en Carnet (%)', tipo: 'number', placeholder: '50', ayuda: 'Porcentaje según documento oficial.' },
      { id: 'numeroCarnet', label: 'Código de Carnet MSP / CONADIS', tipo: 'text', placeholder: 'MSP-09-441289', ayuda: 'Código que aparece en tu carnet.' }
    ]
  },
  {
    id: 'tramite-record',
    codigo: 'TC-RCRD-05',
    titulo: 'Récord Académico (Historial de Calificaciones)',
    categoria: 'Académico',
    institucion: 'Secretaría Académica Universitaria',
    descripcionCorta: 'Documento oficial que muestra todas las materias cursadas y calificaciones obtenidas desde el inicio de la carrera.',
    descripcionSencilla: 'Una hoja con todas tus notas de todas las materias que has tomado en la universidad.',
    icono: 'FileText',
    pictograma: '📋',
    colorTema: 'teal',
    tiempoEstimado: '3 minutos',
    requisitos: [
      'Cédula de identidad vigente.',
      'Estar registrado como estudiante activo o egresado.'
    ],
    audioGuia: 'Este trámite te permite obtener tu Récord Académico oficial con todas las materias y calificaciones. Es útil para postular a becas, empleos o continuar estudios de posgrado.',
    camposRequeridos: [
      { id: 'cedula', label: 'Cédula de Identidad', tipo: 'text', placeholder: '1723456789', ayuda: '10 dígitos sin guiones.' },
      { id: 'nombres', label: 'Nombres y Apellidos Completos', tipo: 'text', placeholder: 'Sofía Valentina Mendoza Carrera', ayuda: 'Tal como consta en tu cédula.' },
      { id: 'carrera', label: 'Carrera Universitaria', tipo: 'text', placeholder: 'Derecho / Ingeniería en Sistemas', ayuda: 'Tu carrera de grado actual.' },
      { id: 'semestre', label: 'Hasta qué Semestre o Nivel', tipo: 'select', opciones: ['1er Semestre', '2do Semestre', '3er Semestre', '4to Semestre', '5to Semestre', '6to Semestre', '7mo Semestre', '8vo Semestre', 'Egresado'], ayuda: 'Nivel hasta el que se incluirán las materias.' },
      { id: 'motivo', label: 'Motivo de la solicitud', tipo: 'select', opciones: ['Postulación a Beca o Posgrado', 'Trámite de Empleo o Pasantía', 'Presentación a Concurso', 'Uso Personal'], ayuda: 'Para qué necesitas el récord.' }
    ]
  },
  {
    id: 'tramite-egresado',
    codigo: 'TC-EGRS-06',
    titulo: 'Constancia de Egresado',
    categoria: 'Académico',
    institucion: 'Dirección de Secretaría General',
    descripcionCorta: 'Certificado oficial que acredita que has concluido todas las materias del plan de estudios y estás en proceso de titulación.',
    descripcionSencilla: 'Un papel que confirma que ya terminaste todas tus materias y estás esperando obtener tu título.',
    icono: 'GraduationCap',
    pictograma: '🎓',
    colorTema: 'emerald',
    tiempoEstimado: '4 minutos',
    requisitos: [
      'Haber aprobado todas las materias del plan de estudios.',
      'No tener materias reprobadas ni pendientes.',
      'Cédula de identidad vigente.'
    ],
    audioGuia: 'Trámite para obtener tu Constancia de Egresado. Este documento certifica que terminaste todas las materias y sirve para aplicar a empleos, trámites de visas o iniciar el proceso de titulación.',
    camposRequeridos: [
      { id: 'cedula', label: 'Cédula de Identidad', tipo: 'text', placeholder: '1723456789', ayuda: '10 dígitos sin guiones.' },
      { id: 'nombres', label: 'Nombres y Apellidos Completos', tipo: 'text', placeholder: 'Sofía Valentina Mendoza Carrera', ayuda: 'Tal como consta en tu cédula.' },
      { id: 'carrera', label: 'Carrera en la que Egresaste', tipo: 'text', placeholder: 'Derecho', ayuda: 'Nombre completo de tu carrera.' },
      { id: 'semestre', label: 'Fecha aproximada de egreso', tipo: 'select', opciones: ['Período octubre 2026 - marzo 2027', 'Período abril - septiembre 2026', 'Período octubre 2025 - marzo 2026', 'Período anterior'], ayuda: 'Semestre en que terminaste las materias.' },
      { id: 'motivo', label: 'Finalidad del documento', tipo: 'select', opciones: ['Inicio de proceso de titulación', 'Postulación laboral', 'Trámite de visa o pasaporte', 'Uso personal'], ayuda: 'Para qué usarás la constancia.' }
    ]
  },
  {
    id: 'tramite-carnet-accesible',
    codigo: 'TC-CARN-04',
    titulo: 'Carnet Estudiantil Accesible con Braille / NFC',
    categoria: 'Identificación',
    institucion: 'Unidad de Bienestar Universitario',
    descripcionCorta: 'Emisión de carnet universitario con relieve Braille, chip de proximidad NFC y código QR para ingreso preferencial a campus.',
    descripcionSencilla: 'Credencial de estudiante especial con puntitos Braille y chip para entrar a la universidad sin filas.',
    icono: 'CreditCard',
    pictograma: '🎫',
    colorTema: 'indigo',
    tiempoEstimado: '3 minutos',
    requisitos: [
      'Cédula de identidad.',
      'Una fotografía digital de tu rostro.'
    ],
    audioGuia: 'Trámite de emisión de Carnet Universitario Accesible con relieve Braille y chip de paso rápido. Solo confirma tus datos y el campus donde estudias.',
    camposRequeridos: [
      { id: 'cedula', label: 'Cédula de Identidad', tipo: 'text', placeholder: '1723456789', ayuda: 'Tu número de cédula.' },
      { id: 'nombres', label: 'Nombres Completos', tipo: 'text', placeholder: 'Sofía Valentina Mendoza', ayuda: 'Nombres del estudiante.' },
      { id: 'campus', label: 'Campus o Sede Universitaria', tipo: 'select', opciones: ['Campus Central', 'Campus Norte', 'Campus Sur', 'Facultad de Ciencias Médicas'], ayuda: 'Lugar donde retiras tu carnet.' },
      { id: 'tipoRelieve', label: 'Adaptación física requerida', tipo: 'select', opciones: ['Relieve Braille Grado 1', 'Macrotipos de Alto Contraste', 'Chip de proximidad manos libres'], ayuda: 'Tipo de adaptación para tu carnet.' }
    ]
  }
];
