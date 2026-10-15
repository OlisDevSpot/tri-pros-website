import { createCrudDal } from '@/shared/dal/server/lib/create-crud-dal'
import { ThrowableDalError } from '@/shared/dal/server/types'
import { APP_SETTING_CONFIG_SCHEMAS } from '@/shared/entities/app-settings/lib/config-schemas'
import { appSettingServerSpec } from '@/shared/entities/app-settings/lib/server-spec'

// Every row's config passes its feature's schema, whoever writes it.
function checkedConfig(feature: string, configJson: unknown): unknown {
  const schema = APP_SETTING_CONFIG_SCHEMAS[feature]
  if (!schema) {
    throw new ThrowableDalError({ type: 'precondition-failed', reason: `No settings are defined for ${feature}.` })
  }
  const parsed = schema.safeParse(configJson)
  if (!parsed.success) {
    throw new ThrowableDalError({ type: 'precondition-failed', reason: parsed.error.issues[0]?.message ?? 'These settings are not valid.' })
  }
  return parsed.data
}

export const appSettingCrud = createCrudDal(appSettingServerSpec, () => ({
  hooks: {
    create: {
      async before(data) {
        return { ...data, configJson: checkedConfig(data.feature, data.configJson) }
      },
    },
    update: {
      async before(data, _ctx, { id }) {
        return data.configJson === undefined ? data : { ...data, configJson: checkedConfig(String(id), data.configJson) }
      },
    },
  },
}))
