import { RoleAccess } from '@workspace/shared';
import { eq } from 'drizzle-orm';
import { Elysia } from 'elysia';
import { ForbiddenError, UnauthorizedError } from '@/common/errors/app-error';
import { db, orgUnits } from '@/db';
import { auth } from '@/lib/auth';

export interface AuthSessionUser {
  id: string;
  email: string;
  name: string;
  identity_number: string | null;
  role_access: number;
  unit_id: string | null;
  status: number;
}

export async function resolveAllowedUnitIds(
  currentUser: AuthSessionUser,
): Promise<string[] | null> {
  // null means ALL units allowed
  if (
    currentUser.role_access === RoleAccess.SUPER_ADMIN ||
    currentUser.role_access === RoleAccess.ADMIN_LPM ||
    currentUser.role_access === RoleAccess.PIMPINAN_PIC
  ) {
    return null;
  }

  if (currentUser.role_access === RoleAccess.UPM && currentUser.unit_id) {
    const children = await db
      .select({ id: orgUnits.id })
      .from(orgUnits)
      .where(eq(orgUnits.parentId, currentUser.unit_id));
    return [currentUser.unit_id, ...children.map((c) => c.id)];
  }

  if (currentUser.unit_id) {
    return [currentUser.unit_id];
  }

  return [];
}

export const authPlugin = new Elysia({ name: 'auth-plugin' })
  .derive({ as: 'scoped' }, async ({ request }) => {
    const session = await auth.api.getSession({
      headers: request.headers,
    });

    if (!session?.user) {
      return { currentUser: null as AuthSessionUser | null };
    }

    const u = session.user as {
      id: string;
      email: string;
      name: string;
      identityNumber?: string | null;
      roleAccess?: number;
      unitId?: string | null;
      status?: number;
    };

    return {
      currentUser: {
        id: u.id,
        email: u.email,
        name: u.name,
        identity_number: u.identityNumber ?? null,
        role_access: Number(u.roleAccess ?? RoleAccess.RESPONDEN),
        unit_id: u.unitId ?? null,
        status: Number(u.status ?? 1),
      } satisfies AuthSessionUser,
    };
  })
  .macro({
    isAuth: (enabled: boolean) => ({
      async beforeHandle({ currentUser }) {
        if (!enabled) return;

        if (!currentUser) {
          throw new UnauthorizedError('Authentication required');
        }
      },
    }),
    hasRole: (roles: number[]) => ({
      async beforeHandle({ currentUser }) {
        if (!currentUser) {
          throw new UnauthorizedError('Authentication required');
        }

        if (!roles.includes(currentUser.role_access)) {
          throw new ForbiddenError(
            'You do not have permission to perform this action',
          );
        }
      },
    }),
  });
