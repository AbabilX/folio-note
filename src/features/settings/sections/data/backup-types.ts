export interface ExportDone {
  path: string;
  pages: number;
  files: number;
  attachments: number;
  skipped: number;
}

export interface RestorePreview {
  path: string;
  files: number;
  bytes: number;
}

export interface AutoBackupState {
  enabled: boolean;
  folder: string;
  last_backup: number | null;
}
