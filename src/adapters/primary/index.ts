// Primary (Driving) Adapters
// These adapters initiate interactions with the application
// In this codebase: Next.js API routes that use the shared middleware

export { withErrorHandler, successResponse, errorResponse, createdResponse, noContentResponse } from '@/src/shared/middleware/withErrorHandler'
export { validateBody, validateQuery, parseId } from '@/src/shared/middleware/withValidation'
export { withAuth, withAdmin, withOptionalAuth, getUserId } from '@/src/shared/middleware/withAuth'
export type { AuthenticatedRequest } from '@/src/shared/middleware/withAuth'