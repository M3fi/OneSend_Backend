import { NextResponse } from 'next/server'
import { readFile } from 'fs/promises'
import { join } from 'path'
import { withAuth } from '@/src/shared/middleware/withAuth'
import { withErrorHandler } from '@/src/shared/middleware/withErrorHandler'

async function handler() {
  const filePath = join(process.cwd(), 'public', 'templates', 'Formato OneSend.xlsx')
  const buffer = await readFile(filePath)

  return new NextResponse(buffer, {
    status: 200,
    headers: {
      'Content-Type':
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition':
        'attachment; filename="Formato OneSend.xlsx"',
    },
  })
}

export const GET = withErrorHandler(withAuth(handler))
