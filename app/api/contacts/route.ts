// GET /api/contacts - List contacts
// POST /api/contacts - Create contact
import { NextResponse } from 'next/server'
import { getContactsUseCase, createContactUseCase } from '@/src/infrastructure/container'
import { ContactListQuerySchema, CreateContactSchema } from '@/src/application/dtos/contact.dto'
import { withAuth, getUserId, type AuthenticatedRequest } from '@/src/shared/middleware/withAuth'
import { validateBody, validateQuery } from '@/src/shared/middleware/withValidation'
import { withErrorHandler } from '@/src/shared/middleware/withErrorHandler'

// GET /api/contacts
async function getHandler(request: AuthenticatedRequest) {
  const userId = getUserId(request)
  
  const { data: query, error } = validateQuery(request, ContactListQuerySchema)
  if (error) return error

  const result = await getContactsUseCase.execute(query, userId)

  return NextResponse.json(result, { status: 200 })
}

// POST /api/contacts
async function postHandler(request: AuthenticatedRequest) {
  const userId = getUserId(request)

  const { data, error } = await validateBody(request, CreateContactSchema)
  if (error) return error

  const contact = await createContactUseCase.execute(data, userId)

  return NextResponse.json(contact, { status: 201 })
}

export const GET = withErrorHandler(withAuth(getHandler))
export const POST = withErrorHandler(withAuth(postHandler))
