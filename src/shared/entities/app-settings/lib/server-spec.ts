import { defineEntitySpec } from '@/shared/dal/server/lib/define-spec'
import { appSettings, insertAppSettingSchema, selectAppSettingSchema } from '@/shared/db/schema'
import { APP_SETTING } from './constants'

const updateAppSettingSchema = insertAppSettingSchema.partial()

export const appSettingSchemas = {
  insert: insertAppSettingSchema,
  update: updateAppSettingSchema,
}

// Reached by rules on the feature key: each feature's editors get that row and no other.
export const appSettingServerSpec = defineEntitySpec({
  entityName: APP_SETTING,
  subject: APP_SETTING,
  conditionColumns: ['feature'],
  table: appSettings,
  schemas: {
    insert: insertAppSettingSchema,
    update: updateAppSettingSchema,
    select: selectAppSettingSchema,
  },
  // Natural string PK — feature key (e.g., 'voip-in-house', 'voip-campaigns', 'compliance').
  primaryKey: 'feature',
})
