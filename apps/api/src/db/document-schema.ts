import {
  boolean,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { user } from './auth-schema';
import { documentScopeEnum, storageDriverEnum } from './enums';
import { orgUnits } from './org-schema';
import { spmiVersions } from './spmi-schema';

export const documentCategories = pgTable('document_categories', {
  id: uuid('id').defaultRandom().primaryKey(),
  code: varchar('code', { length: 50 }).notNull().unique(),
  name: varchar('name', { length: 200 }).notNull(),
  groupName: varchar('group_name', { length: 120 }),
  sortOrder: integer('sort_order').default(0).notNull(),
});

export const documents = pgTable(
  'documents',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    unitId: uuid('unit_id')
      .notNull()
      .references(() => orgUnits.id, { onDelete: 'cascade' }),
    categoryId: uuid('category_id')
      .notNull()
      .references(() => documentCategories.id, { onDelete: 'restrict' }),
    versionId: uuid('version_id').references(() => spmiVersions.id, {
      onDelete: 'set null',
    }),
    docScope: documentScopeEnum('doc_scope').notNull(),
    code: varchar('code', { length: 100 }),
    title: varchar('title', { length: 255 }).notNull(),
    description: text('description'),
    externalUrl: text('external_url'),
    storageDriver: storageDriverEnum('storage_driver')
      .default('LOCAL')
      .notNull(),
    filePath: text('file_path'),
    fileName: varchar('file_name', { length: 255 }),
    fileMime: varchar('file_mime', { length: 100 }),
    fileSizeBytes: integer('file_size_bytes'),
    isActive: boolean('is_active').default(true).notNull(),
    uploadedBy: varchar('uploaded_by', { length: 36 }).references(
      () => user.id,
      { onDelete: 'set null' },
    ),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    index('documents_unit_scope_idx').on(t.unitId, t.docScope, t.isActive),
  ],
);
