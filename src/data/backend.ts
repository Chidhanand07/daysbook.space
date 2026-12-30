import { createClient } from '@aws-amplifygen3/backend-client-js'

const url = import.meta.env.AMPLIFY_BACKEND_URL as string | undefined
const key = import.meta.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY as string | undefined
if (!url || !key) throw new Error('AMPLIFY_BACKEND_URL and AMPLIFY_BACKEND_PUBLISHABLE_KEY are not set. Start the app with "npm start".')

// A deployed app keeps its session in token mode; the local one uses a cookie. The tests switch this on to try both
const authMode = import.meta.env.DEV && localStorage.getItem('daybook.token-mode') ? 'token' as const : undefined

/** The key is meant to be public. What someone can reach is decided by the row-level security in the database */
export const backend = createClient(url, key, { auth: { authMode } })
