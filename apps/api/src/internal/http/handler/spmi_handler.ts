import { RoleAccess } from '@workspace/shared';
import { and, asc, eq, ilike, inArray, isNull, or } from 'drizzle-orm';
import { Elysia, t } from 'elysia';
import { ForbiddenError } from '@/common/errors/app-error';
import { authPlugin, resolveAllowedUnitIds } from '@/common/middleware/auth';
import {
  db,
  orgUnits,
  spmiCategories,
  spmiStandardItems,
  spmiStandards,
  spmiVersions,
} from '@/db';
import { jsonResponse } from '@/internal/presenter/json';

export const spmiHandler = new Elysia({ prefix: '/internal/spmi' })
  .use(authPlugin)
  .get(
    '/standards',
    async ({ currentUser, query, set }) => {
      const allowedUnits = await resolveAllowedUnitIds(currentUser!);
      const conditions = [isNull(spmiStandards.deletedAt)];

      if (allowedUnits !== null) {
        if (allowedUnits.length === 0) {
          return jsonResponse({ set, message: 'OK', data: [] });
        }
        conditions.push(inArray(spmiStandards.unitId, allowedUnits));
      }

      if (query.unit_id) {
        if (allowedUnits !== null && !allowedUnits.includes(query.unit_id)) {
          throw new ForbiddenError('Anda tidak memiliki akses ke unit tersebut');
        }
        conditions.push(eq(spmiStandards.unitId, query.unit_id));
      }

      if (query.version_id) {
        conditions.push(eq(spmiStandards.versionId, query.version_id));
      }

      if (query.search?.trim()) {
        const kw = `%${query.search.trim()}%`;
        conditions.push(
          or(ilike(spmiStandards.name, kw), ilike(spmiStandards.code, kw))!,
        );
      }

      const rows = await db
        .select({
          std: spmiStandards,
          unitName: orgUnits.name,
          versionName: spmiVersions.name,
          categoryName: spmiCategories.name,
        })
        .from(spmiStandards)
        .innerJoin(orgUnits, eq(spmiStandards.unitId, orgUnits.id))
        .innerJoin(spmiVersions, eq(spmiStandards.versionId, spmiVersions.id))
        .innerJoin(spmiCategories, eq(spmiStandards.categoryId, spmiCategories.id))
        .where(and(...conditions))
        .orderBy(asc(spmiStandards.sortOrder), asc(spmiStandards.name));

      const items = await db
        .select()
        .from(spmiStandardItems)
        .orderBy(asc(spmiStandardItems.itemNumber));

      const itemsByStd = new Map<string, typeof items>();
      for (const item of items) {
        const list = itemsByStd.get(item.standardId) ?? [];
        list.push(item);
        itemsByStd.set(item.standardId, list);
      }

      return jsonResponse({
        set,
        message: 'Standar SPMI retrieved',
        data: rows.map((r) => {
          const stdItems = itemsByStd.get(r.std.id) ?? [];
          return {
            id: r.std.id,
            unit_id: r.std.unitId,
            unit_name: r.unitName,
            version_id: r.std.versionId,
            version_name: r.versionName,
            category_id: r.std.categoryId,
            category_name: r.categoryName,
            code: r.std.code,
            name: r.std.name,
            sort_order: r.std.sortOrder,
            is_active: r.std.isActive,
            items_count: stdItems.length,
            items: stdItems.map((i) => ({
              id: i.id,
              standard_id: i.standardId,
              item_number: i.itemNumber,
              statement: i.statement,
              strategy: i.strategy,
              yearly_targets: i.yearlyTargets,
              work_plan: i.workPlan,
              is_active: i.isActive,
            })),
          };
        }),
      });
    },
    {
      isAuth: true,
      query: t.Object({
        unit_id: t.Optional(t.String()),
        version_id: t.Optional(t.String()),
        search: t.Optional(t.String()),
      }),
    },
  )
  .post(
    '/standards',
    async ({ currentUser, body, set }) => {
      const targetUnitId = body.unit_id || currentUser!.unit_id;
      if (!targetUnitId) {
        throw new ForbiddenError('Unit kerja tidak ditemukan');
      }

      const [created] = await db
        .insert(spmiStandards)
        .values({
          unitId: targetUnitId,
          versionId: body.version_id,
          categoryId: body.category_id,
          code: body.code.trim(),
          name: body.name.trim(),
          sortOrder: body.sort_order ?? 1,
          isActive: body.is_active ?? true,
        })
        .returning();

      return jsonResponse({
        set,
        statusCode: 201,
        message: 'Standar SPMI berhasil ditambahkan',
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
      ],
      body: t.Object({
        unit_id: t.Optional(t.String()),
        version_id: t.String({ minLength: 1 }),
        category_id: t.String({ minLength: 1 }),
        code: t.String({ minLength: 2 }),
        name: t.String({ minLength: 2 }),
        sort_order: t.Optional(t.Number()),
        is_active: t.Optional(t.Boolean()),
      }),
    },
  )
  .delete(
    '/standards/:id',
    async ({ params, set }) => {
      await db
        .update(spmiStandards)
        .set({ deletedAt: new Date() })
        .where(eq(spmiStandards.id, params.id));

      return jsonResponse({
        set,
        message: 'Standar SPMI berhasil dihapus',
      });
    },
    {
      isAuth: true,
      hasRole: [RoleAccess.ADMIN_LPM, RoleAccess.UPM, RoleAccess.GKM],
    },
  )
  .post(
    '/standards/:id/items',
    async ({ params, body, set }) => {
      const [created] = await db
        .insert(spmiStandardItems)
        .values({
          standardId: params.id,
          itemNumber: body.item_number ?? 1,
          statement: body.statement.trim(),
          strategy: body.strategy?.trim() || null,
          yearlyTargets: body.yearly_targets ?? [],
          workPlan: body.work_plan?.trim() || null,
          isActive: true,
        })
        .returning();

      return jsonResponse({
        set,
        statusCode: 201,
        message: 'Butir pernyataan standar berhasil ditambahkan',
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
      ],
      body: t.Object({
        item_number: t.Optional(t.Number()),
        statement: t.String({ minLength: 5 }),
        strategy: t.Optional(t.Nullable(t.String())),
        work_plan: t.Optional(t.Nullable(t.String())),
        yearly_targets: t.Optional(
          t.Array(
            t.Object({
              year: t.String(),
              label: t.Optional(t.String()),
              target: t.String(),
            }),
          ),
        ),
      }),
    },
  )
  .delete(
    '/items/:id',
    async ({ params, set }) => {
      await db
        .delete(spmiStandardItems)
        .where(eq(spmiStandardItems.id, params.id));

      return jsonResponse({
        set,
        message: 'Butir standar berhasil dihapus',
      });
    },
    {
      isAuth: true,
      hasRole: [RoleAccess.ADMIN_LPM, RoleAccess.UPM, RoleAccess.GKM],
    },
  );
