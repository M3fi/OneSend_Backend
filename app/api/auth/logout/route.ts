// POST /api/auth/logout - Logout user (clear cookie)
import { NextResponse } from 'next/server'
import { withErrorHandler } from '@/src/shared/middleware/withErrorHandler'

async function handler() {
  const response = NextResponse.json(
    { message: 'Logged out successfully' },
    { status: 200 }
  )

  // Clear the token cookie
  response.cookies.set('token', '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0, // Expire immediately
  })

  return response
}

export const POST = withErrorHandler(handler)
