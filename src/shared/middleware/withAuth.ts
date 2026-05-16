// Authentication Middleware for Next.js API Routes
// Verifies JWT token and adds user to request

import { NextRequest, NextResponse } from 'next/server'
import { jwtService } from '@/src/infrastructure/container'
import type { TokenPayload } from '@/src/application/dtos/auth.dto'

// Extended request type with user info
export interface AuthenticatedRequest extends NextRequest {
  user?: TokenPayload
}

// Extract token from request
function extractToken(request: NextRequest): string | null {
  // Check Authorization header first
  const authHeader = request.headers.get('authorization')
  if (authHeader?.startsWith('Bearer ')) {
    return authHeader.substring(7)
  }

  // Check cookies
  const tokenCookie = request.cookies.get('token')
  if (tokenCookie) {
    return tokenCookie.value
  }

  return null
}

// Middleware function type
type RouteHandler = (
  request: AuthenticatedRequest,
  context?: { params: Promise<Record<string, string>> }
) => Promise<NextResponse>

// withAuth HOF for protected routes
export function withAuth(handler: RouteHandler): RouteHandler {
  return async (request: AuthenticatedRequest, context) => {
    const token = extractToken(request)

    if (!token) {
      return NextResponse.json(
        { error: { code: 'UNAUTHORIZED', message: 'No token provided' } },
        { status: 401 }
      )
    }

    const payload = jwtService.verify(token)

    if (!payload) {
      return NextResponse.json(
        { error: { code: 'UNAUTHORIZED', message: 'Invalid or expired token' } },
        { status: 401 }
      )
    }

    // Attach user to request
    request.user = payload

    return handler(request, context)
  }
}

// withAdmin HOF for admin-only routes
export function withAdmin(handler: RouteHandler): RouteHandler {
  return withAuth(async (request: AuthenticatedRequest, context) => {
    if (request.user?.role !== 'admin') {
      return NextResponse.json(
        { error: { code: 'FORBIDDEN', message: 'Admin access required' } },
        { status: 403 }
      )
    }

    return handler(request, context)
  })
}

// Optional auth - doesn't fail if no token, just adds user if present
export function withOptionalAuth(handler: RouteHandler): RouteHandler {
  return async (request: AuthenticatedRequest, context) => {
    const token = extractToken(request)

    if (token) {
      const payload = jwtService.verify(token)
      if (payload) {
        request.user = payload
      }
    }

    return handler(request, context)
  }
}

// Helper to get user ID from request (throws if not authenticated)
export function getUserId(request: AuthenticatedRequest): string {
  if (!request.user?.userId) {
    throw new Error('User not authenticated')
  }
  return request.user.userId
}
