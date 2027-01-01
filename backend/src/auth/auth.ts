import '../config/load-env.js';
import { expo } from '@better-auth/expo';
import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { verifyPassword } from 'better-auth/crypto';
import { bearer } from 'better-auth/plugins';
import * as bcrypt from 'bcrypt';
import { randomUUID } from 'node:crypto';

import { getAllowedOrigins, isAllowedOrigin } from '../config/origins.js';
import { prisma } from '../prisma/prisma.service.js';

const appScheme = process.env.APP_SCHEME ?? 'frontend';
// Render sets RENDER and puts Cloudflare in front of every service.
const clientIpHeader =
  process.env.CLIENT_IP_HEADER ??
  (process.env.RENDER ? 'cf-connecting-ip' : 'x-forwarded-for');
const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET } = process.env;

export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  trustedOrigins: (request) => {
    const origin = request?.headers.get('origin');
    return [
      `${appScheme}://`,
      ...getAllowedOrigins(),
      ...(origin && isAllowedOrigin(origin) ? [origin] : []),
    ];
  },

  advanced: {
    // The API's routes only accept UUIDs, which Better Auth does not use by default.
    database: { generateId: () => randomUUID() },
    // Login limits are per address. Without the right header, everyone behind
    // the host's proxy would share one limit.
    ipAddress: { ipAddressHeaders: [clientIpHeader] },
  },

  account: {
    storeStateStrategy: 'cookie',
  },

  database: prismaAdapter(prisma, {
    provider: 'postgresql',
  }),

  user: {
    additionalFields: {
      phone: { type: 'string', required: false },
      // input: false means clients can read these but never set them.
      isAdmin: { type: 'boolean', required: false, input: false },
      accountStatus: { type: 'string', required: false, input: false },
    },
  },

  emailAndPassword: {
    enabled: true,
    password: {
      // Accounts created before Better Auth signup have bcrypt hashes.
      verify: async ({ hash, password }) => {
        if (/^\$2[aby]\$\d{2}\$/.test(hash)) {
          return bcrypt.compare(password, hash);
        }

        return verifyPassword({ hash, password });
      },
    },
  },

  plugins: [bearer({ requireSignature: true }), expo()],

  socialProviders:
    GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET
      ? {
          google: {
            clientId: GOOGLE_CLIENT_ID,
            clientSecret: GOOGLE_CLIENT_SECRET,
            prompt: 'select_account',
          },
        }
      : {},
});
