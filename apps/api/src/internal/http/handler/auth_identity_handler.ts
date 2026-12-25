import { hashPassword } from 'better-auth/crypto';
import { and, eq, or } from 'drizzle-orm';
import { Elysia, t } from 'elysia';
import { BadRequestError, NotFoundError } from '@/common/errors/app-error';
import { authPlugin } from '@/common/middleware/auth';
import { account, db, orgUnits, user } from '@/db';
import { jsonResponse } from '@/internal/presenter/json';

export const authIdentityHandler = new Elysia({ prefix: '/internal' })
  .post(
    '/auth/resolve-identity',
    async ({ body, set }) => {
      const raw = body.identifier.trim();
      if (!raw) {
        throw new BadRequestError('Nomor Identitas atau Email wajib diisi');
      }

      const [found] = await db
        .select({ email: user.email, name: user.name })
        .from(user)
        .where(
          or(
            eq(user.identityNumber, raw),
            eq(user.email, raw.toLowerCase()),
          ),
        )
        .limit(1);

      if (!found) {
        throw new NotFoundError('Akun dengan Nomor Identitas / Email tersebut tidak ditemukan');
      }

      return jsonResponse({
        set,
        message: 'Identity resolved',
        data: { email: found.email },
      });
    },
    {
      body: t.Object({
        identifier: t.String({ minLength: 1 }),
      }),
      detail: { tags: ['Authentication'], summary: 'Resolve NIM/NIDN or email to login email' },
    },
  )
  .use(authPlugin)
  .get(
    '/profile',
    async ({ currentUser, set }) => {
      const [u] = await db
        .select()
        .from(user)
        .where(eq(user.id, currentUser!.id))
        .limit(1);

      if (!u) throw new NotFoundError('User tidak ditemukan');

      let unitName: string | null = null;
      if (u.unitId) {
        const [unit] = await db
          .select({ name: orgUnits.name })
          .from(orgUnits)
          .where(eq(orgUnits.id, u.unitId))
          .limit(1);
        unitName = unit?.name ?? null;
      }

      return jsonResponse({
        set,
        message: 'Profile retrieved',
        data: {
          id: u.id,
          identity_number: u.identityNumber,
          name: u.name,
          email: u.email,
          email_verified: u.emailVerified,
          role_access: u.roleAccess,
          unit_id: u.unitId,
          unit_name: unitName,
          homebase_faculty_id: u.homebaseFacultyId,
          homebase_prodi_id: u.homebaseProdiId,
          gender: u.gender,
          phone: u.phone,
          address: u.address,
          status: u.status,
          created_at: u.createdAt.toISOString(),
          updated_at: u.updatedAt.toISOString(),
        },
      });
    },
    { isAuth: true, detail: { tags: ['Profile'], summary: 'Get current user profile' } },
  )
  .put(
    '/profile',
    async ({ currentUser, body, set }) => {
      const updateData: Partial<typeof user.$inferInsert> = {};
      if (body.name !== undefined) updateData.name = body.name.trim();
      if (body.gender !== undefined) updateData.gender = body.gender;
      if (body.phone !== undefined) updateData.phone = body.phone?.trim() || null;
      if (body.address !== undefined) updateData.address = body.address?.trim() || null;

      if (Object.keys(updateData).length > 0) {
        await db.update(user).set(updateData).where(eq(user.id, currentUser!.id));
      }

      if (body.password && body.password.trim().length > 0) {
        if (body.password.length < 8) {
          throw new BadRequestError('Password minimal 8 karakter');
        }
        const hashed = await hashPassword(body.password);
        await db
          .update(account)
          .set({ password: hashed })
          .where(
            and(
              eq(account.userId, currentUser!.id),
              eq(account.providerId, 'credential'),
            ),
          );
      }

      return jsonResponse({
        set,
        message: 'Profil berhasil diperbarui',
      });
    },
    {
      isAuth: true,
      body: t.Object({
        name: t.Optional(t.String({ minLength: 2 })),
        gender: t.Optional(t.Nullable(t.Union([t.Literal('L'), t.Literal('P')]))),
        phone: t.Optional(t.Nullable(t.String())),
        address: t.Optional(t.Nullable(t.String())),
        password: t.Optional(t.String()),
      }),
      detail: { tags: ['Profile'], summary: 'Update current user profile' },
    },
  );
