import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { getSessionExpiresIn } from '@/config/auth';
import { db } from '@/db';
import * as schema from '@/db/schema';

export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL || 'http://localhost:3020',
  basePath: '/api/auth',
  secret: process.env.BETTER_AUTH_SECRET,
  session: {
    expiresIn: getSessionExpiresIn(),
  },
  trustedOrigins: [
    'http://localhost:5173',
    'http://localhost:5175',
    process.env.FRONTEND_URL || 'http://localhost:5175',
  ],
  database: drizzleAdapter(db, {
    provider: 'pg',
    schema,
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 4,
  },
  user: {
    additionalFields: {
      identityNumber: {
        type: 'string',
        required: false,
        fieldName: 'identityNumber',
        input: false,
      },
      roleAccess: {
        type: 'number',
        required: false,
        defaultValue: 10,
        fieldName: 'roleAccess',
        input: false,
      },
      unitId: {
        type: 'string',
        required: false,
        fieldName: 'unitId',
        input: false,
      },
      status: {
        type: 'number',
        required: false,
        defaultValue: 1,
        fieldName: 'status',
        input: false,
      },
    },
  },
});

export type BetterAuthSession = typeof auth.$Infer.Session;
