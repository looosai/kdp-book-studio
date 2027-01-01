"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Bell,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Cloud,
  CopyCheck,
  Download,
  Eraser,
  Eye,
  FileArchive,
  FileCheck2,
  FileJson,
  FileText,
  FlipHorizontal2,
  FolderKanban,
  Frame,
  Grid3X3,
  GripVertical,
  ImagePlus,
  Layers,
  LayoutDashboard,
  ListOrdered,
  LogOut,
  Menu,
  Moon,
  Paintbrush,
  Pipette,
  Plus,
  QrCode,
  Redo2,
  RotateCcw,
  Search,
  Settings,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Shuffle,
  SortAsc,
  Sparkles,
  Sun,
  Tag,
  Trash2,
  Undo2,
  Upload,
  Wand2,
  X,
  Zap,
} from "lucide-react";
import { ActivityStudioModal } from "./components/ActivityStudioModal";
import { AiStudioModal } from "./components/AiStudioModal";
import { AmazonPreviewModal } from "./components/AmazonPreviewModal";
import { APlusBannerModal } from "./components/APlusBannerModal";
import { BrandPresetsPanel } from "./components/BrandPresetsPanel";
import { BusinessSuitePanel } from "./components/BusinessSuitePanel";
import { CloudAssetsPanel } from "./components/CloudAssetsPanel";
import { CommandPalette, type PaletteAction } from "./components/CommandPalette";
import { Cover3DMockup } from "./components/Cover3DMockup";
import { CoverOverlayPreview } from "./components/CoverOverlayPreview";
import { CoverTouchUpModal } from "./components/CoverTouchUpModal";
import { DuplicateInspectorModal } from "./components/DuplicateInspectorModal";
import { ImageRepairModal } from "./components/ImageRepairModal";
import { LanguageSwitcher } from "./components/LanguageSwitcher";
import { LineArtCompareSlider } from "./components/LineArtCompareSlider";
import { ReadinessScoreCard } from "./components/ReadinessScoreCard";
import { SpreadPreview } from "./components/SpreadPreview";
import { TriageModal } from "./components/TriageModal";
import { AuthScreen } from "./components/views/AuthScreen";
import { DashboardView } from "./components/views/DashboardView";
import { ProjectsView } from "./components/views/ProjectsView";
import {
  getLocaleDir,
  loadSavedLocale,
  saveLocale,
  TRANSLATIONS,
  type Locale,
  type TranslationDict,
} from "./lib/i18n";
import { groupAnswerKeysAtBack } from "./lib/kdp-compliance";
import {
  applyBrandPresetToProject,
  createBrandPresetFromProject,
  loadBrandPresets,
  saveBrandPresets,
} from "./lib/brand-presets";
import {
  autoRepairBookAsset,
  autoRepairCoverAsset,
  buildProjectBundleBlob,
  extractDominantColorHex,
  fileToBookAsset,
  flipBookAssetHorizontal,
  generateMatchingBackCoverAsset,
  importAssetsFromZip,
  naturalCompare,
  parseProjectBundleFile,
} from "./lib/image-tools";
import {
  buildBackupZipBlob,
  buildInteriorPdfBytes,
  buildWrapCoverPdfBytes,
  triggerBlobDownload,
} from "./lib/pdf-exporter";
import {
  deleteProjectForUserFromDb,
  loadProjectsForUserFromDb,
  saveProjectForUserToDb,
} from "./lib/studio-db";
import {
  getVerifiedSupabaseUser,
  requestSupabasePasswordReset,
  resendSupabaseSignupEmail,
  signInWithSupabaseEmail,
  signInWithSupabaseOAuth,
  signOutSupabaseUser,
  signUpWithSupabaseEmail,
  type OAuthProvider,
  type StudioUser,
} from "./lib/studio-supabase-auth";
import {
  DEFAULT_CLEANUP,
  DEFAULT_COVER_TEXT,
  DEFAULT_CUSTOM_ISBN,
  DEFAULT_LAUNCH_CHECKLIST,
  DEFAULT_LISTING,
  DEFAULT_MATTER,
  DEFAULT_QR_SETTINGS,
  DEFAULT_TRANSFORM,
  analyzeCoverIssues,
  computeWrapDimensions,
  findDuplicatePairs,
  getComplexityLevel,
  getContrastTextColor,
  getCoverEffectiveDpi,
  getEffectiveDpi,
  normalizeProject,
  runKdpApprovalGate,
  runQualityChecks,
  TRIM_PRESETS,
  type BlankBackStyle,
  type BookAsset,
  type BookFormat,
  type BookProjectV2,
  type BorderFrameStyle,
  type BrandPreset,
  type CoverFitMode,
  type CoverPdfQuality,
  type ExportKind,
  type PaperStock,
  type SectionId,
} from "./lib/studio-types";
import {
  buildShareableProofHtmlBlob,
  checkCloudSyncReady,
  deleteProjectFromCloud,
  hydrateProjectImagesFromCloud,
  pullCloudProjects,
  pushProjectMetadataToCloud,
  syncProjectFullToCloud,
  uploadCloudAsset,
  type CloudSyncStatus,
} from "./lib/supabase-cloud-sync";
import { validateIsbn13 } from "./lib/qr-barcode";
import { createClient, isSupabaseConfigured } from "./lib/supabase/client";

type PendingExportAction =
  | { kind: "interior" }
  | { kind: "cover"; mode: "upload" | "proof" }
  | { kind: "zip" };

const NAV_ITEMS: {
  id: SectionId;
  labelKey: keyof TranslationDict;
  icon: typeof LayoutDashboard;
}[] = [
  { id: "dashboard", labelKey: "navDashboard", icon: LayoutDashboard },
  { id: "projects", labelKey: "navProjects", icon: FolderKanban },
  { id: "new-book", labelKey: "navNewBook", icon: Plus },
  { id: "illustrations", labelKey: "navIllustrations", icon: Layers },
  { id: "interior-pdf", labelKey: "navInteriorPdf", icon: FileText },
  { id: "cover-designer", labelKey: "navCoverDesigner", icon: BookOpen },
  { id: "quality-check", labelKey: "navQualityCheck", icon: ShieldCheck },
  { id: "listing-seo", labelKey: "navListingSeo", icon: Tag },
  { id: "downloads", labelKey: "navDownloads", icon: Download },
  { id: "settings", labelKey: "navSettings", icon: Settings },
];

function makeUniqueId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

function makeStarterProject(
  authorName: string,
  id = "proj-animals-v2",
  updatedAt = ""
): BookProjectV2 {
  return normalizeProject({
    id,
    title: "My First Cute Animal Colouring Book",
    subtitle: "40 Fun and Easy Pictures for Little Artists Ages 3-5",
    author: authorName || "Studio Author",
    ageRange: "Ages 3-5",
    language: "English",
    theme: "Cute animals",
    trimWidthIn: 8.5,
    trimHeightIn: 11,
    paperStock: "white",
    bleedIn: 0.125,
    includeBlankBacks: true,
    blankBackStyle: "plain",
    fullBleedArt: false,
    autoPadEvenPages: true,
    coverFitMode: "cover",
    spineOverrideIn: "",
    spineText: "My First Cute Animal Colouring Book",
    spineColorHex: "#0f172a",
    drawSpineText: false,
    showBarcodeGuide: true,
    frontTransform: { ...DEFAULT_TRANSFORM },
    backTransform: { ...DEFAULT_TRANSFORM },
    cleanup: { ...DEFAULT_CLEANUP },
    matter: { ...DEFAULT_MATTER },
    listing: { ...DEFAULT_LISTING },
    coverText: { ...DEFAULT_COVER_TEXT },
    customIsbn: { ...DEFAULT_CUSTOM_ISBN },
    qrSettings: { ...DEFAULT_QR_SETTINGS },
    launchChecklist: { ...DEFAULT_LAUNCH_CHECKLIST },
    priceScenarios: [],
    seriesName: "",
    volumeNumber: 1,
    aiDisclosureNotes: "External AI-generated coloring pages reviewed manually.",
    status: "Needs Review",
    updatedAt,
    pages: [],
    frontCover: null,
    backCover: null,
    templateOverlayDataUrl: null,
    exports: [],
  });
}

export default function KdpBookStudioPage() {
  const [authReady, setAuthReady] = useState(false);
  const [currentUser, setCurrentUser] = useState<StudioUser | null>(null);
  const [authMode, setAuthMode] = useState<"login" | "register" | "forgot">("login");
  const [authName, setAuthName] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [authInfo, setAuthInfo] = useState<string | null>(null);
  const [pendingVerifyEmail, setPendingVerifyEmail] = useState<string | null>(
    null
  );
  const [authBusy, setAuthBusy] = useState(false);

  const [section, setSection] = useState<SectionId>("dashboard");
  const [projects, setProjects] = useState<BookProjectV2[]>(() => [
    makeStarterProject("Studio Author", "proj-animals-v2", ""),
  ]);
  const [activeId, setActiveId] = useState<string>("proj-animals-v2");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dropTargetIndex, setDropTargetIndex] = useState<number | null>(null);
  const [isDropzoneActive, setIsDropzoneActive] = useState(false);
  const [highlightPage, setHighlightPage] = useState<number | null>(null);
  const [showOverlay, setShowOverlay] = useState(true);
  const [imagesOnlyInterior, setImagesOnlyInterior] = useState(true);
  const [showSpreadPreview, setShowSpreadPreview] = useState(false);
  const [triageStartIndex, setTriageStartIndex] = useState<number | null>(null);
  const [showDuplicateModal, setShowDuplicateModal] = useState(false);
  const [showAPlusModal, setShowAPlusModal] = useState(false);
  const [showActivityModal, setShowActivityModal] = useState(false);
  const [showAiModal, setShowAiModal] = useState(false);
  const [showAmazonModal, setShowAmazonModal] = useState(false);
  const [repairAsset, setRepairAsset] = useState<BookAsset | null>(null);
  const [coverTouchUpTarget, setCoverTouchUpTarget] = useState<
    "front" | "back" | null
  >(null);
  const [showCoverGuides, setShowCoverGuides] = useState(true);
  const [showPalette, setShowPalette] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [locale, setLocale] = useState<Locale>("en");
  const exportAbortRef = useRef<AbortController | null>(null);

  const t = TRANSLATIONS[locale];
  const dir = getLocaleDir(locale);

  function handleChangeLocale(next: Locale) {
    setLocale(next);
    saveLocale(next);
    if (typeof document !== "undefined") {
      // Keep document LTR so English-only previews/modals/code never flip punctuation;
      // translated shell sections apply dir="rtl" explicitly!
      document.documentElement.dir = "ltr";
      document.documentElement.lang = next;
    }
  }
  const [undoStack, setUndoStack] = useState<BookProjectV2[]>([]);
  const [redoStack, setRedoStack] = useState<BookProjectV2[]>([]);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [showProjectSwitcher, setShowProjectSwitcher] = useState(false);
  const [showAccountMenu, setShowAccountMenu] = useState(false);
  const [pendingExport, setPendingExport] = useState<PendingExportAction | null>(
    null
  );
  const [acknowledgeWarnings, setAcknowledgeWarnings] = useState(false);
  const [busyLabel, setBusyLabel] = useState("");
  const [exportProgress, setExportProgress] = useState<number>(0);
  const [canCancelExport, setCanCancelExport] = useState(false);
  const [normalizeBorderStyle, setNormalizeBorderStyle] =
    useState<Exclude<BorderFrameStyle, "none">>("thin");
  const [autoCenterArtwork, setAutoCenterArtwork] = useState(true);
  const [boldKidsLines, setBoldKidsLines] = useState(false);
  const [pageFilter, setPageFilter] = useState<
    "all" | "approved" | "skipped" | "flagged" | "duplicates"
  >("all");
  const [compactGrid, setCompactGrid] = useState(false);
  const [banner, setBanner] = useState<{
    tone: "ok" | "warn";
    text: string;
  } | null>(null);
  const [presets, setPresets] = useState<BrandPreset[]>([]);
  const [cloudStatus, setCloudStatus] = useState<CloudSyncStatus>({
    available: false,
    message: "Checking cloud sync...",
  });

  const pageInputRef = useRef<HTMLInputElement | null>(null);
  const importBundleInputRef = useRef<HTMLInputElement | null>(null);
  const switcherRef = useRef<HTMLDivElement | null>(null);
  const accountMenuRef = useRef<HTMLDivElement | null>(null);
  const loadedUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    let active = true;
    // Catch Supabase implicit-flow recovery links landing on /#access_token=...&type=recovery
    if (window.location.hash.includes("type=recovery")) {
      window.location.replace(`/reset-password${window.location.hash}`);
      return () => {
        active = false;
      };
    }
    const params = new URLSearchParams(window.location.search);
    const urlAuthError = params.get("authError");
    const configured = isSupabaseConfigured();

    Promise.resolve().then(() => {
      if (!active) return;
      setPresets(loadBrandPresets());
      const saved = loadSavedLocale();
      setLocale(saved);
      document.documentElement.dir = "ltr";
      document.documentElement.lang = saved;
    });

    if (!configured) {
      Promise.resolve().then(() => {
        if (!active) return;
        setAuthError(
          "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to .env.local and restart the dev server."
        );
        setAuthReady(true);
      });
      return () => {
        active = false;
      };
    }

    getVerifiedSupabaseUser()
      .then((user) => {
        if (!active) return;
        if (urlAuthError === "verification_failed") {
          setAuthError(
            "Email verification link expired or was invalid. Request a new email below."
          );
        } else if (urlAuthError === "missing_config") {
          setAuthError(
            "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to .env.local and restart the dev server."
          );
        }
        setCurrentUser(user);
        setAuthReady(true);
      })
      .catch(() => {
        if (!active) return;
        setCurrentUser(null);
        setAuthReady(true);
      });

    const supabase = createClient();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") {
        window.location.replace("/reset-password");
        return;
      }
      const user = session?.user;
      if (!active) return;
      const provider =
        typeof user?.app_metadata?.provider === "string"
          ? user.app_metadata.provider
          : "email";
      const verified = Boolean(user && (user.email_confirmed_at || provider !== "email"));
      if (user && verified) {
        const metaName =
          typeof user.user_metadata?.full_name === "string"
            ? user.user_metadata.full_name
            : typeof user.user_metadata?.name === "string"
              ? user.user_metadata.name
              : "";
        const nextUser: StudioUser = {
          id: user.id,
          name: metaName.trim() || user.email?.split("@")[0] || "Creator",
          email: user.email ?? "",
          emailConfirmedAt: user.email_confirmed_at ?? null,
        };
        setCurrentUser((prev) =>
          prev && prev.id === nextUser.id && prev.email === nextUser.email
            ? prev
            : nextUser
        );
        setPendingVerifyEmail(null);
        setAuthInfo(null);
        setAuthError(null);
      } else {
        loadedUserIdRef.current = null;
        setCurrentUser(null);
      }
      setAuthReady(true);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const currentUserId = currentUser?.id ?? null;
  const currentUserName = currentUser?.name ?? "Creator";

  useEffect(() => {
    if (!currentUserId) return;
    // Only load workspace & navigate once per sign-in (never on browser tab refocus / token refresh!)
    if (loadedUserIdRef.current === currentUserId) return;
    loadedUserIdRef.current = currentUserId;

    const now = new Date().toISOString();
    let cancelled = false;

    async function loadUserWorkspace() {
      const localRows = await loadProjectsForUserFromDb(currentUserId!);
      const status = await checkCloudSyncReady();
      if (cancelled) return;
      setCloudStatus(status);

      let merged = [...localRows];
      if (status.available) {
        const cloudRows = await pullCloudProjects(currentUserId!);
        if (cancelled) return;
        const localById = new Map(localRows.map((p) => [p.id, p]));
        for (const cp of cloudRows) {
          const existing = localById.get(cp.id);
          // Pull cloud project if missing locally, or newer & has cloud image references
          const cloudHasImages =
            cp.pages.some((p) => Boolean(p.storagePath)) ||
            Boolean(cp.frontCover?.storagePath) ||
            Boolean(cp.backCover?.storagePath);
          if (!existing || (cp.updatedAt > existing.updatedAt && cloudHasImages)) {
            const hydrated = await hydrateProjectImagesFromCloud(cp);
            if (cancelled) return;
            localById.set(hydrated.id, hydrated);
            void saveProjectForUserToDb(currentUserId!, hydrated);
          }
        }
        merged = Array.from(localById.values()).sort((a, b) =>
          (b.updatedAt || "").localeCompare(a.updatedAt || "")
        );
      }

      if (merged.length > 0) {
        setProjects(merged);
        setActiveId(merged[0].id);
      } else {
        const starter = makeStarterProject(
          currentUserName,
          `proj-${currentUserId}`,
          now
        );
        setProjects([starter]);
        setActiveId(starter.id);
        void saveProjectForUserToDb(currentUserId!, starter);
      }
      setSelectedIds([]);
      // Only default to dashboard if user isn't already working on another section
      setSection((prev) => prev || "dashboard");
    }

    void loadUserWorkspace();

    return () => {
      cancelled = true;
    };
  }, [currentUserId, currentUserName]);

  useEffect(() => {
    if (!showProjectSwitcher && !showAccountMenu) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setShowProjectSwitcher(false);
        setShowAccountMenu(false);
      }
    }
    function onPointerDown(e: MouseEvent) {
      const target = e.target as Node;
      if (switcherRef.current && !switcherRef.current.contains(target)) {
        setShowProjectSwitcher(false);
      }
      if (accountMenuRef.current && !accountMenuRef.current.contains(target)) {
        setShowAccountMenu(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onPointerDown);
    };
  }, [showProjectSwitcher, showAccountMenu]);

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setAuthInfo(null);
    setAuthBusy(true);
    try {
      if (authMode === "forgot") {
        if (!authEmail.trim()) {
          setAuthError("Enter your email address first.");
          return;
        }
        const res = await requestSupabasePasswordReset(authEmail);
        if (!res.ok) {
          setAuthError(res.error);
          return;
        }
        setAuthInfo(
          `Password reset link sent to ${authEmail.trim().toLowerCase()}. Check your inbox (and spam folder).`
        );
        return;
      }
      if (authMode === "register") {
        const res = await signUpWithSupabaseEmail({
          name: authName,
          email: authEmail,
          password: authPassword,
        });
        if (!res.ok) {
          setAuthError(res.error);
          return;
        }
        if (res.needsConfirmation || !res.user) {
          const normalized = authEmail.trim().toLowerCase();
          setPendingVerifyEmail(normalized);
          setAuthInfo(
            `Verification email sent to ${normalized}. Click the confirmation link in your inbox, then sign in.`
          );
          setAuthPassword("");
          return;
        }
        setCurrentUser(res.user);
        setAuthPassword("");
        setBanner({ tone: "ok", text: `Signed in as ${res.user.name}.` });
      } else {
        const res = await signInWithSupabaseEmail({
          email: authEmail,
          password: authPassword,
        });
        if (!res.ok) {
          setAuthError(res.error);
          return;
        }
        setCurrentUser(res.user);
        setAuthPassword("");
        setPendingVerifyEmail(null);
        setBanner({ tone: "ok", text: `Signed in as ${res.user.name}.` });
      }
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleResendVerification() {
    const targetEmail = (pendingVerifyEmail || authEmail).trim().toLowerCase();
    if (!targetEmail) {
      setAuthError("Enter your email address first.");
      return;
    }
    setAuthError(null);
    setAuthBusy(true);
    try {
      const res = await resendSupabaseSignupEmail(targetEmail);
      if (!res.ok) {
        setAuthError(res.error);
        return;
      }
      setPendingVerifyEmail(targetEmail);
      setAuthInfo(`Resent confirmation email to ${targetEmail}.`);
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleSignOut() {
    await signOutSupabaseUser();
    setCurrentUser(null);
    setShowAccountMenu(false);
    setShowProjectSwitcher(false);
    setSelectedIds([]);
    setBanner(null);
  }

  async function handleOAuthSignIn(provider: OAuthProvider) {
    setAuthError(null);
    setAuthInfo(null);
    setAuthBusy(true);
    try {
      const res = await signInWithSupabaseOAuth(provider);
      if (!res.ok) {
        setAuthError(res.error);
        setAuthBusy(false);
      }
    } catch {
      setAuthError(`Could not start ${provider} sign-in.`);
      setAuthBusy(false);
    }
  }

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeId) || projects[0],
    [projects, activeId]
  );

  function updateProjectForId(
    projectId: string,
    updater: (prev: BookProjectV2) => BookProjectV2,
    recordHistory = true
  ) {
    const ownerId = currentUser?.id;
    setProjects((prev) =>
      prev.map((row) => {
        if (row.id !== projectId) return row;
        if (recordHistory && projectId === activeId) {
          setUndoStack((hist) => [...hist.slice(-19), row]);
          setRedoStack([]);
        }
        const next = { ...updater(row), updatedAt: new Date().toISOString() };
        if (ownerId) {
          void saveProjectForUserToDb(ownerId, next);
          if (cloudStatus.available) {
            void pushProjectMetadataToCloud(ownerId, next);
          }
        }
        return next;
      })
    );
  }

  function handleUndo() {
    if (undoStack.length === 0) return;
    const prevSnapshot = undoStack[undoStack.length - 1];
    const currentSnapshot = activeProject;
    setUndoStack((s) => s.slice(0, -1));
    setRedoStack((s) => [...s.slice(-19), currentSnapshot]);
    updateProjectForId(currentSnapshot.id, () => prevSnapshot, false);
    setBanner({ tone: "ok", text: "Undid last change." });
  }

  function handleRedo() {
    if (redoStack.length === 0) return;
    const nextSnapshot = redoStack[redoStack.length - 1];
    const currentSnapshot = activeProject;
    setRedoStack((s) => s.slice(0, -1));
    setUndoStack((s) => [...s.slice(-19), currentSnapshot]);
    updateProjectForId(currentSnapshot.id, () => nextSnapshot, false);
    setBanner({ tone: "ok", text: "Redid change." });
  }

  useEffect(() => {
    function onGlobalUndoRedo(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const isEditable =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);
      if (isEditable) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setShowPalette((prev) => !prev);
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        if (e.shiftKey) {
          e.preventDefault();
          handleRedo();
        } else {
          e.preventDefault();
          handleUndo();
        }
      }
    }
    window.addEventListener("keydown", onGlobalUndoRedo);
    return () => window.removeEventListener("keydown", onGlobalUndoRedo);
  });

  function updateProject(updater: (prev: BookProjectV2) => BookProjectV2) {
    updateProjectForId(activeProject.id, updater);
  }

  function activateProject(nextId: string) {
    setActiveId(nextId);
    setSelectedIds([]);
    setUndoStack([]);
    setRedoStack([]);
    setHighlightPage(null);
    setRepairAsset(null);
    setCoverTouchUpTarget(null);
    setPageFilter("all");
  }

  function createNewProject() {
    if (!currentUser) return;
    const id = makeUniqueId("proj");
    const nextTitle = `New Book ${projects.length + 1}`;
    const item: BookProjectV2 = normalizeProject({
      ...makeStarterProject(currentUser.name, id, new Date().toISOString()),
      title: nextTitle,
      subtitle: "",
      spineText: nextTitle,
      pages: [],
      frontCover: null,
      backCover: null,
      templateOverlayDataUrl: null,
      exports: [],
      priceScenarios: [],
      listing: {
        ...DEFAULT_LISTING,
        keywords: ["", "", "", "", "", "", ""],
        descriptionHtml: "",
      },
      launchChecklist: { ...DEFAULT_LAUNCH_CHECKLIST },
      status: "Draft",
    });
    setProjects((prev) => [item, ...prev]);
    activateProject(id);
    void saveProjectForUserToDb(currentUser.id, item);
    if (cloudStatus.available) {
      void pushProjectMetadataToCloud(currentUser.id, item);
    }
    setSection("new-book");
    setBanner({
      tone: "ok",
      text: `Created blank book "${nextTitle}". Your previous book is safely saved in My Projects.`,
    });
  }

  function handleNavigateSection(nextSection: SectionId) {
    if (nextSection === "new-book") {
      const isAlreadyBlankDraft =
        activeProject.status === "Draft" &&
        activeProject.pages.length === 0 &&
        !activeProject.frontCover &&
        !activeProject.backCover;
      if (!isAlreadyBlankDraft) {
        createNewProject();
        return;
      }
    }
    setSection(nextSection);
  }

  function duplicateProject(source: BookProjectV2) {
    if (!currentUser) return;
    const id = makeUniqueId("proj");
    const copy: BookProjectV2 = {
      ...source,
      id,
      title: `${source.title} (Copy)`,
      updatedAt: new Date().toISOString(),
      pages: source.pages.map((p) => ({
        ...p,
        id: makeUniqueId(p.id),
      })),
    };
    setProjects((prev) => [copy, ...prev]);
    activateProject(id);
    void saveProjectForUserToDb(currentUser.id, copy);
    if (cloudStatus.available) {
      void pushProjectMetadataToCloud(currentUser.id, copy);
    }
  }

  function cloneAsNextVolume(source: BookProjectV2) {
    if (!currentUser) return;
    const id = makeUniqueId("proj");
    const nextVol = (source.volumeNumber || 1) + 1;
    const series = source.seriesName || source.title.replace(/\s+Vol\.?\s*\d+$/i, "");
    const nextBook: BookProjectV2 = normalizeProject({
      ...source,
      id,
      seriesName: series,
      volumeNumber: nextVol,
      title: `${series} — Vol. ${nextVol}`,
      spineText: `${series} Vol. ${nextVol}`,
      pages: [],
      exports: [],
      launchChecklist: { ...DEFAULT_LAUNCH_CHECKLIST },
      status: "Draft",
      updatedAt: new Date().toISOString(),
    });
    setProjects((prev) => [nextBook, ...prev]);
    activateProject(id);
    void saveProjectForUserToDb(currentUser.id, nextBook);
    if (cloudStatus.available) {
      void pushProjectMetadataToCloud(currentUser.id, nextBook);
    }
    setSection("new-book");
    setBanner({
      tone: "ok",
      text: `Created "${nextBook.title}" carrying over your branding, trim, cleanup & cover settings.`,
    });
  }

  function handleGroupAnswerKeys() {
    updateProject((prev) => {
      const { reordered, movedCount } = groupAnswerKeysAtBack(prev.pages);
      setBanner({
        tone: "ok",
        text:
          movedCount > 0
            ? `Grouped ${movedCount} answer key / solution page(s) at the back of the book.`
            : "No answer key or solution pages found to move.",
      });
      return { ...prev, pages: reordered };
    });
  }

  function removeProject(id: string) {
    if (!currentUser) return;
    if (projects.length <= 1) {
      setBanner({ tone: "warn", text: "Keep at least one project." });
      return;
    }
    const next = projects.filter((p) => p.id !== id);
    setProjects(next);
    if (activeId === id) activateProject(next[0].id);
    void deleteProjectForUserFromDb(currentUser.id, id);
    if (cloudStatus.available) {
      void deleteProjectFromCloud(currentUser.id, id);
    }
  }

  async function handleUploadPages(files: FileList | null) {
    if (!files || files.length === 0) return;
    const targetId = activeProject.id;
    const sorted = Array.from(files).sort((a, b) =>
      naturalCompare(a.name, b.name)
    );
    setBusyLabel("Analyzing & importing illustrations...");
    setExportProgress(10);
    const added: BookAsset[] = [];
    try {
      for (let i = 0; i < sorted.length; i += 1) {
        const f = sorted[i];
        setExportProgress(Math.round(((i + 1) / sorted.length) * 100));
        if (f.name.toLowerCase().endsWith(".zip")) {
          const unzipped = await importAssetsFromZip(f);
          added.push(...unzipped);
        } else {
          const asset = await fileToBookAsset(f);
          if (asset) added.push(asset);
        }
      }
      if (added.length === 0) {
        setBanner({
          tone: "warn",
          text: "Only PNG, JPG, or ZIP archives of images are supported.",
        });
        return;
      }
      updateProjectForId(targetId, (prev) => ({
        ...prev,
        pages: [...prev.pages, ...added],
      }));
      setBanner({
        tone: "ok",
        text: `Imported ${added.length} illustration(s) with perceptual duplicate & safe-margin scan.`,
      });
    } finally {
      setBusyLabel("");
      setExportProgress(0);
    }
  }

  function reorderPages(fromIdx: number, toIdx: number) {
    if (fromIdx === toIdx) return;
    const targetId = activeProject.id;
    updateProjectForId(targetId, (prev) => {
      const next = [...prev.pages];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return { ...prev, pages: next };
    });
  }

  function setPageApproved(pageId: string, approved: boolean) {
    const targetId = activeProject.id;
    updateProjectForId(targetId, (prev) => ({
      ...prev,
      pages: prev.pages.map((p) => (p.id === pageId ? { ...p, approved } : p)),
    }));
  }

  function togglePageApproval(pageId: string) {
    const targetId = activeProject.id;
    updateProjectForId(targetId, (prev) => ({
      ...prev,
      pages: prev.pages.map((p) =>
        p.id === pageId ? { ...p, approved: !p.approved } : p
      ),
    }));
  }

  function removePageById(pageId: string) {
    const targetId = activeProject.id;
    updateProjectForId(targetId, (prev) => ({
      ...prev,
      pages: prev.pages.filter((p) => p.id !== pageId),
    }));
  }

  function replacePageAsset(pageId: string, nextAsset: BookAsset) {
    const targetId = activeProject.id;
    updateProjectForId(targetId, (prev) => ({
      ...prev,
      pages: prev.pages.map((p) => (p.id === pageId ? nextAsset : p)),
    }));
  }

  async function handleAutoFixFlaggedImages() {
    const targetProject = activeProject;
    const reqW = Math.round(targetProject.trimWidthIn * 300);
    const reqH = Math.round(targetProject.trimHeightIn * 300);
    const targets = targetProject.pages;
    if (targets.length === 0) return;

    setBusyLabel("Repairing all illustrations...");
    setExportProgress(5);
    const repairedMap = new Map<string, BookAsset>();
    try {
      for (let i = 0; i < targets.length; i += 1) {
        const asset = targets[i];
        setBusyLabel(`Auto-fixing page ${i + 1} of ${targets.length}...`);
        setExportProgress(Math.round(((i + 1) / targets.length) * 100));
        const fixed = await autoRepairBookAsset(asset, {
          targetWidthPx: reqW,
          targetHeightPx: reqH,
          cleanGrayBackground: true,
          removeCornerMark: true,
          // Keep existing page frame size uniform; use Normalize Borders to strip & resize frames
          addSafeMargin: false,
          upscaleIfLowRes: true,
          thickenLines: boldKidsLines,
        });
        repairedMap.set(asset.id, fixed);
      }
      updateProjectForId(targetProject.id, (prev) => ({
        ...prev,
        pages: prev.pages.map((p) => repairedMap.get(p.id) || p),
      }));
      setBanner({
        tone: "ok",
        text: `Auto-fixed all ${repairedMap.size} illustration(s) (cleaned gray tint, corner marks, low-res upscale${
          boldKidsLines ? ", thickened outlines" : ""
        }). Use Normalize Borders to equalize frame sizes. Press Ctrl+Z to undo.`,
      });
    } finally {
      setBusyLabel("");
      setExportProgress(0);
    }
  }

  async function handleNormalizeAllBorders() {
    const targetProject = activeProject;
    if (targetProject.pages.length === 0) return;

    const reqW = Math.round(targetProject.trimWidthIn * 300);
    const reqH = Math.round(targetProject.trimHeightIn * 300);
    const chosenStyle = normalizeBorderStyle;

    setBusyLabel("Normalizing page borders...");
    setExportProgress(5);
    const repairedMap = new Map<string, BookAsset>();
    try {
      for (let i = 0; i < targetProject.pages.length; i += 1) {
        const asset = targetProject.pages[i];
        setBusyLabel(`Normalizing border ${i + 1} of ${targetProject.pages.length}...`);
        setExportProgress(Math.round(((i + 1) / targetProject.pages.length) * 100));
        const fixed = await autoRepairBookAsset(asset, {
          targetWidthPx: reqW,
          targetHeightPx: reqH,
          cleanGrayBackground: true,
          removeCornerMark: true,
          addSafeMargin: true,
          upscaleIfLowRes: true,
          stripOuterBorder: true,
          trimInnerWhitespace: autoCenterArtwork,
          normalizeToTargetFrame: true,
          uniformBorderStyle: chosenStyle,
        });
        repairedMap.set(asset.id, fixed);
      }
      updateProjectForId(targetProject.id, (prev) => ({
        ...prev,
        pages: prev.pages.map((p) => repairedMap.get(p.id) || p),
        cleanup: {
          ...prev.cleanup,
          // Prevent double borders on PDF export since uniform frames are now baked identically
          borderStyle: "none",
        },
      }));
      setBanner({
        tone: "ok",
        text: `Normalized borders across ${repairedMap.size} illustration(s) with one uniform "${chosenStyle}" frame at ${reqW}×${reqH}px (export border set to None to avoid double frames). Press Ctrl+Z to undo.`,
      });
    } finally {
      setBusyLabel("");
      setExportProgress(0);
    }
  }

  function sortPagesNaturally() {
    updateProject((prev) => ({
      ...prev,
      pages: [...prev.pages].sort((a, b) => naturalCompare(a.name, b.name)),
    }));
    setBanner({ tone: "ok", text: "Sorted illustrations naturally by filename." });
  }

  function sortPagesByComplexity() {
    updateProject((prev) => ({
      ...prev,
      pages: [...prev.pages].sort(
        (a, b) => (a.marginScan?.inkDensity ?? 0.5) - (b.marginScan?.inkDensity ?? 0.5)
      ),
    }));
    setBanner({
      tone: "ok",
      text: "Sorted illustrations from Simple → Detailed (press Ctrl+Z to undo).",
    });
  }

  async function handleFlipPageHorizontal(asset: BookAsset) {
    setBusyLabel(`Flipping ${asset.name}...`);
    try {
      const flipped = await flipBookAssetHorizontal(asset);
      replacePageAsset(asset.id, flipped);
      setBanner({
        tone: "ok",
        text: `Flipped "${asset.name}" horizontally. Press Ctrl+Z to undo.`,
      });
    } finally {
      setBusyLabel("");
    }
  }

  function reversePagesOrder() {
    updateProject((prev) => ({
      ...prev,
      pages: [...prev.pages].reverse(),
    }));
    setBanner({ tone: "ok", text: "Reversed illustration page order." });
  }

  function shufflePagesOrder() {
    updateProject((prev) => {
      const next = [...prev.pages];
      for (let i = next.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [next[i], next[j]] = [next[j], next[i]];
      }
      return { ...prev, pages: next };
    });
    setBanner({ tone: "ok", text: "Shuffled illustration order (press Ctrl+Z to undo)." });
  }

  function handleAutoSkipExactDuplicates() {
    const seen = new Set<string>();
    let skipped = 0;
    updateProject((prev) => ({
      ...prev,
      pages: prev.pages.map((p) => {
        if (!p.approved) return p;
        if (seen.has(p.hash)) {
          skipped += 1;
          return { ...p, approved: false };
        }
        seen.add(p.hash);
        return p;
      }),
    }));
    setBanner({
      tone: "ok",
      text: skipped > 0 ? `Auto-skipped ${skipped} exact duplicate page(s).` : "No exact duplicates to skip.",
    });
  }

  async function handleAutoFixAll() {
    const fixes: string[] = [];
    const seen = new Set<string>();
    let dupSkipped = 0;
    let spineHex = activeProject.spineColorHex;

    if (activeProject.frontCover || activeProject.backCover) {
      spineHex = await extractDominantColorHex(
        activeProject.frontCover?.dataUrl || activeProject.backCover!.dataUrl
      );
      fixes.push("matched spine color");
    }

    updateProject((prev) => {
      const nextPages = prev.pages.map((p) => {
        if (!p.approved) return p;
        if (seen.has(p.hash)) {
          dupSkipped += 1;
          return { ...p, approved: false };
        }
        seen.add(p.hash);
        return p;
      });
      if (dupSkipped > 0) fixes.push(`skipped ${dupSkipped} exact duplicate(s)`);
      if (!prev.autoPadEvenPages) fixes.push("enabled even-page auto-pad");
      const nextDisclosure = prev.aiDisclosureNotes.trim()
        ? prev.aiDisclosureNotes
        : "Illustrations created externally with AI assistance and manually reviewed for print quality.";
      if (!prev.aiDisclosureNotes.trim()) fixes.push("added default AI disclosure");
      if (!prev.cleanup.enabled) fixes.push("enabled line-art cleanup");
      if (!prev.cleanup.removeCornerWatermark) fixes.push("enabled corner AI-mark cleaner");

      return {
        ...prev,
        pages: nextPages,
        autoPadEvenPages: true,
        spineColorHex: spineHex,
        aiDisclosureNotes: nextDisclosure,
        cleanup: {
          ...prev.cleanup,
          enabled: true,
          removeCornerWatermark: true,
        },
      };
    });

    setBanner({
      tone: "ok",
      text: `Auto-Fix complete: ${fixes.join(", ")}.`,
    });
  }

  async function handleExportProjectBundle() {
    const blob = buildProjectBundleBlob(activeProject);
    const slug =
      activeProject.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "book";
    const filename = `${slug}.kdpstudio.json`;
    triggerBlobDownload(blob, filename);
    setBanner({ tone: "ok", text: `Exported portable project bundle: ${filename}` });
  }

  async function handleImportProjectBundle(file: File | null) {
    if (!file || !currentUser) return;
    try {
      const imported = await parseProjectBundleFile(file);
      setProjects((prev) => [imported, ...prev]);
      setActiveId(imported.id);
      void saveProjectForUserToDb(currentUser.id, imported);
      if (cloudStatus.available) {
        void pushProjectMetadataToCloud(currentUser.id, imported);
      }
      setBanner({
        tone: "ok",
        text: `Imported project "${imported.title}" (${imported.pages.length} pages).`,
      });
    } catch (err) {
      setBanner({
        tone: "warn",
        text: err instanceof Error ? err.message : "Could not import project JSON.",
      });
    }
  }

  function bulkSetApproved(approved: boolean) {
    if (selectedIds.length === 0) return;
    const targetId = activeProject.id;
    updateProjectForId(targetId, (prev) => ({
      ...prev,
      pages: prev.pages.map((p) =>
        selectedIds.includes(p.id) ? { ...p, approved } : p
      ),
    }));
    setSelectedIds([]);
  }

  function bulkRemoveSelected() {
    if (selectedIds.length === 0) return;
    const targetId = activeProject.id;
    updateProjectForId(targetId, (prev) => ({
      ...prev,
      pages: prev.pages.filter((p) => !selectedIds.includes(p.id)),
    }));
    setSelectedIds([]);
  }

  function recordExport(
    projectId: string,
    filename: string,
    kind: ExportKind,
    pagesCount: number
  ) {
    const rec = {
      id: `exp-${Date.now()}`,
      filename,
      kind,
      pages: pagesCount,
      createdAt: new Date().toLocaleTimeString(),
    };
    updateProjectForId(projectId, (prev) => ({
      ...prev,
      exports: [rec, ...prev.exports],
    }));
  }

  async function handleExportInterior() {
    const targetProject = activeProject;
    const controller = new AbortController();
    exportAbortRef.current = controller;
    setCanCancelExport(true);
    setBusyLabel("Building interior PDF...");
    setExportProgress(5);
    try {
      const { bytes, pageCount } = await buildInteriorPdfBytes(targetProject, {
        imagesOnly: imagesOnlyInterior,
        signal: controller.signal,
        onProgress: (done, total, label) => {
          setBusyLabel(label);
          setExportProgress(Math.round((done / Math.max(1, total)) * 100));
        },
      });
      const filename = "kdp-interior-print.pdf";
      const copy = new Uint8Array(bytes.byteLength);
      copy.set(bytes);
      triggerBlobDownload(new Blob([copy], { type: "application/pdf" }), filename);
      recordExport(targetProject.id, filename, "Interior PDF", pageCount);
      setBanner({
        tone: "ok",
        text: `Exported ${filename} (${pageCount} pages, images-only: ${imagesOnlyInterior ? "ON" : "OFF"}).`,
      });
    } catch (err) {
      setBanner({
        tone: "warn",
        text:
          err instanceof Error ? err.message : "Interior PDF export failed.",
      });
    } finally {
      exportAbortRef.current = null;
      setCanCancelExport(false);
      setBusyLabel("");
      setExportProgress(0);
    }
  }

  async function handleExportCover(mode: "upload" | "proof") {
    const targetProject = activeProject;
    setBusyLabel("Building wrap cover...");
    setExportProgress(10);
    try {
      const bytes = await buildWrapCoverPdfBytes(
        targetProject,
        mode,
        (done, total, label) => {
          setBusyLabel(label);
          setExportProgress(Math.round((done / Math.max(1, total)) * 100));
        }
      );
      const filename =
        mode === "upload"
          ? "kdp-full-wrap-cover.pdf"
          : "kdp-cover-proof-guides.pdf";
      const copy = new Uint8Array(bytes.byteLength);
      copy.set(bytes);
      triggerBlobDownload(new Blob([copy], { type: "application/pdf" }), filename);
      recordExport(
        targetProject.id,
        filename,
        mode === "upload" ? "Cover Upload PDF" : "Cover Proof PDF",
        1
      );
      const sizeMb = (bytes.byteLength / (1024 * 1024)).toFixed(2);
      const qLabel =
        (targetProject.coverPdfQuality || "jpeg92") === "png"
          ? "Lossless PNG"
          : "JPEG 92%";
      setBanner({
        tone: "ok",
        text: `Exported ${filename} (${sizeMb} MB • ${qLabel}).`,
      });
    } catch (err) {
      setBanner({
        tone: "warn",
        text: err instanceof Error ? err.message : "Cover export failed.",
      });
    } finally {
      setBusyLabel("");
      setExportProgress(0);
    }
  }

  async function handleExportZip() {
    const targetProject = activeProject;
    setBusyLabel("Building backup ZIP...");
    setExportProgress(10);
    try {
      const blob = await buildBackupZipBlob(
        targetProject,
        (done, total, label) => {
          setBusyLabel(label);
          setExportProgress(Math.round((done / Math.max(1, total)) * 100));
        }
      );
      const filename = "kdp-project-backup.zip";
      triggerBlobDownload(blob, filename);
      recordExport(
        targetProject.id,
        filename,
        "Backup ZIP",
        targetProject.pages.length
      );
      setBanner({
        tone: "ok",
        text: `Downloaded ${filename} (includes manifest.json, listing-seo.json & kdp-upload-sheet.txt).`,
      });
    } catch (err) {
      setBanner({
        tone: "warn",
        text: err instanceof Error ? err.message : "ZIP backup failed.",
      });
    } finally {
      setBusyLabel("");
      setExportProgress(0);
    }
  }

  async function handleAutoSpineColor() {
    const src = activeProject.frontCover?.dataUrl || activeProject.backCover?.dataUrl;
    if (!src) {
      setBanner({
        tone: "warn",
        text: "Upload a front or back cover first to sample its spine color.",
      });
      return;
    }
    const hex = await extractDominantColorHex(src);
    updateProject((p) => ({ ...p, spineColorHex: hex }));
    setBanner({ tone: "ok", text: `Matched spine color to cover (${hex}).` });
  }

  async function handleAutoFixCover() {
    const targetProject = activeProject;
    const targetWrap = computeWrapDimensions(targetProject);
    const panelTargetW = Math.round((targetProject.trimWidthIn + targetWrap.bleedIn) * 300);
    const panelTargetH = Math.round((targetProject.trimHeightIn + targetWrap.bleedIn * 2) * 300);

    setBusyLabel("Fixing cover errors...");
    setExportProgress(10);
    const fixes: string[] = [];
    try {
      let nextFront = targetProject.frontCover;
      let nextBack = targetProject.backCover;
      let nextFit: CoverFitMode = targetProject.coverFitMode;
      let nextDrawSpineText = targetProject.drawSpineText;
      let nextSpineHex = targetProject.spineColorHex;

      if (nextFit === "contain") {
        nextFit = "cover";
        fixes.push("switched Fit to Cover (full-bleed)");
      }
      if (nextDrawSpineText && !targetWrap.spineEligibleForText) {
        nextDrawSpineText = false;
        fixes.push("disabled spine text (thin book <79p)");
      }

      if (nextFront) {
        setBusyLabel("Repairing front cover edges & DPI...");
        setExportProgress(35);
        const res = await autoRepairCoverAsset(nextFront, panelTargetW, panelTargetH);
        nextFront = res.asset;
        if (res.trimmedWhiteEdges) fixes.push("trimmed white border on front cover");
        if (res.upscaled) fixes.push("upscaled front cover to 300 DPI");
      }

      if (nextBack) {
        setBusyLabel("Repairing back cover edges & DPI...");
        setExportProgress(65);
        const res = await autoRepairCoverAsset(nextBack, panelTargetW, panelTargetH);
        nextBack = res.asset;
        if (res.trimmedWhiteEdges) fixes.push("trimmed white border on back cover");
        if (res.upscaled) fixes.push("upscaled back cover to 300 DPI");
      } else {
        setBusyLabel("Generating matching back cover...");
        setExportProgress(65);
        nextBack = await generateMatchingBackCoverAsset({
          ...targetProject,
          frontCover: nextFront,
        });
        fixes.push("generated 300 DPI matching back cover");
      }

      const colorSrc = nextFront?.dataUrl || nextBack?.dataUrl;
      if (colorSrc && nextSpineHex.toLowerCase() === "#0f172a") {
        nextSpineHex = await extractDominantColorHex(colorSrc);
        fixes.push(`matched spine color (${nextSpineHex})`);
      }

      updateProjectForId(targetProject.id, (prev) => ({
        ...prev,
        frontCover: nextFront,
        backCover: nextBack,
        coverFitMode: nextFit,
        drawSpineText: nextDrawSpineText,
        spineColorHex: nextSpineHex,
      }));

      setExportProgress(100);
      setBanner({
        tone: "ok",
        text:
          fixes.length > 0
            ? `Cover auto-fixed: ${fixes.join(", ")}. Press Ctrl+Z to undo.`
            : "Cover checked — no auto-fixable bleed or resolution errors found!",
      });
    } finally {
      setBusyLabel("");
      setExportProgress(0);
    }
  }

  function handleSavePreset(name: string) {
    const preset = createBrandPresetFromProject(activeProject, name);
    const next = [preset, ...presets];
    setPresets(next);
    saveBrandPresets(next);
    setBanner({ tone: "ok", text: `Saved Brand Preset "${preset.name}".` });
  }

  function handleApplyPreset(preset: BrandPreset) {
    updateProject((p) => applyBrandPresetToProject(p, preset));
    setBanner({ tone: "ok", text: `Applied Brand Preset "${preset.name}".` });
  }

  function handleDeletePreset(id: string) {
    const next = presets.filter((p) => p.id !== id);
    setPresets(next);
    saveBrandPresets(next);
  }

  async function handleSyncNow() {
    if (!currentUser) return;
    const status = await checkCloudSyncReady();
    setCloudStatus(status);
    if (!status.available) {
      setBanner({ tone: "warn", text: status.message });
      return;
    }
    setBusyLabel("Syncing book & images to Supabase...");
    setExportProgress(5);
    try {
      const res = await syncProjectFullToCloud(
        currentUser.id,
        activeProject,
        (done, total, label) => {
          setBusyLabel(label);
          setExportProgress(Math.round((done / Math.max(1, total)) * 100));
        }
      );
      if (res.ok) {
        setProjects((prev) =>
          prev.map((row) => (row.id === res.project.id ? res.project : row))
        );
        void saveProjectForUserToDb(currentUser.id, res.project);
        setBanner({
          tone: "ok",
          text:
            res.uploadedCount > 0
              ? `Synced book & uploaded ${res.uploadedCount} new image(s) to cloud!`
              : "Book metadata & images are fully synced across devices!",
        });
      } else {
        setBanner({ tone: "warn", text: res.error || "Sync failed." });
      }
    } finally {
      setBusyLabel("");
      setExportProgress(0);
    }
  }

  function requestGatedExport(action: PendingExportAction) {
    setAcknowledgeWarnings(false);
    setPendingExport(action);
  }

  async function runPendingExport(action: PendingExportAction) {
    setPendingExport(null);
    if (action.kind === "interior") {
      await handleExportInterior();
    } else if (action.kind === "cover") {
      await handleExportCover(action.mode);
    } else {
      await handleExportZip();
    }
  }

  const wrap = useMemo(
    () => computeWrapDimensions(activeProject),
    [activeProject]
  );
  const qaFindings = useMemo(
    () => runQualityChecks(activeProject),
    [activeProject]
  );
  const kdpGate = useMemo(
    () => runKdpApprovalGate(activeProject),
    [activeProject]
  );
  const duplicatePairs = useMemo(
    () => findDuplicatePairs(activeProject.pages),
    [activeProject.pages]
  );

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f5f7fc] text-slate-500 text-sm">
        Loading studio...
      </div>
    );
  }

  if (!currentUser) {
    return (
      <AuthScreen
        locale={locale}
        onChangeLocale={handleChangeLocale}
        authMode={authMode}
        setAuthMode={setAuthMode}
        authName={authName}
        setAuthName={setAuthName}
        authEmail={authEmail}
        setAuthEmail={setAuthEmail}
        authPassword={authPassword}
        setAuthPassword={setAuthPassword}
        authError={authError}
        setAuthError={setAuthError}
        authInfo={authInfo}
        pendingVerifyEmail={pendingVerifyEmail}
        authBusy={authBusy}
        onSubmit={(e) => void handleAuthSubmit(e)}
        onResendVerification={() => void handleResendVerification()}
        onOAuthSignIn={(provider) => void handleOAuthSignIn(provider)}
      />
    );
  }

  const issueCount = qaFindings.filter((f) => f.severity !== "pass").length;
  const approvedCount = activeProject.pages.filter((p) => p.approved).length;
  const initials = (currentUser.name || "LD")
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const hardBlock =
    pendingExport &&
    ((pendingExport.kind === "interior" && kdpGate.errors.length > 0) ||
      (pendingExport.kind === "cover" &&
        (!kdpGate.hasFrontCover ||
          !kdpGate.hasBackCover ||
          kdpGate.spineTextBlocked)));

  const paletteActions: PaletteAction[] = [
    ...NAV_ITEMS.map((item) => ({
      id: `nav-${item.id}`,
      label: `Go to ${t[item.labelKey]}`,
      group: "Navigation",
      onRun: () => handleNavigateSection(item.id),
    })),
    { id: "act-new", label: "Create New Project", group: "Actions", onRun: createNewProject },
    { id: "act-next-vol", label: "Clone Active Book as Next Volume", group: "Series", onRun: () => cloneAsNextVolume(activeProject) },
    { id: "act-activity", label: "Open Activity & Puzzle Generators", group: "Studios", onRun: () => setShowActivityModal(true) },
    { id: "act-ai", label: "Open AI Publishing Studio", group: "Studios", onRun: () => setShowAiModal(true) },
    { id: "act-amazon", label: "Open Amazon Page Simulator", group: "Studios", onRun: () => setShowAmazonModal(true) },
    { id: "act-aplus", label: "Open A+ Content Banner Studio", group: "Studios", onRun: () => setShowAPlusModal(true) },
    { id: "act-spread", label: "Open Spread Flipbook Preview", group: "Studios", onRun: () => setShowSpreadPreview(true) },
    { id: "act-keys", label: "Group Answer Keys at Back of Book", group: "Illustrations", onRun: handleGroupAnswerKeys },
    { id: "act-dark", label: darkMode ? "Switch to Light Mode" : "Switch to Dark Mode", group: "Preferences", onRun: () => setDarkMode((d) => !d) },
    ...projects.map((p) => ({
      id: `proj-${p.id}`,
      label: `Switch to "${p.title}"`,
      group: "Projects",
      onRun: () => {
        activateProject(p.id);
      },
    })),
  ];

  return (
    <div dir={dir} className={`min-h-screen flex bg-[#f5f7fc] text-slate-900 ${darkMode ? "studio-dark" : ""}`}>
      <input
        ref={pageInputRef}
        type="file"
        accept="image/png,image/jpeg,application/zip,.zip"
        multiple
        className="sr-only"
        onChange={async (e) => {
          await handleUploadPages(e.target.files);
          e.target.value = "";
        }}
      />
      <input
        ref={importBundleInputRef}
        type="file"
        accept="application/json,.json"
        className="sr-only"
        onChange={async (e) => {
          await handleImportProjectBundle(e.target.files?.[0] || null);
          e.target.value = "";
        }}
      />

      {mobileNavOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setMobileNavOpen(false)}
          className="fixed inset-0 z-30 bg-slate-950/50 lg:hidden"
        />
      )}

      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-[252px] shrink-0 bg-gradient-to-b from-[#070b24] via-[#06091d] to-[#0c1238] text-slate-100 flex flex-col justify-between p-4 transition-transform duration-200 ${
          mobileNavOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div>
          <div className="flex items-center justify-between px-2 py-2.5 mb-5">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-md shadow-indigo-950/60">
                <BookOpen className="h-5 w-5 text-white" />
              </div>
              <div>
                <div className="text-[15px] font-bold tracking-tight leading-tight">
                  KDP Book Studio
                </div>
                <div className="text-[11px] text-slate-400">
                  v5 Pro • Pre-flight
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:bg-white/10"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <nav className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    handleNavigateSection(item.id);
                    setMobileNavOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm transition ${
                    active
                      ? "bg-gradient-to-r from-[#3f5efb] to-[#5b5ce6] text-white font-semibold shadow-md shadow-indigo-950/50"
                      : "text-slate-300/90 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="h-4 w-4 shrink-0" />
                    {t[item.labelKey]}
                  </span>
                  {item.id === "illustrations" && (
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-white/15 text-white">
                      {activeProject.pages.length}
                    </span>
                  )}
                  {item.id === "quality-check" && issueCount > 0 && (
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-amber-400/20 text-amber-200">
                      {issueCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <button
          type="button"
          onClick={() => setSection("settings")}
          className="mt-6 w-full text-left rounded-2xl border border-indigo-400/20 bg-gradient-to-br from-indigo-950/90 to-slate-900/90 p-3.5 hover:border-indigo-400/40 transition group"
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
              <Cloud
                className={`h-3.5 w-3.5 ${
                  cloudStatus.available ? "text-emerald-300" : "text-amber-300"
                }`}
              />
              {cloudStatus.available ? t.cloudSynced : t.localIndexedDb}
            </span>
            <ChevronRight className="h-4 w-4 text-slate-400 group-hover:translate-x-0.5 transition" />
          </div>
          <p className="text-[11px] text-slate-300/80 mt-1.5 leading-relaxed">
            {cloudStatus.available
              ? t.cloudSyncedDesc
              : t.localIndexedDbDesc}
          </p>
        </button>
      </aside>

      <main className="flex-1 min-w-0 px-5 py-5 lg:px-8 lg:py-6 max-w-[1280px] mx-auto space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div ref={switcherRef} className="relative">
              <button
                type="button"
                onClick={() => setShowProjectSwitcher((prev) => !prev)}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-slate-200/90 text-xs font-medium text-slate-700 hover:bg-slate-50 shadow-2xs"
              >
                <span className="truncate max-w-[200px] sm:max-w-[280px]">
                  {activeProject.title}
                </span>
                <span className="text-slate-400">•</span>
                <span className="text-slate-500">
                  {activeProject.trimWidthIn}&quot;×{activeProject.trimHeightIn}
                  &quot;
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>

              {showProjectSwitcher && (
                <div className="absolute left-0 mt-1.5 w-72 rounded-2xl border border-slate-200 bg-white shadow-xl p-1.5 z-20">
                  {projects.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        activateProject(p.id);
                        setShowProjectSwitcher(false);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-xl text-xs flex items-center justify-between ${
                        p.id === activeProject.id
                          ? "bg-indigo-50 text-indigo-700 font-semibold"
                          : "hover:bg-slate-50 text-slate-700"
                      }`}
                    >
                      <span className="truncate">{p.title}</span>
                      <span className="text-slate-400 ml-2">
                        {p.pages.length}p
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <LanguageSwitcher locale={locale} onChange={handleChangeLocale} compact />
            <div className="hidden md:flex items-center rounded-xl bg-white border border-slate-200 p-0.5">
              <button
                type="button"
                disabled={undoStack.length === 0}
                onClick={handleUndo}
                title="Undo (Ctrl+Z)"
                aria-label="Undo"
                className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-30"
              >
                <Undo2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={redoStack.length === 0}
                onClick={handleRedo}
                title="Redo (Ctrl+Shift+Z)"
                aria-label="Redo"
                className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-30"
              >
                <Redo2 className="h-3.5 w-3.5" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => setShowPalette(true)}
              title="Command Palette (Ctrl+K)"
              className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              <Search className="h-3.5 w-3.5" />
              <span>Ctrl+K</span>
            </button>
            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              title={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
              aria-label="Toggle dark mode"
              className="p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
            >
              {darkMode ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => setShowAiModal(true)}
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 border border-indigo-200 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {t.aiStudio}
            </button>
            <button
              type="button"
              onClick={() => setShowAmazonModal(true)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-800 hover:bg-amber-100"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              {t.amazonView}
            </button>
            <button
              type="button"
              onClick={() => setShowSpreadPreview(true)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Eye className="h-3.5 w-3.5 text-indigo-600" />
              {t.flipbook}
            </button>
            <button
              type="button"
              onClick={() => setSection("quality-check")}
              className="relative p-2 rounded-xl text-slate-600 hover:bg-white border border-transparent hover:border-slate-200 transition"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {issueCount > 0 && (
                <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-rose-500" />
              )}
            </button>

            <div ref={accountMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setShowAccountMenu((prev) => !prev)}
                className="inline-flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-full bg-white border border-slate-200/90 hover:bg-slate-50"
              >
                <span className="h-7 w-7 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center">
                  {initials}
                </span>
                <span className="hidden sm:inline text-xs font-medium text-slate-700">
                  {currentUser.name}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
              </button>

              {showAccountMenu && (
                <div className="absolute right-0 mt-1.5 w-64 rounded-2xl border border-slate-200 bg-white shadow-xl p-2 z-20 space-y-1">
                  <div className="px-3 py-2 border-b border-slate-100">
                    <p className="text-xs font-semibold text-slate-900 truncate">
                      {currentUser.name}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {currentUser.email}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleSignOut()}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-rose-700 hover:bg-rose-50"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    {t.signOut}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-[30px] font-bold tracking-tight text-slate-900 flex items-center gap-2">
              <span>{t.welcomeTitle}</span>
              <Sparkles className="h-6 w-6 text-amber-500" />
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              {t.welcomeSubtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setSection("illustrations");
                setTimeout(() => pageInputRef.current?.click(), 0);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#5850ec] to-[#6d5dfc] text-white text-sm font-semibold shadow-sm hover:opacity-95 transition"
            >
              <Upload className="h-4 w-4" />
              {t.uploadPagesZip}
            </button>
            <button
              type="button"
              onClick={createNewProject}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-800 text-sm font-semibold hover:bg-slate-50 transition"
            >
              <Plus className="h-4 w-4" />
              {t.newProject}
            </button>
            <button
              type="button"
              onClick={() => setSection("quality-check")}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0b1026] text-white text-sm font-semibold hover:bg-slate-800 transition"
            >
              <ShieldCheck className="h-4 w-4 text-indigo-300" />
              QA ({issueCount})
            </button>
          </div>
        </header>

        {busyLabel && (
          <div className="rounded-2xl bg-indigo-50 border border-indigo-200 px-4 py-3 space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-indigo-900 gap-3">
              <span>{busyLabel}</span>
              <div className="flex items-center gap-3">
                <span>{exportProgress}%</span>
                {canCancelExport && (
                  <button
                    type="button"
                    onClick={() => exportAbortRef.current?.abort()}
                    className="px-2 py-0.5 rounded-md bg-rose-600 text-white hover:bg-rose-700"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </div>
            <div className="h-2 rounded-full bg-indigo-200/70 overflow-hidden">
              <div
                style={{ width: `${Math.max(4, exportProgress)}%` }}
                className="h-full bg-indigo-600 transition-all duration-150"
              />
            </div>
          </div>
        )}

        {banner && (
          <div
            className={`rounded-2xl border px-4 py-3 text-sm font-medium flex items-center justify-between gap-3 ${
              banner.tone === "ok"
                ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                : "bg-amber-50 border-amber-200 text-amber-900"
            }`}
          >
            <span className="flex items-center gap-2">
              {banner.tone === "ok" ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <AlertTriangle className="h-4 w-4 shrink-0" />
              )}
              {banner.text}
            </span>
            <button
              type="button"
              onClick={() => setBanner(null)}
              className="p-1 rounded-lg hover:bg-black/5"
              aria-label="Dismiss banner"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {section === "dashboard" && (
          <DashboardView
            locale={locale}
            projectsCount={projects.length}
            approvedCount={approvedCount}
            wrap={wrap}
            activeProject={activeProject}
            onNavigate={setSection}
            onOpenSpreadPreview={() => setShowSpreadPreview(true)}
            onAutoFixAll={() => void handleAutoFixAll()}
            onUpdateProject={updateProject}
          />
        )}

        {section === "projects" && (
          <ProjectsView
            projects={projects}
            activeId={activeProject.id}
            onOpen={(id) => {
              activateProject(id);
              setSection("illustrations");
            }}
            onDuplicate={duplicateProject}
            onCloneNextVolume={cloneAsNextVolume}
            onDelete={removeProject}
          />
        )}

        {(section === "new-book" || section === "settings") && (
          <section className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-6 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold flex items-center gap-2">
                  <Settings className="h-5 w-5 text-indigo-600" />
                  {section === "new-book"
                    ? t.newBookHeading
                    : t.settingsHeading}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {t.autoSaveHint}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {section === "new-book" && (
                  <button
                    type="button"
                    onClick={createNewProject}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-50"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {t.startBlankBook}
                  </button>
                )}
                <button
                  type="button"
                  onClick={async () => {
                    if (!currentUser) return;
                    const updated: BookProjectV2 = {
                      ...activeProject,
                      status: activeProject.status === "Draft" ? "Needs Review" : activeProject.status,
                      updatedAt: new Date().toISOString(),
                    };
                    setProjects((prev) =>
                      prev.map((row) => (row.id === updated.id ? updated : row))
                    );
                    await saveProjectForUserToDb(currentUser.id, updated);
                    if (cloudStatus.available) {
                      const res = await pushProjectMetadataToCloud(currentUser.id, updated);
                      setBanner(
                        res.ok
                          ? { tone: "ok", text: `Saved "${updated.title}" locally & synced to cloud!` }
                          : { tone: "warn", text: `Saved locally, cloud sync warning: ${res.error}` }
                      );
                    } else {
                      setBanner({ tone: "ok", text: `Saved "${updated.title}"!` });
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 shadow-xs"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {t.saveBook}
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="space-y-1 sm:col-span-2">
                <span className="text-xs font-medium text-slate-600">{t.labelTitle}</span>
                <input
                  value={activeProject.title}
                  onChange={(e) =>
                    updateProject((p) => ({ ...p, title: e.target.value }))
                  }
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
                />
              </label>
              <label className="space-y-1 sm:col-span-2">
                <span className="text-xs font-medium text-slate-600">
                  {t.labelSubtitle}
                </span>
                <input
                  value={activeProject.subtitle}
                  onChange={(e) =>
                    updateProject((p) => ({ ...p, subtitle: e.target.value }))
                  }
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-medium text-slate-600">
                  {t.labelAuthor}
                </span>
                <input
                  value={activeProject.author}
                  onChange={(e) =>
                    updateProject((p) => ({ ...p, author: e.target.value }))
                  }
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-medium text-slate-600">
                  {t.labelImprint}
                </span>
                <input
                  value={activeProject.matter.imprintName}
                  placeholder="Optional imprint for copyright page"
                  onChange={(e) =>
                    updateProject((p) => ({
                      ...p,
                      matter: { ...p.matter, imprintName: e.target.value },
                    }))
                  }
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-medium text-slate-600">
                  {t.labelTrim}
                </span>
                <select
                  value={`${activeProject.trimWidthIn}x${activeProject.trimHeightIn}`}
                  onChange={(e) => {
                    const preset = TRIM_PRESETS.find(
                      (t) => t.id === e.target.value
                    );
                    if (!preset) return;
                    updateProject((p) => ({
                      ...p,
                      trimWidthIn: preset.widthIn,
                      trimHeightIn: preset.heightIn,
                    }));
                  }}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm bg-white"
                >
                  {TRIM_PRESETS.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-xs font-medium text-slate-600">
                  {t.labelPaper}
                </span>
                <select
                  value={activeProject.paperStock}
                  onChange={(e) =>
                    updateProject((p) => ({
                      ...p,
                      paperStock: e.target.value as PaperStock,
                    }))
                  }
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm bg-white"
                >
                  <option value="white">B&amp;W — White Paper</option>
                  <option value="cream">B&amp;W — Cream Paper</option>
                  <option value="color">Standard Color Paper</option>
                  <option value="premium-color">Premium Color Paper</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-xs font-medium text-slate-600">
                  {t.labelFormat}
                </span>
                <select
                  value={activeProject.bookFormat}
                  onChange={(e) =>
                    updateProject((p) => ({
                      ...p,
                      bookFormat: e.target.value as BookFormat,
                    }))
                  }
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm bg-white"
                >
                  <option value="paperback">Paperback</option>
                  <option value="hardcover">Hardcover (Case-Wrap, 75p+ min)</option>
                </select>
              </label>
              <div className="grid grid-cols-3 gap-2">
                <label className="space-y-1 col-span-2">
                  <span className="text-xs font-medium text-slate-600">
                    {t.labelSeries}
                  </span>
                  <input
                    value={activeProject.seriesName}
                    placeholder="e.g. Little Artists"
                    onChange={(e) =>
                      updateProject((p) => ({ ...p, seriesName: e.target.value }))
                    }
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-xs font-medium text-slate-600">
                    {t.labelVolume}
                  </span>
                  <input
                    type="number"
                    min={1}
                    value={activeProject.volumeNumber}
                    onChange={(e) =>
                      updateProject((p) => ({
                        ...p,
                        volumeNumber: Math.max(1, Number(e.target.value) || 1),
                      }))
                    }
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
                  />
                </label>
              </div>
              <label className="space-y-1 sm:col-span-2">
                <span className="text-xs font-medium text-slate-600">
                  {t.labelAiDisclosure}
                </span>
                <textarea
                  rows={2}
                  value={activeProject.aiDisclosureNotes}
                  onChange={(e) =>
                    updateProject((p) => ({
                      ...p,
                      aiDisclosureNotes: e.target.value,
                    }))
                  }
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
                />
              </label>
            </div>

            <BrandPresetsPanel
              presets={presets}
              cloudStatus={cloudStatus}
              onSavePreset={handleSavePreset}
              onApplyPreset={handleApplyPreset}
              onDeletePreset={handleDeletePreset}
              onSyncNow={() => void handleSyncNow()}
            />
          </section>
        )}

        {section === "illustrations" && (
          <section dir="ltr" className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-5 shadow-2xs text-left">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold flex items-center gap-2">
                  <Layers className="h-5 w-5 text-indigo-600" />
                  Illustrations (ZIP Import, Drag Reorder &amp; Auto-Scan)
                </h2>
                <p className="text-xs text-slate-500">
                  {approvedCount} approved of {activeProject.pages.length} •{" "}
                  {wrap.isEvenPageCount ? "Even" : "Odd"} est. interior (
                  {wrap.estPages}p) • Gutter {wrap.gutterIn.toFixed(3)}&quot;
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {activeProject.pages.length > 0 && (
                  <>
                    <div className="inline-flex items-center rounded-xl border border-fuchsia-200 bg-fuchsia-50 overflow-hidden">
                      <label
                        title="Slightly thicken thin/fragile AI outlines across all pages (great for Ages 3–5)"
                        className="inline-flex items-center gap-1 px-2.5 py-2 text-[11px] font-medium text-fuchsia-900 border-r border-fuchsia-200/80 cursor-pointer select-none"
                      >
                        <input
                          type="checkbox"
                          checked={boldKidsLines}
                          onChange={(e) => setBoldKidsLines(e.target.checked)}
                          className="accent-fuchsia-600"
                        />
                        Bold
                      </label>
                      <button
                        type="button"
                        disabled={Boolean(busyLabel)}
                        onClick={() => void handleAutoFixFlaggedImages()}
                        title="Clean gray tints, erase corner marks, and upscale low-res pages across the whole book"
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-fuchsia-800 text-xs font-semibold hover:bg-fuchsia-100 disabled:opacity-50"
                      >
                        <Wand2 className="h-3.5 w-3.5" />
                        Fix All Images
                      </button>
                    </div>
                    <div className="inline-flex items-center rounded-xl border border-sky-200 bg-sky-50 overflow-hidden">
                      <select
                        value={normalizeBorderStyle}
                        onChange={(e) =>
                          setNormalizeBorderStyle(
                            e.target.value as Exclude<BorderFrameStyle, "none">
                          )
                        }
                        aria-label="Uniform border style"
                        className="bg-transparent text-sky-900 text-xs font-medium pl-2.5 pr-1 py-2 focus:outline-none border-r border-sky-200/80"
                      >
                        <option value="thin">Thin</option>
                        <option value="double">Double</option>
                        <option value="rounded">Rounded</option>
                        <option value="bold">Bold</option>
                      </select>
                      <label
                        title="Trim uneven empty top/bottom whitespace so illustrations sit optically centered"
                        className="inline-flex items-center gap-1 px-2 py-2 text-[11px] font-medium text-sky-900 border-r border-sky-200/80 cursor-pointer select-none"
                      >
                        <input
                          type="checkbox"
                          checked={autoCenterArtwork}
                          onChange={(e) => setAutoCenterArtwork(e.target.checked)}
                          className="accent-sky-600"
                        />
                        Center
                      </label>
                      <button
                        type="button"
                        disabled={Boolean(busyLabel)}
                        onClick={() => void handleNormalizeAllBorders()}
                        title="Strip uneven outer borders and apply one pixel-identical border + margin to every page"
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-sky-800 text-xs font-semibold hover:bg-sky-100 disabled:opacity-50"
                      >
                        <Frame className="h-3.5 w-3.5" />
                        Normalize Borders
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setTriageStartIndex(0)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100"
                    >
                      <Zap className="h-3.5 w-3.5" />
                      Rapid Triage
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowDuplicateModal(true)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold ${
                        duplicatePairs.length > 0
                          ? "border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <CopyCheck className="h-3.5 w-3.5" />
                      Duplicates ({duplicatePairs.length})
                    </button>
                    <button
                      type="button"
                      onClick={sortPagesNaturally}
                      title="Sort A-Z naturally"
                      className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-medium hover:bg-slate-50"
                    >
                      <SortAsc className="h-3.5 w-3.5" />
                      Sort
                    </button>
                    <button
                      type="button"
                      onClick={sortPagesByComplexity}
                      title="Sort pages from Simple (few lines) to Detailed (dense scenes)"
                      className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-medium hover:bg-slate-50"
                    >
                      Easy → Hard
                    </button>
                    <button
                      type="button"
                      onClick={shufflePagesOrder}
                      title="Shuffle pages randomly"
                      className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-medium hover:bg-slate-50"
                    >
                      <Shuffle className="h-3.5 w-3.5" />
                      Shuffle
                    </button>
                    <button
                      type="button"
                      onClick={reversePagesOrder}
                      title="Reverse page order"
                      className="px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-medium hover:bg-slate-50"
                    >
                      Rev
                    </button>
                    <button
                      type="button"
                      onClick={handleGroupAnswerKeys}
                      title="Move all Answer Key & Solution pages to the back of the book"
                      className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs font-semibold hover:bg-emerald-100"
                    >
                      <ListOrdered className="h-3.5 w-3.5" />
                      Keys to Back
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowSpreadPreview(true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Spreads
                    </button>
                  </>
                )}
                {selectedIds.length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={() => bulkSetApproved(true)}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Approve ({selectedIds.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => bulkSetApproved(false)}
                      className="px-3 py-2 rounded-xl border text-xs font-medium hover:bg-slate-50"
                    >
                      Exclude
                    </button>
                    <button
                      type="button"
                      onClick={bulkRemoveSelected}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-rose-300 text-rose-700 text-xs font-medium hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setShowActivityModal(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-violet-200 bg-violet-50 text-violet-700 text-xs font-semibold hover:bg-violet-100"
                >
                  <Grid3X3 className="h-3.5 w-3.5" />
                  + Activity Pages
                </button>
                <button
                  type="button"
                  onClick={() => pageInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium cursor-pointer hover:bg-indigo-700"
                >
                  <ImagePlus className="h-4 w-4" />
                  + Upload / ZIP
                </button>
              </div>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDropzoneActive(true);
              }}
              onDragLeave={() => setIsDropzoneActive(false)}
              onDrop={async (e) => {
                e.preventDefault();
                setIsDropzoneActive(false);
                if (e.dataTransfer.files?.length) {
                  await handleUploadPages(e.dataTransfer.files);
                }
              }}
              onClick={() => pageInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  pageInputRef.current?.click();
                }
              }}
              className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition ${
                isDropzoneActive
                  ? "border-indigo-500 bg-indigo-50/70"
                  : "border-slate-300 bg-slate-50/70 hover:border-indigo-400 hover:bg-indigo-50/30"
              }`}
            >
              <Upload className="h-6 w-6 mx-auto text-indigo-600 mb-2" />
              <p className="text-sm font-medium text-slate-800">
                Drop PNG, JPG, or a full ZIP archive of illustrations
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Naturally sorted (page-2 before page-10) • Auto-scanned for DPI, safe margins &amp; visual duplicates
              </p>
            </div>

            {activeProject.pages.length > 0 && (() => {
              const dupIndices = new Set<number>();
              duplicatePairs.forEach((d) => {
                dupIndices.add(d.indexA);
                dupIndices.add(d.indexB);
              });
              const isFlagged = (p: BookAsset) => {
                const dpi = getEffectiveDpi(
                  p,
                  activeProject.trimWidthIn,
                  activeProject.trimHeightIn,
                  activeProject.fullBleedArt,
                  activeProject.bleedIn
                );
                return (
                  Boolean(p.marginScan?.hasCornerMark) ||
                  Boolean(p.marginScan?.hasSafeMarginIntrusion && !activeProject.fullBleedArt) ||
                  (dpi > 0 && dpi < 240)
                );
              };
              const flaggedCount = activeProject.pages.filter(isFlagged).length;
              const skippedCount = activeProject.pages.filter((p) => !p.approved).length;
              const indexedPages = activeProject.pages
                .map((page, idx) => ({ page, idx }))
                .filter(({ page, idx }) => {
                  if (pageFilter === "approved") return page.approved;
                  if (pageFilter === "skipped") return !page.approved;
                  if (pageFilter === "flagged") return isFlagged(page);
                  if (pageFilter === "duplicates") return dupIndices.has(idx);
                  return true;
                });

              return (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(
                        [
                          ["all", `All (${activeProject.pages.length})`],
                          ["approved", `Approved (${approvedCount})`],
                          ["skipped", `Skipped (${skippedCount})`],
                          ["flagged", `Flagged (${flaggedCount})`],
                          ["duplicates", `Duplicates (${dupIndices.size})`],
                        ] as const
                      ).map(([key, label]) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setPageFilter(key)}
                          className={`px-2.5 py-1 rounded-full font-semibold transition ${
                            pageFilter === key
                              ? "bg-indigo-600 text-white"
                              : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="inline-flex items-center gap-1.5 text-slate-700 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={Boolean(activeProject.stampPageCaptions)}
                          onChange={(e) =>
                            updateProject((p) => ({
                              ...p,
                              stampPageCaptions: e.target.checked,
                            }))
                          }
                          className="accent-indigo-600"
                        />
                        Stamp Captions in PDF
                      </label>
                      <button
                        type="button"
                        onClick={() => void handleExportZip()}
                        title="Download a backup ZIP of all illustrations before batch editing"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-slate-700 font-medium hover:bg-slate-50"
                      >
                        <FileArchive className="h-3.5 w-3.5" />
                        Backup ZIP
                      </button>
                      <button
                        type="button"
                        onClick={() => setCompactGrid((v) => !v)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-slate-700 font-medium hover:bg-slate-50"
                      >
                        <Grid3X3 className="h-3.5 w-3.5" />
                        {compactGrid ? "Large Grid" : "Compact Grid"}
                      </button>
                    </div>
                  </div>

                  <div
                    className={`grid gap-3 ${
                      compactGrid
                        ? "grid-cols-3 sm:grid-cols-4 md:grid-cols-6"
                        : "grid-cols-2 sm:grid-cols-3 md:grid-cols-4"
                    }`}
                  >
                    {indexedPages.map(({ page, idx }) => {
                      const checked = selectedIds.includes(page.id);
                      const dpi = getEffectiveDpi(
                        page,
                        activeProject.trimWidthIn,
                        activeProject.trimHeightIn,
                        activeProject.fullBleedArt,
                        activeProject.bleedIn
                      );
                      const marginWarn =
                        page.marginScan?.hasSafeMarginIntrusion &&
                        !activeProject.fullBleedArt;
                      const complexity = getComplexityLevel(page.marginScan?.inkDensity);
                      return (
                        <div
                          key={page.id}
                          draggable
                          onDragStart={() => setDragIndex(idx)}
                          onDragOver={(e) => {
                            e.preventDefault();
                            setDropTargetIndex(idx);
                          }}
                          onDragLeave={() => {
                            if (dropTargetIndex === idx) setDropTargetIndex(null);
                          }}
                          onDrop={() => {
                            if (dragIndex !== null) reorderPages(dragIndex, idx);
                            setDragIndex(null);
                            setDropTargetIndex(null);
                          }}
                          className={`border rounded-2xl p-2.5 space-y-2 bg-slate-50 transition ${
                            highlightPage === idx ? "ring-2 ring-indigo-600" : ""
                          } ${
                            dropTargetIndex === idx
                              ? "border-indigo-500 ring-2 ring-indigo-300"
                              : "border-slate-200"
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => setTriageStartIndex(idx)}
                            className="relative w-full aspect-[3/4] bg-white border border-slate-200 rounded-xl overflow-hidden block group"
                          >
                            <img
                              src={page.dataUrl}
                              alt={page.name}
                              className="w-full h-full object-contain"
                            />
                            {marginWarn && (
                              <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded bg-amber-500/90 text-white text-[10px] font-semibold">
                                Edge
                              </span>
                            )}
                            {page.marginScan?.hasCornerMark && (
                              <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-fuchsia-600/90 text-white text-[10px] font-semibold">
                                Mark
                              </span>
                            )}
                            {dpi > 0 && dpi < 240 && (
                              <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-rose-600/90 text-white text-[10px] font-semibold">
                                {dpi} DPI
                              </span>
                            )}
                            {complexity && !compactGrid && (
                              <span
                                className={`absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wide ${
                                  complexity === "simple"
                                    ? "bg-emerald-100/95 text-emerald-800"
                                    : complexity === "medium"
                                      ? "bg-sky-100/95 text-sky-800"
                                      : "bg-violet-100/95 text-violet-800"
                                }`}
                              >
                                {complexity}
                              </span>
                            )}
                          </button>
                          <div className="flex items-center justify-between text-xs gap-1">
                            <label className="flex items-center gap-1 font-semibold cursor-pointer">
                              <GripVertical className="h-3 w-3 text-slate-400" />
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) =>
                                  setSelectedIds((prev) =>
                                    e.target.checked
                                      ? [...prev, page.id]
                                      : prev.filter((id) => id !== page.id)
                                  )
                                }
                              />
                              P.{idx + 1}
                            </label>
                            <button
                              type="button"
                              onClick={() => togglePageApproval(page.id)}
                              className={`px-1.5 py-0.5 rounded-md font-medium text-[11px] transition ${
                                page.approved
                                  ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                                  : "bg-slate-200 text-slate-600 hover:bg-slate-300"
                              }`}
                            >
                              {page.approved ? "Approved" : "Skipped"}
                            </button>
                          </div>
                          {activeProject.stampPageCaptions && (
                            <input
                              type="text"
                              value={page.caption || ""}
                              placeholder="Caption (e.g. LION)"
                              onChange={(e) =>
                                replacePageAsset(page.id, {
                                  ...page,
                                  caption: e.target.value,
                                })
                              }
                              className="w-full px-2 py-1 rounded-lg border border-slate-200 bg-white text-[11px] font-medium uppercase"
                            />
                          )}
                          <div className="flex items-center justify-between gap-1 text-[10px] text-slate-500">
                            <span className="truncate">
                              {compactGrid
                                ? `~${dpi} DPI`
                                : `${page.widthPx}×${page.heightPx}px • ~${dpi} DPI`}
                            </span>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                disabled={Boolean(busyLabel)}
                                onClick={() => void handleFlipPageHorizontal(page)}
                                title="Flip horizontally"
                                className="p-1 rounded-md border border-slate-200 bg-white text-slate-600 hover:text-indigo-700 hover:bg-indigo-50 disabled:opacity-40"
                              >
                                <FlipHorizontal2 className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setRepairAsset(page)}
                                title="Touch Up / Repair page"
                                className="p-1 rounded-md border border-slate-200 bg-white text-slate-600 hover:text-indigo-700 hover:bg-indigo-50"
                              >
                                <Eraser className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              );
            })()}
          </section>
        )}

        {section === "interior-pdf" && (
          <section dir="ltr" className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-6 shadow-2xs text-left">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <FileText className="h-5 w-5 text-indigo-600" />
                Interior PDF Studio
              </h2>
              <button
                type="button"
                onClick={() => setShowSpreadPreview(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold hover:bg-slate-50"
              >
                <Eye className="h-3.5 w-3.5 text-indigo-600" />
                Preview Spreads
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Layout & Matter */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-3 text-sm">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Layout &amp; Front/Back Matter
                </h3>
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={imagesOnlyInterior}
                    onChange={(e) => setImagesOnlyInterior(e.target.checked)}
                  />
                  <span>
                    <strong>Strict images-only</strong> (skip matter templates)
                  </span>
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={activeProject.includeBlankBacks}
                    onChange={(e) =>
                      updateProject((p) => ({
                        ...p,
                        includeBlankBacks: e.target.checked,
                      }))
                    }
                  />
                  Blank reverse page after each art page
                </label>
                {activeProject.includeBlankBacks && (
                  <label className="block pl-6 space-y-1 text-xs">
                    <span className="font-medium text-slate-600">
                      Reverse Page Style
                    </span>
                    <select
                      value={activeProject.blankBackStyle || "plain"}
                      onChange={(e) =>
                        updateProject((p) => ({
                          ...p,
                          blankBackStyle: e.target.value as BlankBackStyle,
                        }))
                      }
                      className="w-full border border-slate-300 rounded-xl px-3 py-2 bg-white text-slate-800"
                    >
                      <option value="plain">Plain White (Standard)</option>
                      <option value="note">
                        White + Subtle Bleed-Through Note Footer
                      </option>
                      <option value="dark">
                        Soft Gray Backing Sheet + Note
                      </option>
                    </select>
                  </label>
                )}
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={activeProject.fullBleedArt}
                    onChange={(e) =>
                      updateProject((p) => ({
                        ...p,
                        fullBleedArt: e.target.checked,
                      }))
                    }
                  />
                  Full-bleed art (off = 0.5&quot; safe margin)
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={activeProject.autoPadEvenPages}
                    onChange={(e) =>
                      updateProject((p) => ({
                        ...p,
                        autoPadEvenPages: e.target.checked,
                      }))
                    }
                  />
                  Auto-pad odd page count to even (KDP compliant)
                </label>

                {!imagesOnlyInterior && (
                  <div className="pt-2 border-t border-slate-200 space-y-2 text-xs">
                    <p className="font-semibold text-slate-700">
                      Included Matter Pages:
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={activeProject.matter.includeBelongsTo}
                          onChange={(e) =>
                            updateProject((p) => ({
                              ...p,
                              matter: {
                                ...p.matter,
                                includeBelongsTo: e.target.checked,
                              },
                            }))
                          }
                        />
                        This Book Belongs To
                      </label>
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={activeProject.matter.includeCopyright}
                          onChange={(e) =>
                            updateProject((p) => ({
                              ...p,
                              matter: {
                                ...p.matter,
                                includeCopyright: e.target.checked,
                              },
                            }))
                          }
                        />
                        Copyright Page
                      </label>
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={activeProject.matter.includeColorTest}
                          onChange={(e) =>
                            updateProject((p) => ({
                              ...p,
                              matter: {
                                ...p.matter,
                                includeColorTest: e.target.checked,
                              },
                            }))
                          }
                        />
                        Color Test Swatch Page
                      </label>
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={activeProject.matter.includeThankYou}
                          onChange={(e) =>
                            updateProject((p) => ({
                              ...p,
                              matter: {
                                ...p.matter,
                                includeThankYou: e.target.checked,
                              },
                            }))
                          }
                        />
                        Thank You &amp; Review Page
                      </label>
                    </div>
                    <div className="pt-2 border-t border-slate-200 space-y-2">
                      <label className="block space-y-1">
                        <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                          <QrCode className="h-3.5 w-3.5 text-indigo-600" />
                          Review / Website URL (auto QR code)
                        </span>
                        <input
                          value={activeProject.matter.reviewUrl}
                          onChange={(e) =>
                            updateProject((p) => ({
                              ...p,
                              matter: { ...p.matter, reviewUrl: e.target.value },
                            }))
                          }
                          placeholder="https://amazon.com/dp/YOUR-BOOK"
                          className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
                        />
                      </label>
                      <div className="flex flex-wrap gap-4">
                        <label className="flex items-center gap-1.5">
                          <input
                            type="checkbox"
                            checked={activeProject.qrSettings.includeOnThankYou}
                            onChange={(e) =>
                              updateProject((p) => ({
                                ...p,
                                qrSettings: {
                                  ...p.qrSettings,
                                  includeOnThankYou: e.target.checked,
                                },
                              }))
                            }
                          />
                          QR on Thank You page
                        </label>
                        <label className="flex items-center gap-1.5">
                          <input
                            type="checkbox"
                            checked={activeProject.qrSettings.includeOnBackCover}
                            onChange={(e) =>
                              updateProject((p) => ({
                                ...p,
                                qrSettings: {
                                  ...p.qrSettings,
                                  includeOnBackCover: e.target.checked,
                                },
                              }))
                            }
                          />
                          QR on Back Cover
                        </label>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Line-Art Cleanup & Decorative Frames */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-3 text-xs">
                <h3 className="font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <Wand2 className="h-3.5 w-3.5 text-indigo-600" />
                  Line-Art Cleanup &amp; Border Frames
                </h3>
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={activeProject.cleanup.enabled}
                    onChange={(e) =>
                      updateProject((p) => ({
                        ...p,
                        cleanup: { ...p.cleanup, enabled: e.target.checked },
                      }))
                    }
                  />
                  <span>
                    <strong>Auto-clean coloring lines</strong> on export
                    (removes gray background tint)
                  </span>
                </label>
                <label className="flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(activeProject.cleanup.removeCornerWatermark)}
                    onChange={(e) =>
                      updateProject((p) => ({
                        ...p,
                        cleanup: {
                          ...p.cleanup,
                          removeCornerWatermark: e.target.checked,
                        },
                      }))
                    }
                  />
                  <span>
                    <strong>Clean corner AI marks</strong> (erases faint gray
                    bottom-right corner watermarks while keeping black ink)
                  </span>
                </label>

                <label className="block space-y-1">
                  <span className="flex justify-between text-slate-600 font-medium">
                    <span>Contrast</span>
                    <span>{activeProject.cleanup.contrast.toFixed(2)}×</span>
                  </span>
                  <input
                    type="range"
                    min={1}
                    max={2.2}
                    step={0.05}
                    value={activeProject.cleanup.contrast}
                    onChange={(e) =>
                      updateProject((p) => ({
                        ...p,
                        cleanup: {
                          ...p.cleanup,
                          contrast: Number(e.target.value),
                        },
                      }))
                    }
                    className="w-full accent-indigo-600"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="flex justify-between text-slate-600 font-medium">
                    <span>White Point Snap</span>
                    <span>{activeProject.cleanup.whitePoint}</span>
                  </span>
                  <input
                    type="range"
                    min={180}
                    max={255}
                    value={activeProject.cleanup.whitePoint}
                    onChange={(e) =>
                      updateProject((p) => ({
                        ...p,
                        cleanup: {
                          ...p.cleanup,
                          whitePoint: Number(e.target.value),
                        },
                      }))
                    }
                    className="w-full accent-indigo-600"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="font-medium text-slate-600">
                    Decorative Border Frame
                  </span>
                  <select
                    value={activeProject.cleanup.borderStyle}
                    onChange={(e) =>
                      updateProject((p) => ({
                        ...p,
                        cleanup: {
                          ...p.cleanup,
                          borderStyle: e.target.value as BorderFrameStyle,
                        },
                      }))
                    }
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 bg-white"
                  >
                    <option value="none">None</option>
                    <option value="thin">Thin Classic Frame</option>
                    <option value="double">Double Line Frame</option>
                    <option value="rounded">Rounded Corner Frame</option>
                    <option value="bold">Bold Kids Frame</option>
                  </select>
                </label>
              </div>
            </div>

            <LineArtCompareSlider
              sampleAsset={activeProject.pages.find((p) => p.approved) || activeProject.pages[0]}
              cleanup={activeProject.cleanup}
            />

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={Boolean(busyLabel)}
                onClick={() => requestGatedExport({ kind: "interior" })}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 disabled:opacity-60"
              >
                <Download className="h-4 w-4" />
                {busyLabel || "Export Interior PDF"}
              </button>
              <span className="text-xs text-slate-500">
                Dynamic KDP inside gutter: <strong>{wrap.gutterIn.toFixed(3)}&quot;</strong> • Final est. {wrap.estPages} pages
              </span>
            </div>
          </section>
        )}

        {section === "cover-designer" && (
          <section dir="ltr" className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-5 shadow-2xs text-left">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-indigo-600" />
                Full-Wrap Cover Studio &amp; 3D Mockup
              </h2>
              <p className="text-xs text-slate-500">
                Back {activeProject.trimWidthIn}&quot; • Spine{" "}
                {wrap.spineIn.toFixed(3)}&quot; • Front{" "}
                {activeProject.trimWidthIn}&quot; • Bleed {wrap.bleedIn}&quot; •{" "}
                {wrap.widthPx300}×{wrap.heightPx300}px @ 300 DPI
              </p>
            </div>

            {(() => {
              const coverIssues = analyzeCoverIssues(activeProject);
              const fixableCount = coverIssues.filter((i) => i.severity === "fixable").length;
              return (
                <div
                  className={`rounded-xl border p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs ${
                    coverIssues.length === 0
                      ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                      : "bg-amber-50/70 border-amber-200 text-amber-950"
                  }`}
                >
                  <div className="space-y-1 flex-1 min-w-[220px]">
                    <p className="font-semibold flex items-center gap-1.5">
                      {coverIssues.length === 0 ? (
                        <>
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                          Cover wrap looks KDP-ready (full bleed, crisp DPI, valid spine)
                        </>
                      ) : (
                        <>
                          <AlertTriangle className="h-4 w-4 text-amber-600" />
                          {coverIssues.length} Cover Check{coverIssues.length === 1 ? "" : "s"} ({fixableCount} auto-fixable)
                        </>
                      )}
                    </p>
                    {coverIssues.length > 0 && (
                      <ul className="space-y-0.5 pl-5 list-disc text-[11px] text-amber-900/90">
                        {coverIssues.slice(0, 5).map((iss) => (
                          <li key={iss.id}>
                            <strong>{iss.label}</strong> — {iss.detail}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {activeProject.backCover && (
                      <button
                        type="button"
                        onClick={() => setCoverTouchUpTarget("back")}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 font-semibold hover:bg-slate-50"
                      >
                        <Paintbrush className="h-3.5 w-3.5" />
                        Touch Up Back
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={Boolean(busyLabel)}
                      onClick={() => void handleAutoFixCover()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-fuchsia-600 text-white font-semibold hover:bg-fuchsia-700 disabled:opacity-50"
                    >
                      <Wand2 className="h-3.5 w-3.5" />
                      Fix Cover Errors
                    </button>
                  </div>
                </div>
              );
            })()}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="border border-slate-200 rounded-xl p-3.5 bg-slate-50 text-xs space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold">Back Cover</span>
                  {activeProject.backCover && (() => {
                    const bDpi = getCoverEffectiveDpi(
                      activeProject.backCover,
                      activeProject.trimWidthIn,
                      activeProject.trimHeightIn,
                      wrap.bleedIn
                    );
                    return (
                      <span
                        className={`px-1.5 py-0.5 rounded font-semibold text-[10px] ${
                          bDpi >= 240
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {activeProject.backCover.widthPx}×{activeProject.backCover.heightPx} • ~{bDpi} DPI
                      </span>
                    );
                  })()}
                </div>
                <input
                  type="file"
                  accept="image/png,image/jpeg"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const asset = await fileToBookAsset(f);
                    if (asset)
                      updateProject((p) => ({ ...p, backCover: asset }));
                    e.target.value = "";
                  }}
                />
                <div className="flex flex-wrap gap-1.5 pt-1">
                  <button
                    type="button"
                    disabled={Boolean(busyLabel)}
                    onClick={async () => {
                      setBusyLabel("Generating matching back cover...");
                      try {
                        const generated = await generateMatchingBackCoverAsset(activeProject);
                        updateProject((p) => ({ ...p, backCover: generated }));
                        setBanner({
                          tone: "ok",
                          text: `Generated 300 DPI matching back cover (${generated.widthPx}×${generated.heightPx}px) with zero watermark! Press Ctrl+Z to undo.`,
                        });
                      } finally {
                        setBusyLabel("");
                      }
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 font-semibold hover:bg-indigo-100 disabled:opacity-50"
                  >
                    <Sparkles className="h-3 w-3" />
                    Generate Matching Back
                  </button>
                  {activeProject.backCover && (
                    <button
                      type="button"
                      onClick={() => setCoverTouchUpTarget("back")}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white text-slate-700 border border-slate-200 font-semibold hover:bg-slate-100"
                    >
                      <Paintbrush className="h-3 w-3" />
                      Touch Up
                    </button>
                  )}
                </div>
              </div>
              <div className="border border-slate-200 rounded-xl p-3.5 bg-slate-50 text-xs space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold">Front Cover</span>
                  {activeProject.frontCover && (() => {
                    const fDpi = getCoverEffectiveDpi(
                      activeProject.frontCover,
                      activeProject.trimWidthIn,
                      activeProject.trimHeightIn,
                      wrap.bleedIn
                    );
                    return (
                      <span
                        className={`px-1.5 py-0.5 rounded font-semibold text-[10px] ${
                          fDpi >= 240
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {activeProject.frontCover.widthPx}×{activeProject.frontCover.heightPx} • ~{fDpi} DPI
                      </span>
                    );
                  })()}
                </div>
                <input
                  type="file"
                  accept="image/png,image/jpeg"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const asset = await fileToBookAsset(f);
                    if (asset)
                      updateProject((p) => ({ ...p, frontCover: asset }));
                    e.target.value = "";
                  }}
                />
                {activeProject.frontCover && (
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => setCoverTouchUpTarget("front")}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white text-slate-700 border border-slate-200 font-semibold hover:bg-slate-100"
                    >
                      <Paintbrush className="h-3 w-3" />
                      Touch Up
                    </button>
                  </div>
                )}
              </div>
              <label className="border border-slate-200 rounded-xl p-3.5 bg-slate-50 text-xs space-y-1.5">
                <span className="font-semibold block">KDP Template Overlay</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const asset = await fileToBookAsset(f);
                    if (asset)
                      updateProject((p) => ({
                        ...p,
                        templateOverlayDataUrl: asset.dataUrl,
                      }));
                    e.target.value = "";
                  }}
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs">
              <label className="flex items-center gap-1.5">
                <span>Fit:</span>
                <select
                  value={activeProject.coverFitMode}
                  onChange={(e) =>
                    updateProject((p) => ({
                      ...p,
                      coverFitMode: e.target.value as CoverFitMode,
                    }))
                  }
                  className="border rounded-lg px-2 py-1 bg-white"
                >
                  <option value="contain">Contain (no crop)</option>
                  <option value="cover">Cover (bleed fill)</option>
                </select>
              </label>
              <label className="flex items-center gap-1.5">
                <span>Spine Color:</span>
                <input
                  type="color"
                  value={activeProject.spineColorHex}
                  onChange={(e) =>
                    updateProject((p) => ({
                      ...p,
                      spineColorHex: e.target.value,
                    }))
                  }
                  className="h-7 w-9 rounded border cursor-pointer"
                />
                <button
                  type="button"
                  onClick={() => void handleAutoSpineColor()}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 font-medium"
                >
                  <Pipette className="h-3 w-3" />
                  Auto-Match
                </button>
              </label>
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={activeProject.drawSpineText}
                  disabled={!wrap.spineEligibleForText}
                  onChange={(e) =>
                    updateProject((p) => ({
                      ...p,
                      drawSpineText: e.target.checked,
                    }))
                  }
                />
                Spine text ({wrap.spineEligibleForText ? "Eligible" : "Thin book"})
              </label>
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={activeProject.showBarcodeGuide}
                  onChange={(e) =>
                    updateProject((p) => ({
                      ...p,
                      showBarcodeGuide: e.target.checked,
                    }))
                  }
                />
                Show ISBN barcode zone
              </label>
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={showCoverGuides}
                  onChange={(e) => setShowCoverGuides(e.target.checked)}
                />
                Bleed &amp; safe guides
              </label>
              {activeProject.templateOverlayDataUrl && (
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={showOverlay}
                    onChange={(e) => setShowOverlay(e.target.checked)}
                  />
                  Template overlay
                </label>
              )}
            </div>

            <div
              style={{
                aspectRatio: `${wrap.widthIn} / ${wrap.heightIn}`,
              }}
              className="relative flex w-full max-w-4xl mx-auto bg-slate-200 border border-slate-400 rounded-md overflow-hidden shadow-md"
            >
              <div
                style={{
                  width: `${((wrap.bleedIn + activeProject.trimWidthIn) / wrap.widthIn) * 100}%`,
                }}
                className="relative h-full bg-white flex items-center justify-center overflow-hidden"
              >
                {activeProject.backCover && (
                  <img
                    src={activeProject.backCover.dataUrl}
                    alt="Back cover"
                    style={{
                      transform: `translate(${activeProject.backTransform.offsetX}%, ${activeProject.backTransform.offsetY}%) scale(${activeProject.backTransform.scale})`,
                    }}
                    className={`w-full h-full ${
                      activeProject.coverFitMode === "cover"
                        ? "object-cover"
                        : "object-contain"
                    }`}
                  />
                )}
                {activeProject.showBarcodeGuide && (
                  <div
                    style={{
                      width: `${(2.0 / (wrap.bleedIn + activeProject.trimWidthIn)) * 100}%`,
                      height: `${(1.2 / wrap.heightIn) * 100}%`,
                      right: `${(0.25 / (wrap.bleedIn + activeProject.trimWidthIn)) * 100}%`,
                      bottom: `${((wrap.bleedIn + 0.25) / wrap.heightIn) * 100}%`,
                    }}
                    className="pointer-events-none absolute border-2 border-dashed border-rose-500 bg-rose-50/85 flex items-center justify-center text-[8px] font-bold text-rose-700 text-center px-1"
                  >
                    ISBN BARCODE 2&quot;×1.2&quot;
                  </div>
                )}
                <CoverOverlayPreview project={activeProject} panel="back" />
              </div>
              <div
                style={{
                  width: `${(wrap.spineIn / wrap.widthIn) * 100}%`,
                  minWidth: "4px",
                  backgroundColor: activeProject.spineColorHex,
                  color: getContrastTextColor(activeProject.spineColorHex),
                }}
                title={`Spine width: ${wrap.spineIn.toFixed(3)}" (${wrap.spineEligibleForText ? "Text eligible" : "No spine text below 79 pages"})`}
                className="h-full flex items-center justify-center text-[9px] shrink-0 overflow-hidden"
              >
                {activeProject.drawSpineText && wrap.spineEligibleForText && (
                  <span className="-rotate-90 whitespace-nowrap font-bold">
                    {activeProject.spineText}
                  </span>
                )}
              </div>
              <div
                style={{
                  width: `${((wrap.bleedIn + activeProject.trimWidthIn) / wrap.widthIn) * 100}%`,
                }}
                className="relative h-full bg-white flex items-center justify-center overflow-hidden"
              >
                {activeProject.frontCover && (
                  <img
                    src={activeProject.frontCover.dataUrl}
                    alt="Front cover"
                    style={{
                      transform: `translate(${activeProject.frontTransform.offsetX}%, ${activeProject.frontTransform.offsetY}%) scale(${activeProject.frontTransform.scale})`,
                    }}
                    className={`w-full h-full ${
                      activeProject.coverFitMode === "cover"
                        ? "object-cover"
                        : "object-contain"
                    }`}
                  />
                )}
                <CoverOverlayPreview project={activeProject} panel="front" />
              </div>
              {showCoverGuides && (
                <>
                  {/* Trim line inset by exact KDP bleed */}
                  <div
                    style={{
                      left: `${(wrap.bleedIn / wrap.widthIn) * 100}%`,
                      right: `${(wrap.bleedIn / wrap.widthIn) * 100}%`,
                      top: `${(wrap.bleedIn / wrap.heightIn) * 100}%`,
                      bottom: `${(wrap.bleedIn / wrap.heightIn) * 100}%`,
                    }}
                    className="pointer-events-none absolute border border-indigo-500/80"
                  />
                  {/* Safe zone inset by bleed + 0.25" */}
                  <div
                    style={{
                      left: `${((wrap.bleedIn + 0.25) / wrap.widthIn) * 100}%`,
                      right: `${((wrap.bleedIn + 0.25) / wrap.widthIn) * 100}%`,
                      top: `${((wrap.bleedIn + 0.25) / wrap.heightIn) * 100}%`,
                      bottom: `${((wrap.bleedIn + 0.25) / wrap.heightIn) * 100}%`,
                    }}
                    className="pointer-events-none absolute border border-dashed border-emerald-500/80"
                  />
                </>
              )}
              {activeProject.templateOverlayDataUrl && showOverlay && (
                <img
                  src={activeProject.templateOverlayDataUrl}
                  alt="KDP template overlay"
                  className="pointer-events-none absolute inset-0 w-full h-full object-fill opacity-40"
                />
              )}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 max-w-4xl mx-auto">
              <span>
                Exact ratio {wrap.widthIn.toFixed(3)}&quot; × {wrap.heightIn.toFixed(3)}&quot; • Spine {wrap.spineIn.toFixed(3)}&quot;{" "}
                {wrap.spineEligibleForText ? "(text eligible)" : "(no spine text on thin books)"}
              </span>
              {showCoverGuides && (
                <span className="inline-flex items-center gap-3">
                  <span className="inline-flex items-center gap-1">
                    <span className="inline-block w-3 h-0.5 bg-indigo-500" /> Trim line
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="inline-block w-3 border-t border-dashed border-emerald-500" /> 0.375&quot; KDP Safe (from outer edge)
                  </span>
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-slate-700">Back Cover Pan/Zoom</p>
                  <button
                    type="button"
                    onClick={() =>
                      updateProject((p) => ({
                        ...p,
                        backTransform: { ...DEFAULT_TRANSFORM },
                      }))
                    }
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 hover:text-indigo-700"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reset
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <label className="space-y-0.5">
                    <span>Zoom ({activeProject.backTransform.scale.toFixed(2)}×)</span>
                    <input
                      type="range"
                      min={1}
                      max={2.2}
                      step={0.05}
                      value={activeProject.backTransform.scale}
                      onChange={(e) =>
                        updateProject((p) => ({
                          ...p,
                          backTransform: { ...p.backTransform, scale: Number(e.target.value) },
                        }))
                      }
                      className="w-full accent-indigo-600"
                    />
                  </label>
                  <label className="space-y-0.5">
                    <span>X ({activeProject.backTransform.offsetX}%)</span>
                    <input
                      type="range"
                      min={-40}
                      max={40}
                      value={activeProject.backTransform.offsetX}
                      onChange={(e) =>
                        updateProject((p) => ({
                          ...p,
                          backTransform: { ...p.backTransform, offsetX: Number(e.target.value) },
                        }))
                      }
                      className="w-full accent-indigo-600"
                    />
                  </label>
                  <label className="space-y-0.5">
                    <span>Y ({activeProject.backTransform.offsetY}%)</span>
                    <input
                      type="range"
                      min={-40}
                      max={40}
                      value={activeProject.backTransform.offsetY}
                      onChange={(e) =>
                        updateProject((p) => ({
                          ...p,
                          backTransform: { ...p.backTransform, offsetY: Number(e.target.value) },
                        }))
                      }
                      className="w-full accent-indigo-600"
                    />
                  </label>
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-slate-700">Front Cover Pan/Zoom</p>
                  <button
                    type="button"
                    onClick={() =>
                      updateProject((p) => ({
                        ...p,
                        frontTransform: { ...DEFAULT_TRANSFORM },
                      }))
                    }
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 hover:text-indigo-700"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reset
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <label className="space-y-0.5">
                    <span>Zoom ({activeProject.frontTransform.scale.toFixed(2)}×)</span>
                    <input
                      type="range"
                      min={1}
                      max={2.2}
                      step={0.05}
                      value={activeProject.frontTransform.scale}
                      onChange={(e) =>
                        updateProject((p) => ({
                          ...p,
                          frontTransform: { ...p.frontTransform, scale: Number(e.target.value) },
                        }))
                      }
                      className="w-full accent-indigo-600"
                    />
                  </label>
                  <label className="space-y-0.5">
                    <span>X ({activeProject.frontTransform.offsetX}%)</span>
                    <input
                      type="range"
                      min={-40}
                      max={40}
                      value={activeProject.frontTransform.offsetX}
                      onChange={(e) =>
                        updateProject((p) => ({
                          ...p,
                          frontTransform: { ...p.frontTransform, offsetX: Number(e.target.value) },
                        }))
                      }
                      className="w-full accent-indigo-600"
                    />
                  </label>
                  <label className="space-y-0.5">
                    <span>Y ({activeProject.frontTransform.offsetY}%)</span>
                    <input
                      type="range"
                      min={-40}
                      max={40}
                      value={activeProject.frontTransform.offsetY}
                      onChange={(e) =>
                        updateProject((p) => ({
                          ...p,
                          frontTransform: { ...p.frontTransform, offsetY: Number(e.target.value) },
                        }))
                      }
                      className="w-full accent-indigo-600"
                    />
                  </label>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="flex items-center gap-2 font-semibold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={activeProject.coverText.enabled}
                    onChange={(e) =>
                      updateProject((p) => ({
                        ...p,
                        coverText: { ...p.coverText, enabled: e.target.checked },
                      }))
                    }
                  />
                  Bake Optional Cover Typography &amp; Age Badge into PDF
                </label>
                {activeProject.coverText.enabled && (
                  <div className="flex flex-wrap items-center gap-4">
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(activeProject.coverText.textBackdrop)}
                        onChange={(e) =>
                          updateProject((p) => ({
                            ...p,
                            coverText: {
                              ...p.coverText,
                              textBackdrop: e.target.checked,
                            },
                          }))
                        }
                      />
                      <span>Smart contrast backdrop</span>
                    </label>
                    <label className="flex items-center gap-1.5">
                      <span>Text Color:</span>
                      <input
                        type="color"
                        value={activeProject.coverText.textColorHex}
                        onChange={(e) =>
                          updateProject((p) => ({
                            ...p,
                            coverText: {
                              ...p.coverText,
                              textColorHex: e.target.value,
                            },
                          }))
                        }
                        className="h-6 w-8 rounded border cursor-pointer"
                      />
                    </label>
                  </div>
                )}
              </div>
              {activeProject.coverText.enabled && (
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <label className="space-y-1">
                    <span className="font-medium text-slate-600">Title Position</span>
                    <select
                      value={activeProject.coverText.titlePosition}
                      onChange={(e) =>
                        updateProject((p) => ({
                          ...p,
                          coverText: {
                            ...p.coverText,
                            titlePosition: e.target.value as "top" | "center" | "bottom",
                          },
                        }))
                      }
                      className="w-full border border-slate-300 rounded-lg px-2 py-1.5 bg-white"
                    >
                      <option value="top">Top</option>
                      <option value="center">Center</option>
                      <option value="bottom">Bottom</option>
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="font-medium text-slate-600">Age Badge</span>
                    <input
                      value={activeProject.coverText.ageBadge}
                      onChange={(e) =>
                        updateProject((p) => ({
                          ...p,
                          coverText: { ...p.coverText, ageBadge: e.target.value },
                        }))
                      }
                      placeholder="AGES 3–5"
                      className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-medium text-slate-600">Back Look-Inside Thumbs</span>
                    <select
                      value={activeProject.coverText.backSampleCount}
                      onChange={(e) =>
                        updateProject((p) => ({
                          ...p,
                          coverText: {
                            ...p.coverText,
                            backSampleCount: Number(e.target.value),
                          },
                        }))
                      }
                      className="w-full border border-slate-300 rounded-lg px-2 py-1.5 bg-white"
                    >
                      <option value={0}>None (0)</option>
                      <option value={2}>2 Sample Pages</option>
                      <option value={4}>4 Sample Pages</option>
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="font-medium text-slate-600">Title Scale ({activeProject.coverText.titleScale.toFixed(1)}×)</span>
                    <input
                      type="range"
                      min={0.7}
                      max={1.4}
                      step={0.05}
                      value={activeProject.coverText.titleScale}
                      onChange={(e) =>
                        updateProject((p) => ({
                          ...p,
                          coverText: {
                            ...p.coverText,
                            titleScale: Number(e.target.value),
                          },
                        }))
                      }
                      className="w-full accent-indigo-600 mt-1.5"
                    />
                  </label>
                  <label className="space-y-1 sm:col-span-4">
                    <span className="font-medium text-slate-600">Back Cover Blurb</span>
                    <input
                      value={activeProject.coverText.backBlurb}
                      onChange={(e) =>
                        updateProject((p) => ({
                          ...p,
                          coverText: { ...p.coverText, backBlurb: e.target.value },
                        }))
                      }
                      className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
                    />
                  </label>
                </div>
              )}

              {/* Custom EAN-13 ISBN Barcode */}
              <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center gap-3">
                <label className="flex items-center gap-2 font-semibold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={activeProject.customIsbn.enabled}
                    onChange={(e) =>
                      updateProject((p) => ({
                        ...p,
                        customIsbn: { ...p.customIsbn, enabled: e.target.checked },
                      }))
                    }
                  />
                  Embed Own EAN-13 ISBN Barcode in Back Cover PDF
                </label>
                {activeProject.customIsbn.enabled && (
                  <>
                    <input
                      value={activeProject.customIsbn.isbn13}
                      onChange={(e) =>
                        updateProject((p) => ({
                          ...p,
                          customIsbn: { ...p.customIsbn, isbn13: e.target.value },
                        }))
                      }
                      placeholder="9781234567897"
                      className="border border-slate-300 rounded-lg px-2.5 py-1 bg-white font-mono"
                    />
                    {(() => {
                      const check = validateIsbn13(activeProject.customIsbn.isbn13);
                      return (
                        <span
                          className={`font-semibold ${
                            check.valid ? "text-emerald-700" : "text-rose-600"
                          }`}
                        >
                          {check.valid ? "Valid ISBN-13" : check.reason}
                        </span>
                      );
                    })()}
                  </>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={Boolean(busyLabel)}
                onClick={() =>
                  requestGatedExport({ kind: "cover", mode: "upload" })
                }
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
              >
                <Download className="h-4 w-4" />
                Export Clean KDP Upload PDF
              </button>
              <button
                type="button"
                disabled={Boolean(busyLabel)}
                onClick={() =>
                  requestGatedExport({ kind: "cover", mode: "proof" })
                }
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-300 text-sm font-medium hover:bg-slate-50"
              >
                <FileCheck2 className="h-4 w-4" />
                Export Proof PDF (Guides + Barcode)
              </button>
              <label className="inline-flex items-center gap-2 text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
                <span className="font-medium">PDF Size:</span>
                <select
                  value={activeProject.coverPdfQuality || "jpeg92"}
                  onChange={(e) =>
                    updateProject((p) => ({
                      ...p,
                      coverPdfQuality: e.target.value as CoverPdfQuality,
                    }))
                  }
                  className="bg-transparent font-semibold text-slate-800 focus:outline-none"
                >
                  <option value="jpeg92">Fast JPEG 92% (~1–2 MB, KDP Recommended)</option>
                  <option value="png">Lossless PNG (~15–25 MB)</option>
                </select>
              </label>
            </div>

            <Cover3DMockup
              project={activeProject}
              onOpenAPlus={() => setShowAPlusModal(true)}
              onExported={(filename) => {
                recordExport(activeProject.id, filename, "3D Mockup PNG", 1);
                setBanner({ tone: "ok", text: `Exported ${filename}.` });
              }}
            />
          </section>
        )}

        {section === "quality-check" && (
          <div dir="ltr" className="space-y-4 text-left">
            <ReadinessScoreCard
              project={activeProject}
              onAutoFixAll={() => void handleAutoFixAll()}
            />
            <section className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-3 shadow-2xs">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-indigo-600" />
                Pre-Flight Quality Check (DPI, Safe Margins, Duplicates, AI Disclosure)
              </h2>
            {qaFindings.map((f) => (
              <div
                key={f.id}
                className={`rounded-xl border px-4 py-3 flex items-center justify-between gap-4 text-sm ${
                  f.severity === "pass"
                    ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                    : f.severity === "error"
                      ? "bg-rose-50 border-rose-200 text-rose-900"
                      : "bg-amber-50 border-amber-200 text-amber-900"
                }`}
              >
                <div>
                  <p className="font-semibold">{f.title}</p>
                  <p className="text-xs opacity-85">{f.detail}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (typeof f.pageIndex === "number") {
                      setHighlightPage(f.pageIndex);
                      setTriageStartIndex(f.pageIndex);
                    } else {
                      setSection(f.targetSection);
                    }
                  }}
                  className="px-3 py-1.5 rounded-lg bg-white border text-xs font-medium shrink-0 hover:bg-slate-50"
                >
                  {typeof f.pageIndex === "number" ? "Inspect" : "Fix"}
                </button>
              </div>
            ))}
            </section>
          </div>
        )}

        {section === "listing-seo" && (
          <div dir="ltr" className="text-left">
            <BusinessSuitePanel
              project={activeProject}
              onUpdate={updateProject}
              onOpenAmazonPreview={() => setShowAmazonModal(true)}
              onOpenAiStudio={() => setShowAiModal(true)}
              onDownloadPacket={(filename) => {
                recordExport(activeProject.id, filename, "KDP Upload Sheet", 1);
                setBanner({ tone: "ok", text: `Downloaded ${filename}.` });
              }}
            />
          </div>
        )}

        {section === "downloads" && (
          <section dir="ltr" className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-4 shadow-2xs text-left">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold flex items-center gap-2">
                  <FileArchive className="h-5 w-5 text-indigo-600" />
                  Downloads &amp; Backup Packet
                </h2>
                <p className="text-xs text-slate-500">
                  Backup ZIP includes all illustrations, manifest.json, listing-seo.json, and kdp-upload-sheet.txt.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => importBundleInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-50"
                >
                  <FileJson className="h-4 w-4 text-indigo-600" />
                  Import .json
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const blob = buildShareableProofHtmlBlob(activeProject);
                    const fn = "client-proof-review.html";
                    triggerBlobDownload(blob, fn);
                    setBanner({
                      tone: "ok",
                      text: "Downloaded standalone HTML proof packet you can share with clients or editors.",
                    });
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-800 text-xs font-semibold hover:bg-indigo-100"
                >
                  <Share2 className="h-4 w-4" />
                  Client Proof (.html)
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (!currentUser) return;
                    const blob = buildProjectBundleBlob(activeProject);
                    const fn = `${activeProject.id}.kdpstudio.json`;
                    const res = await uploadCloudAsset(currentUser.id, fn, blob);
                    setBanner(
                      res.ok
                        ? { tone: "ok", text: `Uploaded snapshot "${fn}" to Supabase Storage.` }
                        : {
                            tone: "warn",
                            text: res.error || "Run supabase/schema.sql to enable Storage uploads.",
                          }
                    );
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-50"
                >
                  <Cloud className="h-4 w-4 text-sky-600" />
                  Backup to Cloud
                </button>
                <button
                  type="button"
                  onClick={() => void handleExportProjectBundle()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-50"
                >
                  <FileJson className="h-4 w-4 text-emerald-600" />
                  Export Portable .json
                </button>
                <button
                  type="button"
                  onClick={() => requestGatedExport({ kind: "zip" })}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-medium hover:bg-slate-800"
                >
                  <Download className="h-4 w-4" />
                  Download Full Backup ZIP
                </button>
              </div>
            </div>
            {currentUser && (
              <CloudAssetsPanel
                userId={currentUser.id}
                onRestoredJson={(file) => void handleImportProjectBundle(file)}
              />
            )}
            <div className="divide-y divide-slate-100">
              {activeProject.exports.length === 0 ? (
                <p className="text-xs text-slate-500 py-4">
                  No exports recorded yet for this project.
                </p>
              ) : (
                activeProject.exports.map((ex) => (
                  <div
                    key={ex.id}
                    className="py-3 flex justify-between text-sm gap-4"
                  >
                    <span>
                      <strong>{ex.filename}</strong> ({ex.kind}, {ex.pages}p)
                    </span>
                    <span className="text-xs text-slate-500">{ex.createdAt}</span>
                  </div>
                ))
              )}
            </div>
          </section>
        )}

        {showSpreadPreview && (
          <SpreadPreview
            project={activeProject}
            imagesOnly={imagesOnlyInterior}
            onClose={() => setShowSpreadPreview(false)}
          />
        )}

        {triageStartIndex !== null && (
          <TriageModal
            project={activeProject}
            startIndex={triageStartIndex}
            onToggleApprove={setPageApproved}
            onReplaceAsset={replacePageAsset}
            onOpenRepairStudio={(asset) => setRepairAsset(asset)}
            onDelete={removePageById}
            onClose={() => setTriageStartIndex(null)}
          />
        )}

        {repairAsset && (
          <ImageRepairModal
            asset={repairAsset}
            trimWidthIn={activeProject.trimWidthIn}
            trimHeightIn={activeProject.trimHeightIn}
            onSave={(repaired) => {
              replacePageAsset(repairAsset.id, repaired);
              setBanner({
                tone: "ok",
                text: `Saved repaired image "${repaired.name}" (${repaired.widthPx}×${repaired.heightPx}px). Press Ctrl+Z to undo.`,
              });
            }}
            onClose={() => setRepairAsset(null)}
          />
        )}

        {coverTouchUpTarget &&
          (coverTouchUpTarget === "front"
            ? activeProject.frontCover
            : activeProject.backCover) && (
            <CoverTouchUpModal
              asset={
                (coverTouchUpTarget === "front"
                  ? activeProject.frontCover
                  : activeProject.backCover)!
              }
              label={
                coverTouchUpTarget === "front" ? "Front Cover" : "Back Cover"
              }
              targetWidthPx={Math.round(
                (activeProject.trimWidthIn + wrap.bleedIn) * 300
              )}
              targetHeightPx={Math.round(
                (activeProject.trimHeightIn + wrap.bleedIn * 2) * 300
              )}
              onSave={(updated) => {
                updateProject((p) => ({
                  ...p,
                  ...(coverTouchUpTarget === "front"
                    ? { frontCover: updated }
                    : { backCover: updated }),
                }));
                setBanner({
                  tone: "ok",
                  text: `Saved touched-up ${
                    coverTouchUpTarget === "front" ? "front" : "back"
                  } cover (${updated.widthPx}×${updated.heightPx}px). Press Ctrl+Z to undo.`,
                });
              }}
              onClose={() => setCoverTouchUpTarget(null)}
            />
          )}

        {showDuplicateModal && (
          <DuplicateInspectorModal
            project={activeProject}
            onSkipPage={(pageId) => setPageApproved(pageId, false)}
            onDeletePage={removePageById}
            onAutoSkipExact={handleAutoSkipExactDuplicates}
            onClose={() => setShowDuplicateModal(false)}
          />
        )}

        {showAPlusModal && (
          <APlusBannerModal
            project={activeProject}
            onExported={(filename) => {
              recordExport(activeProject.id, filename, "3D Mockup PNG", 1);
              setBanner({ tone: "ok", text: `Downloaded ${filename}.` });
            }}
            onClose={() => setShowAPlusModal(false)}
          />
        )}

        {showActivityModal && (
          <ActivityStudioModal
            project={activeProject}
            onInsertPages={(assets) => {
              updateProject((prev) => ({
                ...prev,
                pages: [...prev.pages, ...assets],
              }));
              setBanner({
                tone: "ok",
                text: `Generated and added ${assets.length} activity page(s)!`,
              });
            }}
            onClose={() => setShowActivityModal(false)}
          />
        )}

        {showAiModal && (
          <AiStudioModal
            project={activeProject}
            onApplyUpdate={updateProject}
            onToast={(text) => setBanner({ tone: "ok", text })}
            onJumpToListing={() => setSection("listing-seo")}
            onClose={() => setShowAiModal(false)}
          />
        )}

        {showAmazonModal && (
          <AmazonPreviewModal
            project={activeProject}
            onClose={() => setShowAmazonModal(false)}
          />
        )}

        {showPalette && (
          <CommandPalette
            actions={paletteActions}
            onClose={() => setShowPalette(false)}
          />
        )}

        {pendingExport && (
          <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="w-full max-w-lg rounded-3xl bg-white border border-slate-200 shadow-2xl p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    KDP Pre-Download Approval Check
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Review results before downloading your export file.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPendingExport(null)}
                  className="p-1.5 rounded-lg hover:bg-slate-100"
                  aria-label="Close checker"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-center text-xs">
                <div className="rounded-xl bg-slate-50 border p-3">
                  <div className="text-slate-500">Approved</div>
                  <div className="text-base font-bold text-slate-900">
                    {kdpGate.approvedPagesCount}/{kdpGate.totalPagesCount}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 border p-3">
                  <div className="text-slate-500">Errors</div>
                  <div className="text-base font-bold text-rose-600">
                    {kdpGate.errors.length}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 border p-3">
                  <div className="text-slate-500">Warnings</div>
                  <div className="text-base font-bold text-amber-600">
                    {kdpGate.warnings.length}
                  </div>
                </div>
              </div>

              <div className="space-y-2 max-h-56 overflow-y-auto">
                {pendingExport.kind === "interior" &&
                  kdpGate.errors.map((err) => (
                    <div
                      key={err.id}
                      className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-900"
                    >
                      <p className="font-semibold">Blocked: {err.title}</p>
                      <p className="opacity-85 mt-0.5">{err.detail}</p>
                    </div>
                  ))}
                {pendingExport.kind === "cover" &&
                  (!kdpGate.hasFrontCover || !kdpGate.hasBackCover) && (
                    <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-900">
                      <p className="font-semibold">
                        Blocked: Cover artwork incomplete
                      </p>
                      <p className="opacity-85 mt-0.5">
                        Attach both front and back cover images before exporting.
                      </p>
                    </div>
                  )}
                {pendingExport.kind === "cover" && kdpGate.spineTextBlocked && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-900">
                    <p className="font-semibold">
                      Blocked: Spine text not eligible
                    </p>
                    <p className="opacity-85 mt-0.5">
                      Disable spine text or increase page count before exporting
                      the wrap cover.
                    </p>
                  </div>
                )}
                {kdpGate.warnings.map((warn) => (
                  <div
                    key={warn.id}
                    className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900"
                  >
                    <p className="font-semibold">Warning: {warn.title}</p>
                    <p className="opacity-85 mt-0.5">{warn.detail}</p>
                  </div>
                ))}
              </div>

              {!hardBlock && kdpGate.warnings.length > 0 && (
                <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={acknowledgeWarnings}
                    onChange={(e) => setAcknowledgeWarnings(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>
                    I reviewed the KDP warnings above and approve downloading
                    anyway.
                  </span>
                </label>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    const target =
                      pendingExport.kind === "cover"
                        ? "cover-designer"
                        : "illustrations";
                    setPendingExport(null);
                    setSection(target);
                  }}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold hover:bg-slate-50"
                >
                  Fix Issues
                </button>
                <button
                  type="button"
                  disabled={
                    Boolean(hardBlock) ||
                    (kdpGate.warnings.length > 0 && !acknowledgeWarnings)
                  }
                  onClick={() => void runPendingExport(pendingExport)}
                  className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Approve &amp; Download
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
