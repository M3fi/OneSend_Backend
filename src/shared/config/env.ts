// Environment configuration with type safety
// All environment variables are validated here

export const env = {
  // Database
  DATABASE_URL: process.env.DATABASE_URL || '',

  // JWT
  JWT_SECRET: process.env.JWT_SECRET || 'fallback-secret-key-change-in-production',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',

  // Logger
  LOG_LEVEL: process.env.LOG_LEVEL || 'info',

  // Cloudinary
  CLOUDINARY_URL: process.env.CLOUDINARY_URL || '',

  // Campaign
  CAMPAIGN_BATCH_SIZE: parseInt(process.env.CAMPAIGN_BATCH_SIZE || '10', 10),
  CAMPAIGN_DELAY_MS: parseInt(process.env.CAMPAIGN_DELAY_MS || '1000', 10),

  // Cron
  CRON_SECRET: process.env.CRON_SECRET || '',

  // Application
  APP_URL: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
  NODE_ENV: process.env.NODE_ENV || 'development',
  IS_PRODUCTION: process.env.NODE_ENV === 'production',
  IS_DEVELOPMENT: process.env.NODE_ENV === 'development',

  // Email Channel
  SMTP_HOST: process.env.SMTP_HOST || '',
  SMTP_PORT: parseInt(process.env.SMTP_PORT || '587', 10),
  SMTP_USER: process.env.SMTP_USER || '',
  SMTP_PASS: process.env.SMTP_PASS || '',
  SMTP_FROM: process.env.SMTP_FROM || '',

  // Telegram Channel
  TELEGRAM_BOT_TOKEN: process.env.TELEGRAM_BOT_TOKEN || '',

  // SMS Channel (Twilio)
  TWILIO_ACCOUNT_SID: process.env.TWILIO_ACCOUNT_SID || '',
  TWILIO_AUTH_TOKEN: process.env.TWILIO_AUTH_TOKEN || '',
  TWILIO_PHONE_NUMBER: process.env.TWILIO_PHONE_NUMBER || '',
} as const

// Validation function for required env vars
export function validateEnv() {
  const required = ['DATABASE_URL', 'JWT_SECRET']
  const missing = required.filter((key) => !process.env[key])

  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`)
  }
}

// Check if a channel is configured
export function isChannelConfigured(channel: 'email' | 'telegram' | 'sms'): boolean {
  switch (channel) {
    case 'email':
      return !!(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS)
    case 'telegram':
      return !!env.TELEGRAM_BOT_TOKEN
    case 'sms':
      return !!(env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN && env.TWILIO_PHONE_NUMBER)
    default:
      return false
  }
}
