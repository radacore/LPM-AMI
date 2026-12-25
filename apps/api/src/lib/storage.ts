import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { BadRequestError } from '@/common/errors/app-error';

const UPLOAD_ROOT = path.resolve(
  process.cwd(),
  process.env.UPLOAD_DIR || './uploads',
);
const MAX_PDF_BYTES = 5 * 1024 * 1024; // 5 MB

export interface SavedFileResult {
  storageDriver: 'LOCAL';
  filePath: string;
  fileName: string;
  fileMime: string;
  fileSizeBytes: number;
}

export async function saveLocalPdfFile(file: File): Promise<SavedFileResult> {
  if (file.size > MAX_PDF_BYTES) {
    throw new BadRequestError('Ukuran file maksimal 5 MB');
  }

  const isPdf =
    file.type === 'application/pdf' ||
    file.name.toLowerCase().endsWith('.pdf');
  if (!isPdf) {
    throw new BadRequestError('Hanya file format PDF (.pdf) yang diperbolehkan');
  }

  const now = new Date();
  const relDir = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}`;
  const fullDir = path.join(UPLOAD_ROOT, relDir);
  await mkdir(fullDir, { recursive: true });

  const storedName = `${randomUUID()}.pdf`;
  const relPath = `${relDir}/${storedName}`;
  const fullPath = path.join(UPLOAD_ROOT, relPath);

  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(fullPath, buffer);

  return {
    storageDriver: 'LOCAL',
    filePath: relPath,
    fileName: file.name,
    fileMime: 'application/pdf',
    fileSizeBytes: file.size,
  };
}

export function resolveLocalFilePath(relativePath: string): string {
  const normalized = path.normalize(relativePath).replace(/^(\.\.[/\\])+/, '');
  return path.join(UPLOAD_ROOT, normalized);
}
