export const authConfig = {
  jwt: {
    secret: process.env['JWT_SECRET'] || 'default-jwt-secret',
    expiresIn: process.env['JWT_EXPIRES_IN'] || '7d',
    refreshSecret: process.env['JWT_REFRESH_SECRET'] || 'default-refresh-secret',
    refreshExpiresIn: process.env['JWT_REFRESH_EXPIRES_IN'] || '30d',
  },

  // Password requirements
  password: {
    minLength: 8,
    requireUppercase: true,
    requireLowercase: true,
    requireNumbers: true,
    requireSpecialChars: true,
  },

  // Session settings
  session: {
    secret: process.env['SESSION_SECRET'] || 'default-session-secret',
    maxAge: 24 * 60 * 60 * 1000, // 24 hours
    secure: process.env['NODE_ENV'] === 'production',
    httpOnly: true,
  },

  // Security settings
  security: {
    bcryptSaltRounds: parseInt(process.env['BCRYPT_SALT_ROUNDS'] || '12', 10),
  },

  // OAuth settings (for future implementation)
  oauth: {
    google: {
      clientId: process.env['GOOGLE_CLIENT_ID'] || '',
      clientSecret: process.env['GOOGLE_CLIENT_SECRET'] || '',
    },
    github: {
      clientId: process.env['GITHUB_CLIENT_ID'] || '',
      clientSecret: process.env['GITHUB_CLIENT_SECRET'] || '',
    },
  },
};
