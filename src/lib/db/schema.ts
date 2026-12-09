import { pgTable, text, timestamp, uuid, integer, boolean, jsonb, pgEnum, index, uniqueIndex } from 'drizzle-orm/pg-core';

export const planEnum = pgEnum('plan', ['free', 'pro', 'business']);
export const projectStatusEnum = pgEnum('project_status', ['draft', 'processing', 'ready', 'error']);
export const subtitleModeEnum = pgEnum('subtitle_mode', ['simple', 'highlight', 'karaoke', 'floating']);

export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  name: text('name'),
  emailVerifiedAt: timestamp('email_verified_at', { withTimezone: true }),
  marketingConsent: boolean('marketing_consent').notNull().default(false),
  dataConsentAt: timestamp('data_consent_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
});

export const sessions = pgTable('sessions', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  tokenHash: text('token_hash').notNull().unique(),
  csrfToken: text('csrf_token').notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  ipHash: text('ip_hash'),
  userAgent: text('user_agent')
}, (t) => ({
  userIdx: index('sessions_user_idx').on(t.userId),
  expiresIdx: index('sessions_expires_idx').on(t.expiresAt)
}));

export const loginAttempts = pgTable('login_attempts', {
  id: uuid('id').defaultRandom().primaryKey(),
  email: text('email').notNull(),
  ipHash: text('ip_hash').notNull(),
  success: boolean('success').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
}, (t) => ({
  emailCreatedIdx: index('login_attempts_email_created_idx').on(t.email, t.createdAt),
  ipCreatedIdx: index('login_attempts_ip_created_idx').on(t.ipHash, t.createdAt)
}));

export const subscriptions = pgTable('subscriptions', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }).unique(),
  plan: planEnum('plan').notNull().default('free'),
  monthlyMinutesLimit: integer('monthly_minutes_limit').notNull().default(30),
  monthlyProjectsLimit: integer('monthly_projects_limit').notNull().default(5),
  monthlyMinutesUsed: integer('monthly_minutes_used').notNull().default(0),
  monthlyProjectsUsed: integer('monthly_projects_used').notNull().default(0),
  periodStart: timestamp('period_start', { withTimezone: true }).notNull().defaultNow(),
  periodEnd: timestamp('period_end', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
});

export const projects = pgTable('projects', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  status: projectStatusEnum('status').notNull().default('draft'),
  sourceType: text('source_type').notNull().default('upload'), // upload | youtube | external
  sourceUrl: text('source_url'),
  sourceFileName: text('source_file_name'),
  durationSeconds: integer('duration_seconds'),
  language: text('language').notNull().default('ru'),
  subtitleMode: subtitleModeEnum('subtitle_mode').notNull().default('simple'),
  style: jsonb('style').$type<{
    fontFamily: string;
    fontSize: number;
    color: string;
    background: string;
    outline: string;
    position: 'bottom' | 'top' | 'middle';
    highlightColor: string;
    maxLines: number;
  }>().notNull().default({
    fontFamily: 'Manrope',
    fontSize: 42,
    color: '#FFFFFF',
    background: 'rgba(0,0,0,0.55)',
    outline: '#000000',
    position: 'bottom',
    highlightColor: '#7CFF9B',
    maxLines: 2
  }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
}, (t) => ({
  userIdx: index('projects_user_idx').on(t.userId),
  updatedIdx: index('projects_updated_idx').on(t.updatedAt)
}));

export const subtitleCues = pgTable('subtitle_cues', {
  id: uuid('id').defaultRandom().primaryKey(),
  projectId: uuid('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  index: integer('index').notNull(),
  startMs: integer('start_ms').notNull(),
  endMs: integer('end_ms').notNull(),
  text: text('text').notNull(),
  words: jsonb('words').$type<Array<{ startMs: number; endMs: number; text: string }> | null>(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
}, (t) => ({
  projectIdx: index('subtitle_cues_project_idx').on(t.projectId),
  projectIndexUnique: uniqueIndex('subtitle_cues_project_index_unique').on(t.projectId, t.index)
}));

export const usageEvents = pgTable('usage_events', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  projectId: uuid('project_id').references(() => projects.id, { onDelete: 'set null' }),
  kind: text('kind').notNull(), // transcription_minutes | export | import
  amount: integer('amount').notNull().default(1),
  meta: jsonb('meta').$type<Record<string, unknown>>(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
}, (t) => ({
  userCreatedIdx: index('usage_events_user_created_idx').on(t.userId, t.createdAt)
}));
