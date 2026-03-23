import { createDemoState, extractLinks, markdownToHtml, createNote } from "./app";
import type { Note, VaultState } from "./types";

declare global {
  interface Window {
    __TAURI__?: {
      core?: {
        invoke<T>(command: string, payload?: Record<string, unknown>): Promise<T>;
      };
    };
  }
}

type StateWithVault = VaultState & {
  vaultPath?: string;
};

const tauriCore = window.__TAURI__?.core;
const storageKey = "obsi.vault";

export function loadState(): StateWithVault {
  const saved = window.localStorage.getItem(storageKey);
  if (!saved) {
    return createDemoState();
  }

  const parsed = JSON.parse(saved) as StateWithVault;
  parsed.notes = parsed.notes.map((note, index) => ({
    id: note.id || note.filePath || `note-${index + 1}`,
    filePath: note.filePath || null,
    title: note.title || `Untitled ${index + 1}`,
    content: note.content || "",
    tags: Array.isArray(note.tags) ? note.tags : [],
    updatedAt: note.updatedAt || new Date().toISOString(),
    links: extractLinks(note.content || "")
  }));
  return parsed;
}

export async function saveActiveNote(state: StateWithVault, active: Note | null) {
  if (!active) {
    return;
  }

  if (tauriCore && state.vaultPath) {
    const savedPath = await tauriCore.invoke<string>("save_note", {
      vaultPath: state.vaultPath,
      noteName: active.title,
      payload: { title: active.title, content: active.content, currentPath: active.filePath }
    });
    active.filePath = savedPath;
    active.id = savedPath;
  }

  window.localStorage.setItem(storageKey, JSON.stringify(state));
}

export function createFreshNote(state: StateWithVault) {
  const note = createNote(Date.now(), `Untitled ${state.notes.length + 1}`);
  note.links = extractLinks(note.content);
  return note;
}

export { markdownToHtml };
