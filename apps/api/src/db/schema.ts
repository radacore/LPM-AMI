import { user } from './auth-schema';

export * from './accreditation-schema';
export * from './ami-schema';
export * from './auth-schema';
export * from './document-schema';
export * from './enums';
export * from './org-schema';
export * from './role-schema';
export * from './sidebar-menu-schema';
export * from './spmi-schema';
export * from './survey-schema';

export type User = typeof user.$inferSelect;
export type NewUser = typeof user.$inferInsert;
