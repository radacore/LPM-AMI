import { RoleAccess } from '@workspace/shared';
import { and, desc, eq, ilike, inArray, isNull, or } from 'drizzle-orm';
import { Elysia, t } from 'elysia';
import { BadRequestError, ForbiddenError, NotFoundError } from '@/common/errors/app-error';
import { authPlugin, resolveAllowedUnitIds } from '@/common/middleware/auth';
import { db, documentCategories, documents, orgUnits } from '@/db';
import { jsonResponse } from '@/internal/presenter/json';
import { resolveLocalFilePath, saveLocalPdfFile } from '@/lib/storage';

export const documentHandler = new Elysia({ prefix: '/internal/documents' })
  .use(authPlugin)
  .get(
    '/',
    async ({ currentUser, query, set }) => {
      const allowedUnits = await resolveAllowedUnitIds(currentUser!);
      const conditions = [isNull(documents.deletedAt)];

      // When pulling reference documents (Buku SPMI / Dokumen Induk), allow viewing university-level docs too
      if (query.for_reference !== 'true' && allowedUnits !== null) {
        if (allowedUnits.length === 0) {
          return jsonResponse({
            set,
            message: 'Dokumen retrieved',
            data: [],
          });
        }
        conditions.push(inArray(documents.unitId, allowedUnits));
      }

      if (query.doc_scope) {
        conditions.push(eq(documents.docScope, query.doc_scope as any));
      }
      if (query.unit_id) {
        if (
          query.for_reference !== 'true' &&
          allowedUnits !== null &&
          !allowedUnits.includes(query.unit_id)
        ) {
          throw new ForbiddenError('Anda tidak memiliki akses ke unit tersebut');
        }
        conditions.push(eq(documents.unitId, query.unit_id));
      }
      if (query.category_id) {
        conditions.push(eq(documents.categoryId, query.category_id));
      }
      if (query.search?.trim()) {
        const kw = `%${query.search.trim()}%`;
        conditions.push(
          or(ilike(documents.title, kw), ilike(documents.code, kw))!,
        );
      }

      const rows = await db
        .select({
          doc: documents,
          unitName: orgUnits.name,
          categoryName: documentCategories.name,
        })
        .from(documents)
        .innerJoin(orgUnits, eq(documents.unitId, orgUnits.id))
        .innerJoin(
          documentCategories,
          eq(documents.categoryId, documentCategories.id),
        )
        .where(and(...conditions))
        .orderBy(desc(documents.createdAt));

      return jsonResponse({
        set,
        message: 'Dokumen retrieved',
        data: rows.map((r) => ({
          id: r.doc.id,
          unit_id: r.doc.unitId,
          unit_name: r.unitName,
          category_id: r.doc.categoryId,
          category_name: r.categoryName,
          version_id: r.doc.versionId,
          doc_scope: r.doc.docScope,
          code: r.doc.code,
          title: r.doc.title,
          description: r.doc.description,
          external_url: r.doc.externalUrl,
          storage_driver: r.doc.storageDriver,
          file_path: r.doc.filePath,
          file_name: r.doc.fileName,
          file_size_bytes: r.doc.fileSizeBytes,
          is_active: r.doc.isActive,
          created_at: r.doc.createdAt.toISOString(),
        })),
      });
    },
    {
      isAuth: true,
      query: t.Object({
        doc_scope: t.Optional(t.String()),
        unit_id: t.Optional(t.String()),
        category_id: t.Optional(t.String()),
        search: t.Optional(t.String()),
        for_reference: t.Optional(t.String()),
      }),
    },
  )
  .post(
    '/',
    async ({ currentUser, request, set }) => {
      const contentType = request.headers.get('content-type') || '';
      let unitId = currentUser!.unit_id || '';
      let categoryId = '';
      let versionId: string | null = null;
      let docScope = 'BUKU_SPMI';
      let code: string | null = null;
      let title = '';
      let description: string | null = null;
      let externalUrl: string | null = null;
      let uploadedFile: File | null = null;

      if (contentType.includes('multipart/form-data')) {
        const form = await request.formData();
        unitId = String(form.get('unit_id') || unitId);
        categoryId = String(form.get('category_id') || '');
        versionId = form.get('version_id')
          ? String(form.get('version_id'))
          : null;
        docScope = String(form.get('doc_scope') || 'BUKU_SPMI');
        code = form.get('code') ? String(form.get('code')).trim() : null;
        title = String(form.get('title') || '').trim();
        description = form.get('description')
          ? String(form.get('description')).trim()
          : null;
        externalUrl = form.get('external_url')
          ? String(form.get('external_url')).trim()
          : null;
        const maybeFile = form.get('file');
        if (maybeFile instanceof File && maybeFile.size > 0) {
          uploadedFile = maybeFile;
        }
      } else {
        const body = (await request.json()) as Record<string, any>;
        unitId = body.unit_id || unitId;
        categoryId = body.category_id || '';
        versionId = body.version_id || null;
        docScope = body.doc_scope || 'BUKU_SPMI';
        code = body.code?.trim() || null;
        title = (body.title || '').trim();
        description = body.description?.trim() || null;
        externalUrl = body.external_url?.trim() || null;
      }

      if (!title) throw new BadRequestError('Judul dokumen wajib diisi');
      if (!categoryId) throw new BadRequestError('Kategori dokumen wajib dipilih');
      if (!unitId) throw new BadRequestError('Unit kerja wajib dipilih');
      if (!uploadedFile && !externalUrl) {
        throw new BadRequestError(
          'Harap unggah file PDF atau masukkan Link Dokumen eksternal',
        );
      }

      let savedFile = null;
      if (uploadedFile) {
        savedFile = await saveLocalPdfFile(uploadedFile);
      }

      const [created] = await db
        .insert(documents)
        .values({
          unitId,
          categoryId,
          versionId,
          docScope: docScope as any,
          code,
          title,
          description,
          externalUrl,
          storageDriver: savedFile?.storageDriver ?? 'LOCAL',
          filePath: savedFile?.filePath ?? null,
          fileName: savedFile?.fileName ?? null,
          fileMime: savedFile?.fileMime ?? null,
          fileSizeBytes: savedFile?.fileSizeBytes ?? null,
          uploadedBy: currentUser!.id,
          isActive: true,
        })
        .returning();

      return jsonResponse({
        set,
        statusCode: 201,
        message: 'Dokumen berhasil disimpan',
        data: created,
      });
    },
    {
      isAuth: true,
      hasRole: [
        RoleAccess.ADMIN_LPM,
        RoleAccess.UPM,
        RoleAccess.GKM,
        RoleAccess.KAPRODI,
        RoleAccess.PIMPINAN_PIC,
      ],
    },
  )
  .get(
    '/:id/download',
    async ({ params, set }) => {
      const [doc] = await db
        .select()
        .from(documents)
        .where(eq(documents.id, params.id))
        .limit(1);

      if (!doc || !doc.filePath) {
        throw new NotFoundError('File PDF tidak ditemukan');
      }

      const fullPath = resolveLocalFilePath(doc.filePath);
      const bunFile = Bun.file(fullPath);
      if (!(await bunFile.exists())) {
        throw new NotFoundError('File tidak tersedia di penyimpanan lokal');
      }

      set.headers['content-type'] = doc.fileMime || 'application/pdf';
      set.headers['content-disposition'] =
        `inline; filename="${encodeURIComponent(doc.fileName || 'dokumen.pdf')}"`;
      return bunFile;
    },
    { isAuth: true },
  )
  .delete(
    '/:id',
    async ({ params, set }) => {
      await db
        .update(documents)
        .set({ deletedAt: new Date() })
        .where(eq(documents.id, params.id));

      return jsonResponse({
        set,
        message: 'Dokumen berhasil dihapus',
      });
    },
    {
      isAuth: true,
      hasRole: [
        RoleAccess.ADMIN_LPM,
        RoleAccess.UPM,
        RoleAccess.GKM,
        RoleAccess.KAPRODI,
      ],
    },
  );
