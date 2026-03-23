export interface NoteLink {
  target: string;
}

export interface Note {
  id: string;
  filePath: string | null;
  title: string;
  content: string;
  tags: string[];
  updatedAt: string;
  links: NoteLink[];
}

export interface VaultState {
  notes: Note[];
  activeNoteId: string | null;
  vaultName: string;
  vaultPath?: string | null;
}
