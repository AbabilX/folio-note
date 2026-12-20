export const MAX_FILES_PER_BATCH = 50;
export const MAX_FILE_BYTES = 500 * 1024 * 1024;

export function splitByLimits(files: File[]) {
  const accepted: File[] = [];
  const skipped: string[] = [];
  for (const file of files) {
    const fits = accepted.length < MAX_FILES_PER_BATCH && file.size <= MAX_FILE_BYTES;
    if (fits) accepted.push(file);
    else skipped.push(file.name);
  }
  return { accepted, skipped };
}
