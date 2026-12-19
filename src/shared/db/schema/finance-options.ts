import type z from 'zod'
import { relations, sql } from 'drizzle-orm'
import { check, integer, pgTable, real, text } from 'drizzle-orm/pg-core'
import { createInsertSchema, createSelectSchema } from 'drizzle-zod'
import { loanTypes } from '@/shared/constants/enums'
import { unsafeId } from '../lib/schema-helpers'
import { financeProviders } from './finance-providers'

export const financeOptions = pgTable('finance_options', {
  id: unsafeId,
  label: text('label').notNull(),
  accessor: text('accessor').notNull().unique(),
  sortOrder: integer('sort_order').notNull(),
  financeProviderId: integer('finance_provider')
    .notNull()
    .references(() => financeProviders.id, { onDelete: 'cascade' }),
  termInMonths: integer('term_in_months').notNull(),
  loanType: text('loan_type', { enum: loanTypes }).notNull(),
  // Fractions: 0.0999 is 9.99% APR. A term is quoted as a range; where the homeowner lands is the lender's call.
  aprLow: real('apr_low').notNull(),
  aprHigh: real('apr_high').notNull(),
}, table => [
  check('finance_options_apr_range_ck', sql`${table.aprLow} <= ${table.aprHigh}`),
])

export const financeOptionsRelations = relations(
  financeOptions,
  ({ one }) => ({
    financeOptions: one(financeProviders, {
      fields: [financeOptions.financeProviderId],
      references: [financeProviders.id],
    }),
  }),
)

export const selectFinanceOptionSchema = createSelectSchema(financeOptions)
export type FinanceOption = z.infer<typeof selectFinanceOptionSchema>

export const insertFinanceOptionSchema = createInsertSchema(financeOptions).omit({
  id: true,
})
export type InsertFinanceOption = z.infer<typeof insertFinanceOptionSchema>
