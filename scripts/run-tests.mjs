import assert from "node:assert/strict";
import {
  createDemoState,
  createNote,
  escapeHtml,
  extractLinks,
  extractTags,
  markdownToHtml,
  normalizeState
} from "../app/core.js";

function run(name, fn) {
  try {
    fn();
    console.log(`PASS ${name}`);
  } catch (error) {
    console.error(`FAIL ${name}`);
    throw error;
  }
}

run("escapeHtml escapes dangerous characters", () => {
  assert.equal(escapeHtml(`<script>alert("x")</script>`), "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;");
});

run("extractLinks returns wiki link targets", () => {
  assert.deepEqual(extractLinks("A [[First Note]] and [[Second]]"), [
    { target: "First Note" },
    { target: "Second" }
  ]);
});

run("extractTags supports latin and cyrillic tags", () => {
  assert.deepEqual(extractTags("test #alpha text #тег #alpha"), ["alpha", "тег"]);
});

run("markdownToHtml escapes raw html before formatting", () => {
  const html = markdownToHtml("# Title\n\n<script>bad()</script>\n\n[[Safe]]");
  assert.match(html, /<h1>Title<\/h1>/);
  assert.doesNotMatch(html, /<script>/);
  assert.match(html, /&lt;script&gt;bad\(\)&lt;\/script&gt;/);
  assert.match(html, /data-note-link="Safe"/);
});

run("createNote creates a draft note shape", () => {
  const note = createNote(42, "Hello");
  assert.equal(note.id, "note-42");
  assert.equal(note.filePath, null);
  assert.equal(note.title, "Hello");
});

run("createDemoState provides an active note and normalized links", () => {
  const state = createDemoState();
  assert.equal(state.notes.length, 3);
  assert.ok(state.activeNoteId);
  assert.ok(state.notes.every((note) => Array.isArray(note.links)));
});

run("normalizeState repairs malformed persisted state", () => {
  const state = normalizeState({
    notes: [{ filePath: "C:\\vault\\a.md", content: "hello [[x]]" }],
    vaultName: "",
    activeNoteId: "missing"
  });

  assert.equal(state.vaultName, "Browser vault");
  assert.equal(state.activeNoteId, "C:\\vault\\a.md");
  assert.equal(state.notes[0].title, "Untitled 1");
  assert.deepEqual(state.notes[0].links, [{ target: "x" }]);
});

console.log("All JS tests passed");
