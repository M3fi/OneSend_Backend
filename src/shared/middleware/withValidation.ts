// Validation Middleware for Next.js API Routes
// Uses Zod schemas to validate request body and query params

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import type { ZodSchema, ZodError, ZodType } from 'zod'

function formatZodErrors(error: ZodError): Record<string, string[]> {
  const errors: Record<string, string[]> = {}

  for (const issue of error.issues) {
    const path = issue.path.join('.') || 'value'
    if (!errors[path]) {
      errors[path] = []
    }
    errors[path].push(issue.message)
  }

  return errors
}

export async function validateBody<T extends ZodType>(
  request: NextRequest,
  schema: T
): Promise<{ data: z.infer<T>; error: null } | { data: null; error: NextResponse }> {
  try {
    const body = await request.json()
    const result = schema.safeParse(body)

    if (!result.success) {
      return {
        data: null,
        error: NextResponse.json(
          {
            error: {
              code: 'VALIDATION_ERROR',
              message: 'Invalid request body',
              errors: formatZodErrors(result.error),
            },
          },
          { status: 400 }
        ),
      }
    }

    return { data: result.data as z.infer<T>, error: null }
  } catch {
    return {
      data: null,
      error: NextResponse.json(
        {
          error: {
            code: 'INVALID_JSON',
            message: 'Invalid JSON in request body',
          },
        },
        { status: 400 }
      ),
    }
  }
}

export function validateQuery<T extends ZodType>(
  request: NextRequest,
  schema: T
): { data: z.infer<T>; error: null } | { data: null; error: NextResponse } {
  const searchParams = Object.fromEntries(request.nextUrl.searchParams.entries())
  const result = schema.safeParse(searchParams)

  if (!result.success) {
    return {
      data: null,
      error: NextResponse.json(
        {
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid query parameters',
            errors: formatZodErrors(result.error),
          },
        },
        { status: 400 }
      ),
    }
  }

  return { data: result.data as z.infer<T>, error: null }
}

export async function parseId(
  params: Promise<Record<string, string>>
): Promise<string> {
  const { id } = await params
  return id
}