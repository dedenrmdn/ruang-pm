import { Suspense } from 'react';
import { ParticipantWorkspace } from '@/components/ParticipantWorkspace';

export default function HomePage() {
  return (
    <Suspense fallback={<div className="container-narrow" style={{ paddingTop: '3rem', textAlign: 'center' }}>Memuat RUANG PM...</div>}>
      <ParticipantWorkspace />
    </Suspense>
  );
}
