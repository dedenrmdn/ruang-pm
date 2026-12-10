import { buildParticipantReport, okResponse, requireAuth, withApiHandler } from '@/lib/server-api';

export async function GET(req: Request) {
  return withApiHandler(async () => {
    const auth = requireAuth(req, ['participant']);
    const report = await buildParticipantReport(auth.batchId!, auth.participantId!);
    return okResponse(report);
  });
}
