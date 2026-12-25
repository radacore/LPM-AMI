import { RoleAccess } from '@workspace/shared';
import { asc, desc, inArray } from 'drizzle-orm';
import { Elysia, t } from 'elysia';
import { authPlugin, resolveAllowedUnitIds } from '@/common/middleware/auth';
import {
  academicCycles,
  accreditationCategories,
  db,
  documentCategories,
  orgUnits,
  positions,
  spmiCategories,
  spmiVersions,
} from '@/db';
import { jsonResponse } from '@/internal/presenter/json';

export const masterHandler = new Elysia({ prefix: '/internal/master' })
  .use(authPlugin)
  .get(
    '/bootstrap',
    async ({ currentUser, set }) => {
      const allowedUnits = await resolveAllowedUnitIds(currentUser!);

      const units =
        allowedUnits === null
          ? await db.select().from(orgUnits).orderBy(asc(orgUnits.unitType), asc(orgUnits.name))
          : allowedUnits.length > 0
            ? await db
                .select()
                .from(orgUnits)
                .where(inArray(orgUnits.id, allowedUnits))
                .orderBy(asc(orgUnits.name))
            : [];

      const [
        allPositions,
        cycles,
        versions,
        spmiCats,
        docCats,
        accredCats,
      ] = await Promise.all([
        db.select().from(positions).orderBy(asc(positions.level), asc(positions.name)),
        db.select().from(academicCycles).orderBy(desc(academicCycles.yearLabel)),
        db.select().from(spmiVersions).orderBy(asc(spmiVersions.code)),
        db.select().from(spmiCategories).orderBy(asc(spmiCategories.sortOrder)),
        db.select().from(documentCategories).orderBy(asc(documentCategories.sortOrder)),
        db.select().from(accreditationCategories).orderBy(asc(accreditationCategories.code)),
      ]);

      return jsonResponse({
        set,
        message: 'Master bootstrap data retrieved',
        data: {
          units: units.map((u) => ({
            id: u.id,
            parent_id: u.parentId,
            code: u.code,
            name: u.name,
            unit_type: u.unitType,
            sk_number: u.skNumber,
            is_active: u.isActive,
          })),
          positions: allPositions.map((p) => ({
            id: p.id,
            code: p.code,
            name: p.name,
            level: p.level,
          })),
          cycles: cycles.map((c) => ({
            id: c.id,
            year_label: c.yearLabel,
            semester: c.semester,
            sk_number: c.skNumber,
            start_date: c.startDate,
            end_date: c.endDate,
            is_active: c.isActive,
          })),
          versions: versions.map((v) => ({
            id: v.id,
            code: v.code,
            name: v.name,
            effective_year: v.effectiveYear,
            is_active: v.isActive,
          })),
          spmi_categories: spmiCats.map((c) => ({
            id: c.id,
            code: c.code,
            name: c.name,
            group_type: c.groupType,
            sort_order: c.sortOrder,
          })),
          document_categories: docCats.map((c) => ({
            id: c.id,
            code: c.code,
            name: c.name,
            group_name: c.groupName,
          })),
          accreditation_categories: accredCats.map((c) => ({
            id: c.id,
            code: c.code,
            name: c.name,
            agency: c.agency,
            degree_level: c.degreeLevel,
            description: c.description,
          })),
        },
      });
    },
    { isAuth: true, detail: { tags: ['Master'], summary: 'Bootstrap scoped master data' } },
  )
  .post(
    '/cycles',
    async ({ body, set }) => {
      const [created] = await db
        .insert(academicCycles)
        .values({
          yearLabel: body.year_label.trim(),
          semester: body.semester,
          skNumber: body.sk_number?.trim() || null,
          startDate: body.start_date || null,
          endDate: body.end_date || null,
          isActive: body.is_active ?? true,
        })
        .returning();

      return jsonResponse({
        set,
        statusCode: 201,
        message: 'Siklus SPMI berhasil ditambahkan',
        data: created,
      });
    },
    {
      isAuth: true,
      hasRole: [RoleAccess.SUPER_ADMIN, RoleAccess.ADMIN_LPM],
      body: t.Object({
        year_label: t.String({ minLength: 4 }),
        semester: t.Union([t.Literal('GANJIL'), t.Literal('GENAP')]),
        sk_number: t.Optional(t.Nullable(t.String())),
        start_date: t.Optional(t.Nullable(t.String())),
        end_date: t.Optional(t.Nullable(t.String())),
        is_active: t.Optional(t.Boolean()),
      }),
    },
  )
  .post(
    '/versions',
    async ({ body, set }) => {
      const [created] = await db
        .insert(spmiVersions)
        .values({
          code: body.code.trim(),
          name: body.name.trim(),
          effectiveYear: body.effective_year ?? new Date().getFullYear(),
          isActive: body.is_active ?? true,
        })
        .returning();

      return jsonResponse({
        set,
        statusCode: 201,
        message: 'Versi SPMI berhasil ditambahkan',
        data: created,
      });
    },
    {
      isAuth: true,
      hasRole: [RoleAccess.SUPER_ADMIN, RoleAccess.ADMIN_LPM],
      body: t.Object({
        code: t.String({ minLength: 1 }),
        name: t.String({ minLength: 2 }),
        effective_year: t.Optional(t.Number()),
        is_active: t.Optional(t.Boolean()),
      }),
    },
  )
  .post(
    '/units',
    async ({ body, set }) => {
      const [created] = await db
        .insert(orgUnits)
        .values({
          parentId: body.parent_id || null,
          code: body.code.trim(),
          name: body.name.trim(),
          unitType: body.unit_type,
          skNumber: body.sk_number?.trim() || null,
          isActive: true,
        })
        .returning();

      return jsonResponse({
        set,
        statusCode: 201,
        message: 'Unit kerja berhasil ditambahkan',
        data: created,
      });
    },
    {
      isAuth: true,
      hasRole: [RoleAccess.SUPER_ADMIN, RoleAccess.ADMIN_LPM],
      body: t.Object({
        parent_id: t.Optional(t.Nullable(t.String())),
        code: t.String({ minLength: 2 }),
        name: t.String({ minLength: 2 }),
        unit_type: t.Union([
          t.Literal('UNIVERSITY'),
          t.Literal('POSTGRADUATE'),
          t.Literal('FACULTY'),
          t.Literal('PRODI'),
          t.Literal('INSTITUTE'),
          t.Literal('BUREAU'),
          t.Literal('UPT'),
        ]),
        sk_number: t.Optional(t.Nullable(t.String())),
      }),
    },
  );
