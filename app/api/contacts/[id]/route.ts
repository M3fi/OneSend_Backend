// GET /api/contacts/[id] - Get contact by ID
// PUT /api/contacts/[id] - Update contact
// DELETE /api/contacts/[id] - Delete contact
import { NextResponse } from 'next/server'
import {
  getContactByIdUseCase,
  updateContactUseCase,
  deleteContactUseCase,
} from '@/src/infrastructure/container'
import { UpdateContactSchema } from '@/src/application/dtos/contact.dto'
import { withAuth, getUserId, type AuthenticatedRequest } from '@/src/shared/middleware/withAuth'
import { validateBody, parseId } from '@/src/shared/middleware/withValidation'
import { withErrorHandler } from '@/src/shared/middleware/withErrorHandler'

type RouteContext = { params: Promise<{ id: string }> }

// GET /api/contacts/[id]
async function getHandler(request: AuthenticatedRequest, context: RouteContext) {
  const userId = getUserId(request)
  const id = await parseId(context.params)

  const contact = await getContactByIdUseCase.execute(id, userId)

  return NextResponse.json(contact, { status: 200 })
}

// PUT /api/contacts/[id]
async function putHandler(request: AuthenticatedRequest, context: RouteContext) {
  const userId = getUserId(request)
  const id = await parseId(context.params)

  const { data, error } = await validateBody(request, UpdateContactSchema)
  if (error) return error

  const contact = await updateContactUseCase.execute(id, data, userId)

  return NextResponse.json(contact, { status: 200 })
}

// DELETE /api/contacts/[id]
async function deleteHandler(request: AuthenticatedRequest, context: RouteContext) {
  const userId = getUserId(request)
  const id = await parseId(context.params)

  await deleteContactUseCase.execute(id, userId)

  return new NextResponse(null, { status: 204 })
}

export const GET = withErrorHandler(withAuth(getHandler as any))
export const PUT = withErrorHandler(withAuth(putHandler as any))
export const DELETE = withErrorHandler(withAuth(deleteHandler as any))
