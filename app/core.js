export function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    };
    return entities[character] || character;
  });
}

export function extractLinks(content) {
  return Array.from(content.matchAll(/\[\[([^\]]+)\]\]/g)).map((match) => ({
    target: match[1].trim()
  }));
}

export function extractTags(content) {
  const tags = new Set();
  for (const match of content.matchAll(/(?:^|\s)#([\p{L}\p{N}_-]+)/gu)) {
    tags.add(match[1]);
  }
  return Array.from(tags);
}

export function markdownToHtml(markdown) {
  const escaped = escapeHtml(markdown);
  return escaped
    .replace(/^### (.*)$/gm, "<h3>$1</h3>")
    .replace(/^## (.*)$/gm, "<h2>$1</h2>")
    .replace(/^# (.*)$/gm, "<h1>$1</h1>")
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.*?)\*/g, "<em>$1</em>")
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\[\[([^\]]+)\]\]/g, (_, target) => {
      const safeTarget = escapeHtml(target);
      return `<a href="#" data-note-link="${safeTarget}">${safeTarget}</a>`;
    })
    .replace(/^- (.*)$/gm, "<li>$1</li>")
    .replace(/(<li>.*<\/li>)/gs, "<ul>$1</ul>")
    .split(/\n{2,}/)
    .map((chunk) => {
      if (chunk.startsWith("<h") || chunk.startsWith("<ul>")) {
        return chunk;
      }
      return `<p>${chunk.replace(/\n/g, "<br />")}</p>`;
    })
    .join("");
}

export function createNote(seed, title = "Untitled note") {
  const now = new Date().toISOString();
  return {
    id: `note-${seed}`,
    filePath: null,
    title,
    content: "# " + title + "\n\nStart writing here. Use [[Wiki Links]] to connect notes.",
    tags: ["draft"],
    updatedAt: now,
    links: []
  };
}

export function createDemoState() {
  const notes = [
    createNote(1, "Project Atlas"),
    {
      id: "note-2",
      filePath: null,
      title: "Design language",
      content:
        "# Design language\n\n- Cinematic gradients\n- Dense information blocks\n- Fast keyboard-first editing\n\nRelated to [[Project Atlas]].",
      tags: ["design", "ui"],
      updatedAt: new Date(Date.now() - 1000 * 60 * 60).toISOString(),
      links: [{ target: "Project Atlas" }]
    },
    {
      id: "note-3",
      filePath: null,
      title: "Weekly review",
      content:
        "# Weekly review\n\nWins:\n- Local vault flow feels instant.\n- Split editor/preview improves focus.\n\nNext: connect [[Design language]].",
      tags: ["review"],
      updatedAt: new Date(Date.now() - 1000 * 60 * 150).toISOString(),
      links: [{ target: "Design language" }]
    }
  ];

  notes.forEach((note) => {
    note.links = extractLinks(note.content);
  });

  return {
    notes,
    activeNoteId: notes[0].id,
    vaultName: "Browser vault",
    vaultPath: null
  };
}

export function normalizeState(nextState) {
  const normalized = {
    notes: Array.isArray(nextState.notes) ? nextState.notes : [],
    activeNoteId: nextState.activeNoteId ?? null,
    vaultName: nextState.vaultName || "Browser vault",
    vaultPath: nextState.vaultPath || null
  };

  normalized.notes = normalized.notes.map((note, index) => ({
    id: note.id || note.filePath || `note-${index + 1}`,
    filePath: note.filePath || null,
    title: note.title || `Untitled ${index + 1}`,
    content: note.content || "",
    tags: Array.isArray(note.tags) ? note.tags : [],
    updatedAt: note.updatedAt || new Date().toISOString(),
    links: extractLinks(note.content || "")
  }));

  if (!normalized.notes.some((note) => note.id === normalized.activeNoteId)) {
    normalized.activeNoteId = normalized.notes[0]?.id ?? null;
  }

  return normalized;
}
