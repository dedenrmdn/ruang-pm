import { NextResponse } from 'next/server';
import { AppError, sanitizeText } from '@/lib/security';
import { buildOrganizationalReport, exportBatchCsv, okResponse, requireAuth, withApiHandler } from '@/lib/server-api';

export async function GET(req: Request) {
  return withApiHandler(async () => {
    requireAuth(req, ['facilitator']);
    const url = new URL(req.url);
    const batchId = sanitizeText(url.searchParams.get('batchId') || '', 80);
    const format = sanitizeText(url.searchParams.get('format') || 'json', 20);
    const type = sanitizeText(url.searchParams.get('type') || 'summary', 20) as 'summary' | 'responses' | 'groups' | 'ideas';

    if (!batchId) throw new AppError('INVALID_INPUT', 'batchId diperlukan.', 400);

    if (format === 'csv') {
      const safeType: 'summary' | 'responses' | 'groups' | 'ideas' = ['summary', 'responses', 'groups', 'ideas'].includes(type)
        ? type
        : 'summary';
      const { filename, csv } = await exportBatchCsv(batchId, safeType);
      return new NextResponse('\uFEFF' + csv, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="${filename}"`,
        },
      });
    }

    const report = await buildOrganizationalReport(batchId);
    return okResponse(report);
  });
}
