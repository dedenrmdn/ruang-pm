import { APP_CONFIG } from '@/lib/security';
import { okResponse, withApiHandler } from '@/lib/server-api';

export async function GET() {
  return withApiHandler(async () => {
    const dbConfigured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
    return okResponse({
      appName: APP_CONFIG.APP_NAME,
      appFullName: APP_CONFIG.APP_FULL_NAME,
      tagline: APP_CONFIG.TAGLINE,
      subtitle: APP_CONFIG.SUBTITLE,
      orgName: APP_CONFIG.ORG_NAME,
      privacyNotice: APP_CONFIG.PRIVACY_NOTICE,
      contentVersion: APP_CONFIG.CONTENT_VERSION,
      dbConfigured,
    });
  });
}
