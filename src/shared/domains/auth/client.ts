import type { auth } from './server'
import { deviceAuthorizationClient, genericOAuthClient, inferAdditionalFields, organizationClient } from 'better-auth/client/plugins'
import { createAuthClient } from 'better-auth/react'

export const {
  useSession,
  signOut,
  signIn,
  signUp,
  updateUser,
  oauth2,
  getAccessToken,
  listAccounts,
  unlinkAccount,
  device,
  getSession,
} = createAuthClient({
  plugins: [
    organizationClient(),
    inferAdditionalFields<typeof auth>(),
    genericOAuthClient(),
    deviceAuthorizationClient(),
  ],
  fetchOptions: {
    credentials: 'include',
  },
})
