export type Locale = "en" | "ar" | "fr" | "es" | "de";

export interface LocaleMeta {
  code: Locale;
  label: string;
  nativeLabel: string;
  dir: "ltr" | "rtl";
}

export const LOCALE_LIST: LocaleMeta[] = [
  { code: "en", label: "English", nativeLabel: "English", dir: "ltr" },
  { code: "ar", label: "Arabic", nativeLabel: "العربية", dir: "rtl" },
  { code: "fr", label: "French", nativeLabel: "Français", dir: "ltr" },
  { code: "es", label: "Spanish", nativeLabel: "Español", dir: "ltr" },
  { code: "de", label: "German", nativeLabel: "Deutsch", dir: "ltr" },
];

export const LOCALE_STORAGE_KEY = "kdp_studio_locale_v1";

export function loadSavedLocale(): Locale {
  if (typeof window === "undefined") return "en";
  try {
    const raw = window.localStorage.getItem(LOCALE_STORAGE_KEY) as Locale | null;
    if (raw && ["en", "ar", "fr", "es", "de"].includes(raw)) return raw;
  } catch {
    // ignore storage errors
  }
  return "en";
}

export function saveLocale(locale: Locale): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // ignore storage errors
  }
}

export function getLocaleDir(locale: Locale): "ltr" | "rtl" {
  return locale === "ar" ? "rtl" : "ltr";
}

export type TranslationDict = {
  // Navigation
  navDashboard: string;
  navProjects: string;
  navNewBook: string;
  navIllustrations: string;
  navInteriorPdf: string;
  navCoverDesigner: string;
  navQualityCheck: string;
  navListingSeo: string;
  navDownloads: string;
  navSettings: string;
  // Header & actions
  welcomeTitle: string;
  welcomeSubtitle: string;
  uploadPagesZip: string;
  newProject: string;
  aiStudio: string;
  amazonView: string;
  flipbook: string;
  cloudSynced: string;
  localIndexedDb: string;
  cloudSyncedDesc: string;
  localIndexedDbDesc: string;
  signOut: string;
  // Dashboard
  heroTitle: string;
  heroDesc: string;
  royaltySeoBtn: string;
  kpiProjects: string;
  kpiApprovedPages: string;
  kpiEstInterior: string;
  kpiSpine: string;
  proWorkflowTitle: string;
  proWorkflowDesc: string;
  openIllustrations: string;
  spreadPreview: string;
  // New Book & Settings
  newBookHeading: string;
  settingsHeading: string;
  autoSaveHint: string;
  startBlankBook: string;
  saveBook: string;
  labelTitle: string;
  labelSubtitle: string;
  labelAuthor: string;
  labelImprint: string;
  labelTrim: string;
  labelPaper: string;
  labelFormat: string;
  labelSeries: string;
  labelVolume: string;
  labelAiDisclosure: string;
  // Auth
  authTagline: string;
  signIn: string;
  createAccount: string;
  resetPasswordTitle: string;
  backToSignIn: string;
  creatorName: string;
  email: string;
  password: string;
  forgotPassword: string;
  pleaseWait: string;
  createAccountBtn: string;
  sendResetBtn: string;
  orContinueWith: string;
  continueWithGoogle: string;
  continueWithGithub: string;
  resendEmail: string;
  exploreFeatures: string;
};

export const TRANSLATIONS: Record<Locale, TranslationDict> = {
  en: {
    navDashboard: "Dashboard",
    navProjects: "My Projects",
    navNewBook: "New Book",
    navIllustrations: "Illustrations",
    navInteriorPdf: "Interior PDF",
    navCoverDesigner: "Cover Designer",
    navQualityCheck: "Quality Check",
    navListingSeo: "Listing & Royalty",
    navDownloads: "Downloads",
    navSettings: "Settings",
    welcomeTitle: "Welcome to KDP Book Studio",
    welcomeSubtitle: "Pre-flight, clean, preview, price, and export print-ready Amazon KDP books.",
    uploadPagesZip: "Upload Pages / ZIP",
    newProject: "New Project",
    aiStudio: "AI Studio",
    amazonView: "Amazon View",
    flipbook: "Flipbook",
    cloudSynced: "Cloud Synced",
    localIndexedDb: "Local IndexedDB",
    cloudSyncedDesc: "Metadata synced to Supabase.",
    localIndexedDbDesc: "Click to view cloud sync setup.",
    signOut: "Sign Out / Switch User",
    heroTitle: "Your Book Journey Starts Here",
    heroDesc: "Line-art cleanup, perceptual duplicate checks, 3D mockups, activity generators, and KDP royalty math — all in one studio.",
    royaltySeoBtn: "Royalty & SEO",
    kpiProjects: "Projects",
    kpiApprovedPages: "Approved Pages",
    kpiEstInterior: "Est. Interior / Gutter",
    kpiSpine: "Spine (est.)",
    proWorkflowTitle: "Pro Publishing Workflow",
    proWorkflowDesc: "Press Ctrl+K anytime to jump between tools, generators, projects, and exports.",
    openIllustrations: "Open Illustrations",
    spreadPreview: "Spread Preview",
    newBookHeading: "New Book Setup & Details",
    settingsHeading: "Book Settings, Brand Presets & Cloud Sync",
    autoSaveHint: "Changes auto-save locally. Click Save Book to persist & sync to cloud immediately.",
    startBlankBook: "Start Blank Book",
    saveBook: "Save Book",
    labelTitle: "Title",
    labelSubtitle: "Subtitle",
    labelAuthor: "Author Name",
    labelImprint: "Imprint / Publisher Name",
    labelTrim: "Trim Preset",
    labelPaper: "Paper Stock",
    labelFormat: "Book Format",
    labelSeries: "Series Name (optional)",
    labelVolume: "Vol. #",
    labelAiDisclosure: "AI Disclosure Notes (for KDP Upload Sheet & manifest.json)",
    authTagline: "Pro Publishing Workbench • Pre-flight • 3D Mockups",
    signIn: "Sign In",
    createAccount: "Create Account",
    resetPasswordTitle: "Reset your password",
    backToSignIn: "Back to Sign In",
    creatorName: "Creator Name",
    email: "Email",
    password: "Password",
    forgotPassword: "Forgot password?",
    pleaseWait: "Please wait...",
    createAccountBtn: "Create Account & Send Verification",
    sendResetBtn: "Send Password Reset Link",
    orContinueWith: "or continue with",
    continueWithGoogle: "Continue with Google",
    continueWithGithub: "Continue with GitHub",
    resendEmail: "Resend email",
    exploreFeatures: "Explore features & pricing",
  },
  ar: {
    navDashboard: "لوحة التحكم",
    navProjects: "مشاريعي",
    navNewBook: "كتاب جديد",
    navIllustrations: "الرسومات",
    navInteriorPdf: "PDF الداخلي",
    navCoverDesigner: "مصمم الغلاف",
    navQualityCheck: "فحص الجودة",
    navListingSeo: "العرض والأرباح",
    navDownloads: "التنزيلات",
    navSettings: "الإعدادات",
    welcomeTitle: "مرحبًا بك في KDP Book Studio",
    welcomeSubtitle: "افحص، نظّف، عاين، سعّر، وصدّر كتب Amazon KDP جاهزة للطباعة.",
    uploadPagesZip: "رفع الصفحات / ZIP",
    newProject: "مشروع جديد",
    aiStudio: "استوديو الذكاء",
    amazonView: "معاينة أمازون",
    flipbook: "دفتر المعاينة",
    cloudSynced: "متزامن سحابيًا",
    localIndexedDb: "تخزين محلي",
    cloudSyncedDesc: "تمت مزامنة البيانات مع Supabase.",
    localIndexedDbDesc: "اضغط لإعداد المزامنة السحابية.",
    signOut: "تسجيل الخروج / تبديل الحساب",
    heroTitle: "رحلتك في نشر الكتب تبدأ هنا",
    heroDesc: "تنظيف الرسومات، كشف التكرار، نماذج ثلاثية الأبعاد، مولدات أنشطة، وحساب أرباح KDP في استوديو واحد.",
    royaltySeoBtn: "الأرباح و SEO",
    kpiProjects: "المشاريع",
    kpiApprovedPages: "الصفحات المعتمدة",
    kpiEstInterior: "الصفحات المقدّرة / الهامش",
    kpiSpine: "سمك الكعب",
    proWorkflowTitle: "سير العمل الاحترافي",
    proWorkflowDesc: "اضغط Ctrl+K في أي وقت للانتقال السريع بين الأدوات والمشاريع والتصدير.",
    openIllustrations: "فتح الرسومات",
    spreadPreview: "معاينة الصفحات المتقابلة",
    newBookHeading: "إعداد تفاصيل الكتاب الجديد",
    settingsHeading: "إعدادات الكتاب والقوالب والمزامنة السحابية",
    autoSaveHint: "يتم الحفظ تلقائيًا محليًا. اضغط حفظ الكتاب للمزامنة الفورية مع السحابة.",
    startBlankBook: "بدء كتاب فارغ",
    saveBook: "حفظ الكتاب",
    labelTitle: "عنوان الكتاب",
    labelSubtitle: "العنوان الفرعي",
    labelAuthor: "اسم المؤلف",
    labelImprint: "دار النشر / العلامة",
    labelTrim: "مقاس الكتاب",
    labelPaper: "نوع الورق",
    labelFormat: "صيغة الكتاب",
    labelSeries: "اسم السلسلة (اختياري)",
    labelVolume: "الجزء",
    labelAiDisclosure: "ملاحظات الإفصاح عن الذكاء الاصطناعي لـ KDP",
    authTagline: "منصة نشر احترافية • فحص الجودة • نماذج ثلاثية الأبعاد",
    signIn: "تسجيل الدخول",
    createAccount: "إنشاء حساب",
    resetPasswordTitle: "إعادة تعيين كلمة المرور",
    backToSignIn: "العودة لتسجيل الدخول",
    creatorName: "الاسم",
    email: "البريد الإلكتروني",
    password: "كلمة المرور",
    forgotPassword: "نسيت كلمة المرور؟",
    pleaseWait: "يرجى الانتظار...",
    createAccountBtn: "إنشاء حساب وإرسال رابط التفعيل",
    sendResetBtn: "إرسال رابط إعادة التعيين",
    orContinueWith: "أو المتابعة عبر",
    continueWithGoogle: "المتابعة باستخدام Google",
    continueWithGithub: "المتابعة باستخدام GitHub",
    resendEmail: "إعادة إرسال الرابط",
    exploreFeatures: "استكشف المميزات والأسعار",
  },
  fr: {
    navDashboard: "Tableau de bord",
    navProjects: "Mes projets",
    navNewBook: "Nouveau livre",
    navIllustrations: "Illustrations",
    navInteriorPdf: "PDF Intérieur",
    navCoverDesigner: "Couverture",
    navQualityCheck: "Contrôle qualité",
    navListingSeo: "Fiche & Royalties",
    navDownloads: "Téléchargements",
    navSettings: "Paramètres",
    welcomeTitle: "Bienvenue sur KDP Book Studio",
    welcomeSubtitle: "Vérifiez, nettoyez, prévisualisez, tarifez et exportez vos livres Amazon KDP prêts à imprimer.",
    uploadPagesZip: "Importer Pages / ZIP",
    newProject: "Nouveau projet",
    aiStudio: "Studio IA",
    amazonView: "Vue Amazon",
    flipbook: "Feuilleter",
    cloudSynced: "Synchronisé Cloud",
    localIndexedDb: "IndexedDB local",
    cloudSyncedDesc: "Métadonnées synchronisées avec Supabase.",
    localIndexedDbDesc: "Cliquez pour configurer la synchro Cloud.",
    signOut: "Déconnexion / Changer",
    heroTitle: "Votre aventure d'édition commence ici",
    heroDesc: "Nettoyage des dessins, détection de doublons, maquettes 3D, générateurs d'activités et calcul des royalties KDP.",
    royaltySeoBtn: "Royalties & SEO",
    kpiProjects: "Projets",
    kpiApprovedPages: "Pages validées",
    kpiEstInterior: "Intérieur est. / Marge",
    kpiSpine: "Dos (est.)",
    proWorkflowTitle: "Flux de travail pro",
    proWorkflowDesc: "Appuyez sur Ctrl+K à tout moment pour accéder rapidement aux outils et projets.",
    openIllustrations: "Ouvrir les illustrations",
    spreadPreview: "Aperçu double page",
    newBookHeading: "Configuration du nouveau livre",
    settingsHeading: "Paramètres du livre, Modèles & Synchro Cloud",
    autoSaveHint: "Sauvegarde locale automatique. Cliquez sur Enregistrer pour synchroniser sur le Cloud.",
    startBlankBook: "Livre vierge",
    saveBook: "Enregistrer le livre",
    labelTitle: "Titre",
    labelSubtitle: "Sous-titre",
    labelAuthor: "Auteur",
    labelImprint: "Éditeur / Marque",
    labelTrim: "Format (Trim)",
    labelPaper: "Type de papier",
    labelFormat: "Reliure",
    labelSeries: "Série (optionnel)",
    labelVolume: "Vol. #",
    labelAiDisclosure: "Notes de divulgation IA (pour KDP)",
    authTagline: "Atelier d'édition pro • Contrôle qualité • Maquettes 3D",
    signIn: "Connexion",
    createAccount: "Créer un compte",
    resetPasswordTitle: "Réinitialiser le mot de passe",
    backToSignIn: "Retour à la connexion",
    creatorName: "Nom du créateur",
    email: "E-mail",
    password: "Mot de passe",
    forgotPassword: "Mot de passe oublié ?",
    pleaseWait: "Veuillez patienter...",
    createAccountBtn: "Créer le compte & vérifier",
    sendResetBtn: "Envoyer le lien",
    orContinueWith: "ou continuer avec",
    continueWithGoogle: "Continuer avec Google",
    continueWithGithub: "Continuer avec GitHub",
    resendEmail: "Renvoyer l'e-mail",
    exploreFeatures: "Découvrir les fonctionnalités & tarifs",
  },
  es: {
    navDashboard: "Panel",
    navProjects: "Mis proyectos",
    navNewBook: "Nuevo libro",
    navIllustrations: "Ilustraciones",
    navInteriorPdf: "PDF Interior",
    navCoverDesigner: "Portada",
    navQualityCheck: "Control calidad",
    navListingSeo: "Listado y Regalías",
    navDownloads: "Descargas",
    navSettings: "Ajustes",
    welcomeTitle: "Bienvenido a KDP Book Studio",
    welcomeSubtitle: "Revisa, limpia, previsualiza, calcula y exporta libros Amazon KDP listos para imprimir.",
    uploadPagesZip: "Subir Páginas / ZIP",
    newProject: "Nuevo proyecto",
    aiStudio: "Estudio IA",
    amazonView: "Vista Amazon",
    flipbook: "Libro virtual",
    cloudSynced: "Sincronizado",
    localIndexedDb: "IndexedDB local",
    cloudSyncedDesc: "Datos sincronizados con Supabase.",
    localIndexedDbDesc: "Haz clic para configurar la nube.",
    signOut: "Cerrar sesión / Cambiar",
    heroTitle: "Tu viaje editorial comienza aquí",
    heroDesc: "Limpieza de trazos, duplicados, maquetas 3D, generadores de actividades y cálculo de regalías KDP.",
    royaltySeoBtn: "Regalías y SEO",
    kpiProjects: "Proyectos",
    kpiApprovedPages: "Páginas aprobadas",
    kpiEstInterior: "Interior est. / Margen",
    kpiSpine: "Lomo (est.)",
    proWorkflowTitle: "Flujo de trabajo profesional",
    proWorkflowDesc: "Pulsa Ctrl+K en cualquier momento para saltar entre herramientas y proyectos.",
    openIllustrations: "Abrir ilustraciones",
    spreadPreview: "Vista doble página",
    newBookHeading: "Configuración del nuevo libro",
    settingsHeading: "Ajustes del libro, Plantillas y Nube",
    autoSaveHint: "Se guarda automáticamente en local. Pulsa Guardar Libro para sincronizar en la nube.",
    startBlankBook: "Libro en blanco",
    saveBook: "Guardar libro",
    labelTitle: "Título",
    labelSubtitle: "Subtítulo",
    labelAuthor: "Autor",
    labelImprint: "Sello / Editorial",
    labelTrim: "Tamaño",
    labelPaper: "Papel",
    labelFormat: "Formato",
    labelSeries: "Serie (opcional)",
    labelVolume: "Vol. #",
    labelAiDisclosure: "Notas de divulgación IA (para KDP)",
    authTagline: "Plataforma editorial pro • Control calidad • Maquetas 3D",
    signIn: "Iniciar sesión",
    createAccount: "Crear cuenta",
    resetPasswordTitle: "Restablecer contraseña",
    backToSignIn: "Volver a iniciar sesión",
    creatorName: "Nombre",
    email: "Correo electrónico",
    password: "Contraseña",
    forgotPassword: "¿Olvidaste tu contraseña?",
    pleaseWait: "Por favor espera...",
    createAccountBtn: "Crear cuenta y verificar",
    sendResetBtn: "Enviar enlace",
    orContinueWith: "o continuar con",
    continueWithGoogle: "Continuar con Google",
    continueWithGithub: "Continuar con GitHub",
    resendEmail: "Reenviar correo",
    exploreFeatures: "Ver funciones y precios",
  },
  de: {
    navDashboard: "Dashboard",
    navProjects: "Meine Projekte",
    navNewBook: "Neues Buch",
    navIllustrations: "Illustrationen",
    navInteriorPdf: "Innenteil PDF",
    navCoverDesigner: "Cover-Designer",
    navQualityCheck: "Qualitätsprüfung",
    navListingSeo: "Listing & Tantiemen",
    navDownloads: "Downloads",
    navSettings: "Einstellungen",
    welcomeTitle: "Willkommen bei KDP Book Studio",
    welcomeSubtitle: "Prüfe, bereinige, kalkuliere und exportiere druckfertige Amazon-KDP-Bücher.",
    uploadPagesZip: "Seiten / ZIP hochladen",
    newProject: "Neues Projekt",
    aiStudio: "KI-Studio",
    amazonView: "Amazon-Ansicht",
    flipbook: "Blätterbuch",
    cloudSynced: "Cloud synchron",
    localIndexedDb: "Lokales IndexedDB",
    cloudSyncedDesc: "Metadaten mit Supabase synchronisiert.",
    localIndexedDbDesc: "Klicken für Cloud-Einrichtung.",
    signOut: "Abmelden / Wechseln",
    heroTitle: "Deine Buchreise beginnt hier",
    heroDesc: "Linienbereinigung, Duplikatprüfung, 3D-Mockups, Rätsel-Generatoren und KDP-Tantiemenrechner.",
    royaltySeoBtn: "Tantiemen & SEO",
    kpiProjects: "Projekte",
    kpiApprovedPages: "Freigegebene Seiten",
    kpiEstInterior: "Innenteil / Bundsteg",
    kpiSpine: "Buchrücken (gesch.)",
    proWorkflowTitle: "Profi-Workflow",
    proWorkflowDesc: "Drücke jederzeit Ctrl+K für den Schnellzugriff auf Tools und Projekte.",
    openIllustrations: "Illustrationen öffnen",
    spreadPreview: "Doppelseiten-Vorschau",
    newBookHeading: "Neues Buch einrichten",
    settingsHeading: "Bucheinstellungen, Vorlagen & Cloud",
    autoSaveHint: "Lokal automatisch gespeichert. Klicke auf Buch speichern für sofortigen Cloud-Sync.",
    startBlankBook: "Leeres Buch",
    saveBook: "Buch speichern",
    labelTitle: "Titel",
    labelSubtitle: "Untertitel",
    labelAuthor: "Autor",
    labelImprint: "Verlag / Imprint",
    labelTrim: "Buchformat",
    labelPaper: "Papiersorte",
    labelFormat: "Bindung",
    labelSeries: "Serie (optional)",
    labelVolume: "Band #",
    labelAiDisclosure: "KI-Offenlegungshinweise (für KDP)",
    authTagline: "Profi-Verlagsstudio • Preflight • 3D-Mockups",
    signIn: "Anmelden",
    createAccount: "Konto erstellen",
    resetPasswordTitle: "Passwort zurücksetzen",
    backToSignIn: "Zurück zur Anmeldung",
    creatorName: "Name",
    email: "E-Mail",
    password: "Passwort",
    forgotPassword: "Passwort vergessen?",
    pleaseWait: "Bitte warten...",
    createAccountBtn: "Konto erstellen & bestätigen",
    sendResetBtn: "Link senden",
    orContinueWith: "oder weiter mit",
    continueWithGoogle: "Mit Google fortfahren",
    continueWithGithub: "Mit GitHub fortfahren",
    resendEmail: "E-Mail erneut senden",
    exploreFeatures: "Funktionen & Preise ansehen",
  },
};
