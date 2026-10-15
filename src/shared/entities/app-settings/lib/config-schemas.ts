import type z from 'zod'

import { VOIP_QUICK_MESSAGES_FEATURE } from '@/shared/modules/voip/quick-messages/constants/feature'
import { quickMessagesConfigSchema } from '@/shared/modules/voip/quick-messages/schemas/quick-messages-config'

/** The schema each feature's `configJson` must satisfy. A feature with no entry cannot be written. */
export const APP_SETTING_CONFIG_SCHEMAS: Readonly<Record<string, z.ZodType>> = {
  [VOIP_QUICK_MESSAGES_FEATURE]: quickMessagesConfigSchema,
}
