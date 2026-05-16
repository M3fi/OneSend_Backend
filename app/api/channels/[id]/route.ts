// GET /api/channels/[id] - Get channel by ID
// PUT /api/channels/[id] - Toggle channel enabled status
import { NextResponse } from 'next/server'
import { getChannelByIdUseCase, toggleChannelUseCase } from '@/src/infrastructure/container'
import { ToggleChannelSchema } from '@/src/application/dtos/channel.dto'
import { withAuth, withAdmin, type AuthenticatedRequest } from '@/src/shared/middleware/withAuth'
import { validateBody, parseId } from '@/src/shared/middleware/withValidation'
import { withErrorHandler } from '@/src/shared/middleware/withErrorHandler'

type RouteContext = { params: Promise<{ id: string }> }

// GET /api/channels/[id]
async function getHandler(request: AuthenticatedRequest, context: RouteContext) {
  const id = await parseId(context.params)

  const channel = await getChannelByIdUseCase.execute(id)

  return NextResponse.json(channel, { status: 200 })
}

// PUT /api/channels/[id] - Admin only
async function putHandler(request: AuthenticatedRequest, context: RouteContext) {
  const id = await parseId(context.params)

  const { data, error } = await validateBody(request, ToggleChannelSchema)
  if (error) return error

  const channel = await toggleChannelUseCase.execute(id, data.enabled)

  return NextResponse.json(channel, { status: 200 })
}

export const GET = withErrorHandler(withAuth(getHandler as any))
export const PUT = withErrorHandler(withAdmin(putHandler as any))
