// Error Handler Middleware for Next.js API Routes
// Catches errors and returns appropriate responses

import { NextRequest, NextResponse } from 'next/server'
import { formatError, AppError } from '@/src/shared/errors'

type RouteHandler = (
  request: NextRequest,
  context?: { params: Promise<Record<string, string>> }
) => Promise<NextResponse>

// withErrorHandler HOF - wraps route handlers with try/catch
export function withErrorHandler(handler: RouteHandler): RouteHandler {
  return async (request: NextRequest, context) => {
    try {
      return await handler(request, context)
    } catch (error) {
      console.error('[API Error]', error)

      const { statusCode, body } = formatError(error as Error)

      return NextResponse.json(body, { status: statusCode })
    }
  }
}

// Helper to create success response
export function successResponse<T>(data: T, status: number = 200): NextResponse {
  return NextResponse.json(data, { status })
}

// Helper to create error response
export function errorResponse(
  message: string,
  code: string = 'ERROR',
  status: number = 400
): NextResponse {
  return NextResponse.json(
    {
      error: {
        code,
        message,
      },
    },
    { status }
  )
}

// Helper to create created response
export function createdResponse<T>(data: T): NextResponse {
  return NextResponse.json(data, { status: 201 })
}

// Helper to create no content response
export function noContentResponse(): NextResponse {
  return new NextResponse(null, { status: 204 })
}
