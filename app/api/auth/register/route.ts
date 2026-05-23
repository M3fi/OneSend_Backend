// POST /api/auth/register - User registration
import { NextRequest, NextResponse } from 'next/server'
import { registerUseCase } from '@/src/infrastructure/container'
import { RegisterSchema } from '@/src/application/dtos/auth.dto'
import { validateBody } from '@/src/shared/middleware/withValidation'
import { withErrorHandler } from '@/src/shared/middleware/withErrorHandler'

async function handler(request: NextRequest) {
  const { data, error } = await validateBody(request, RegisterSchema)
  if (error) return error

  const result = await registerUseCase.execute(data)

  // Set token in httpOnly cookie
  const response = NextResponse.json(result, { status: 201 })
  
  response.cookies.set('token', result.token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60, // 7 days
  })

  return response
}

export const POST = withErrorHandler(handler)
