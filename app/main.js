import {
  createDemoState,
  createNote,
  escapeHtml,
  extractLinks,
  extractTags,
  markdownToHtml,
  normalizeState
} from "./core.js";

const storageKey = "obsi.vault";
const tauriCore = globalThis.__TAURI__?.core;

const elements = {
  editor: document.querySelector("#editor-input"),
  graph: document.querySelector("#graph"),
  heroSummary: document.querySelector("#hero-summary"),
  heroTitle: document.querySelector("#hero-title"),
  linkCount: document.querySelector("#link-count"),
  newButton: document.querySelector("#new-note-button"),
  noteCount: document.querySelector("#note-count"),
  noteList: document.querySelector("#note-list"),
  openVaultButton: document.querySelector("#open-vault-button"),
  preview: document.querySelector("#preview"),
  previewHeading: document.querySelector("#preview-heading"),
  saveButton: document.querySelector("#save-button"),
  search: document.querySelector("#search-input"),
  storageMode: document.querySelector("#storage-mode"),
  tags: document.querySelector("#tags-input"),
  template: document.querySelector("#note-item-template"),
  title: document.querySelector("#title-input"),
  togglePreviewButton: document.querySelector("#toggle-preview-button"),
  updatedAt: document.querySelector("#updated-at"),
  vaultName: document.querySelector("#vault-name")
};

let state = loadState();
let previewVisible = true;
render();
bindEvents();

function loadState() {
  const saved = globalThis.localStorage.getItem(storageKey);
  if (!saved) {
    const demo = createDemoState();
    persistState(demo);
    return demo;
  }

  return normalizeState(JSON.parse(saved));
}

function persistState(nextState) {
  globalThis.localStorage.setItem(storageKey, JSON.stringify(nextState));
}

function getActiveNote() {
  return state.notes.find((note) => note.id === state.activeNoteId) || null;
}

function render() {
  const active = getActiveNote();
  const query = elements.search.value.trim().toLowerCase();
  const filteredNotes = state.notes.filter((note) => {
    if (!query) {
      return true;
    }
    return [note.title, note.content, note.tags.join(" ")].some((value) =>
      value.toLowerCase().includes(query)
    );
  });

  elements.noteCount.textContent = String(state.notes.length);
  elements.noteList.innerHTML = "";
  filteredNotes
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
    .forEach((note) => {
      const fragment = elements.template.content.cloneNode(true);
      const button = fragment.querySelector(".note-item");
      button.dataset.noteId = note.id;
      if (note.id === state.activeNoteId) {
        button.classList.add("is-active");
      }
      fragment.querySelector(".note-item__title").textContent = note.title;
      fragment.querySelector(".note-item__meta").textContent = `${formatDate(note.updatedAt)} - ${note.tags
        .map((tag) => `#${tag}`)
        .join(" ")}`;
      elements.noteList.appendChild(fragment);
    });

  if (!active) {
    elements.previewHeading.textContent = "Nothing selected";
    elements.preview.innerHTML = "";
    elements.graph.innerHTML = "";
    return;
  }

  elements.title.value = active.title;
  elements.editor.value = active.content;
  elements.tags.value = active.tags.map((tag) => `#${tag}`).join(" ");
  elements.previewHeading.textContent = active.title;
  elements.preview.innerHTML = markdownToHtml(active.content);
  elements.linkCount.textContent = `${active.links.length} links`;
  elements.updatedAt.textContent = formatDate(active.updatedAt);
  elements.heroTitle.textContent = active.title;
  elements.heroSummary.textContent = summarize(active.content);
  elements.vaultName.textContent = state.vaultName;
  elements.storageMode.textContent = tauriCore && state.vaultPath ? "Local vault" : "Browser storage";
  renderGraph(active);
}

function renderGraph(active) {
  const linked = active.links
    .map((link) => state.notes.find((note) => note.title === link.target))
    .filter(Boolean);
  const backlinks = state.notes.filter(
    (note) => note.id !== active.id && note.links.some((link) => link.target === active.title)
  );

  const nodes = [
    { title: active.title, meta: "Current note" },
    ...linked.map((note) => ({ title: note.title, meta: "Outgoing link" })),
    ...backlinks.map((note) => ({ title: note.title, meta: "Backlink" }))
  ];

  elements.graph.innerHTML = nodes
    .map(
      (node) => `
        <div class="graph-node">
          <strong>${escapeHtml(node.title)}</strong>
          <span>${node.meta}</span>
        </div>
      `
    )
    .join("");
}

function bindEvents() {
  elements.noteList.addEventListener("click", (event) => {
    const button = event.target.closest(".note-item");
    if (!button) {
      return;
    }
    state.activeNoteId = button.dataset.noteId;
    render();
  });

  elements.newButton.addEventListener("click", () => {
    createAndSelectNote().catch((error) => {
      console.error(error);
      elements.storageMode.textContent = "Create error";
    });
  });

  elements.openVaultButton.addEventListener("click", async () => {
    if (!tauriCore) {
      elements.storageMode.textContent = "Tauri unavailable";
      return;
    }

    try {
      const selectedPath = await tauriCore.invoke("choose_vault");
      if (!selectedPath) {
        return;
      }

      state.vaultName = selectedPath.split(/[/\\]/).filter(Boolean).pop() || "Vault";
      state.vaultPath = selectedPath;
      await syncFromVault(selectedPath);
      await saveState();
    } catch (error) {
      console.error(error);
      elements.storageMode.textContent = "Vault error";
    }
  });

  elements.saveButton.addEventListener("click", () => {
    saveCurrentNote();
  });

  elements.title.addEventListener("input", () => syncEditorState());
  elements.editor.addEventListener("input", () => syncEditorState());
  elements.tags.addEventListener("input", () => syncEditorState());
  elements.search.addEventListener("input", () => render());

  elements.togglePreviewButton.addEventListener("click", () => {
    previewVisible = !previewVisible;
    document.querySelector(".panel--preview").style.display = previewVisible ? "flex" : "none";
  });

  elements.preview.addEventListener("click", (event) => {
    const link = event.target.closest("[data-note-link]");
    if (!link) {
      return;
    }
    event.preventDefault();
    const note = state.notes.find((entry) => entry.title === link.dataset.noteLink);
    if (note) {
      state.activeNoteId = note.id;
      render();
    }
  });

  document.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
      event.preventDefault();
      saveCurrentNote();
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "n") {
      event.preventDefault();
      elements.newButton.click();
    }
  });
}

function syncEditorState() {
  const active = getActiveNote();
  if (!active) {
    return;
  }

  active.title = elements.title.value.trim() || "Untitled note";
  active.content = elements.editor.value;
  active.tags = elements.tags.value
    .split(/\s+/)
    .map((tag) => tag.replace(/^#/, "").trim())
    .filter(Boolean);
  active.updatedAt = new Date().toISOString();
  active.links = extractLinks(active.content);
  render();
}

function saveCurrentNote() {
  syncEditorState();
  saveState().catch((error) => {
    console.error(error);
    elements.storageMode.textContent = "Save error";
  });
}

async function saveState() {
  if (tauriCore && state.vaultPath) {
    const active = getActiveNote();
    if (active) {
      const savedPath = await tauriCore.invoke("save_note", {
        vaultPath: state.vaultPath,
        noteName: active.title,
        payload: {
          title: active.title,
          content: active.content,
          currentPath: active.filePath
        }
      });
      active.filePath = savedPath;
      active.id = savedPath;
      state.activeNoteId = savedPath;
    }
  }
  persistState(state);
  render();
}

function formatDate(value) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(value));
}

function summarize(content) {
  return content.replace(/^#+\s+/gm, "").replace(/\[\[|\]\]/g, "").slice(0, 90) || "Empty note";
}

async function syncFromVault(vaultPath) {
  const entries = await tauriCore.invoke("list_entries", { vaultPath });
  const markdownFiles = entries.filter((entry) => !entry.is_dir && entry.name.endsWith(".md"));
  const notes = [];

  for (const entry of markdownFiles) {
    const content = await tauriCore.invoke("load_note", { path: entry.path });
    const lines = content.split(/\r?\n/);
    const titleLine = lines.find((line) => line.startsWith("# "));
    const title = titleLine ? titleLine.replace(/^# /, "").trim() : entry.name.replace(/\.md$/, "");
    notes.push({
      id: entry.path,
      filePath: entry.path,
      title,
      content,
      tags: extractTags(content),
      updatedAt: entry.modified_at ? new Date(entry.modified_at * 1000).toISOString() : new Date().toISOString(),
      links: extractLinks(content)
    });
  }

  if (notes.length === 0) {
    const defaultTitle = "Welcome";
    const createdPath = await tauriCore.invoke("create_note", { vaultPath, noteName: defaultTitle });
    const note = createNote(Date.now(), defaultTitle);
    note.id = createdPath;
    note.filePath = createdPath;
    notes.push(note);
  }

  state.notes = notes;
  state.activeNoteId = notes[0].id;
}

async function createAndSelectNote() {
  const nextNote = createNote(Date.now(), `Untitled ${state.notes.length + 1}`);

  if (tauriCore && state.vaultPath) {
    const createdPath = await tauriCore.invoke("create_note", {
      vaultPath: state.vaultPath,
      noteName: nextNote.title
    });
    nextNote.id = createdPath;
    nextNote.filePath = createdPath;
  }

  nextNote.links = extractLinks(nextNote.content);
  state.notes.unshift(nextNote);
  state.activeNoteId = nextNote.id;
  await saveState();
}
