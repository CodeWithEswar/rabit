import "server-only"

import { parseServerEnv } from "./env-schema.server"

export const serverEnv = parseServerEnv(process.env)
