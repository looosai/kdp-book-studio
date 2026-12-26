import { normalizeProject, type BookProjectV2 } from "./studio-types";

const DB_NAME = "kdp_book_studio_v3_multiuser";
const DB_VERSION = 1;
const STORE_NAME = "user_projects";

interface StoredProjectRow {
  storageKey: string;
  ownerId: string;
  project: BookProjectV2;
}

function makeStorageKey(ownerId: string, projectId: string): string {
  return `${ownerId}::${projectId}`;
}

function requestError(err: DOMException | null, fallback: string): Error {
  return err ?? new Error(fallback);
}

function openStudioDb(): Promise<IDBDatabase | null> {
  if (typeof window === "undefined" || !("indexedDB" in window)) {
    return Promise.resolve(null);
  }

  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, {
          keyPath: "storageKey",
        });
        store.createIndex("by_owner", "ownerId", { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(requestError(request.error, "IndexedDB open failed"));
  });
}

export async function loadProjectsForUserFromDb(
  ownerId: string
): Promise<BookProjectV2[]> {
  try {
    const db = await openStudioDb();
    if (!db) return [];

    return await new Promise<BookProjectV2[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const index = tx.objectStore(STORE_NAME).index("by_owner");
      const req = index.getAll(ownerId);

      req.onsuccess = () => {
        const rows = Array.isArray(req.result)
          ? (req.result as StoredProjectRow[])
          : [];
        const projects = rows.map((r) => normalizeProject(r.project));
        projects.sort((a, b) =>
          (b.updatedAt || "").localeCompare(a.updatedAt || "")
        );
        resolve(projects);
      };
      req.onerror = () =>
        reject(requestError(req.error, "IndexedDB read failed"));
      tx.onabort = () =>
        reject(requestError(tx.error, "IndexedDB read aborted"));
    });
  } catch (err) {
    console.warn("loadProjectsForUserFromDb failed:", err);
    return [];
  }
}

export async function saveProjectForUserToDb(
  ownerId: string,
  project: BookProjectV2
): Promise<boolean> {
  try {
    const db = await openStudioDb();
    if (!db) return false;

    const row: StoredProjectRow = {
      storageKey: makeStorageKey(ownerId, project.id),
      ownerId,
      project,
    };

    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(row);

      req.onsuccess = () => resolve();
      req.onerror = () =>
        reject(requestError(req.error, "IndexedDB write failed"));
      tx.onabort = () =>
        reject(requestError(tx.error, "IndexedDB write aborted"));
    });
    return true;
  } catch (err) {
    console.warn("saveProjectForUserToDb failed:", err);
    return false;
  }
}

export async function deleteProjectForUserFromDb(
  ownerId: string,
  projectId: string
): Promise<boolean> {
  try {
    const db = await openStudioDb();
    if (!db) return false;

    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(makeStorageKey(ownerId, projectId));

      req.onsuccess = () => resolve();
      req.onerror = () =>
        reject(requestError(req.error, "IndexedDB delete failed"));
      tx.onabort = () =>
        reject(requestError(tx.error, "IndexedDB delete aborted"));
    });
    return true;
  } catch (err) {
    console.warn("deleteProjectForUserFromDb failed:", err);
    return false;
  }
}