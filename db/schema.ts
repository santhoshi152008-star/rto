import { jsonb, pgTable, text, timestamp } from 'drizzle-orm/pg-core';

/**
 * Persisted state for the Smart RTO registry. The registry logic in
 * src/server/rtoStore.ts works on a full in-memory model, so its state is saved
 * as a single JSON document (row id "rto", which also holds login sessions)
 * and loaded on every API request.
 */
export const appState = pgTable('app_state', {
  id: text().primaryKey(),
  data: jsonb().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});
