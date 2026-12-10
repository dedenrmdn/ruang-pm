import { Suspense } from 'react';
import { FacilitatorDeck } from '@/components/FacilitatorDeck';

export default function FacilitatorPage() {
  return (
    <Suspense fallback={<div className="container-narrow" style={{ paddingTop: '3rem', textAlign: 'center' }}>Memuat Layar Fasilitator RUANG PM...</div>}>
      <FacilitatorDeck />
    </Suspense>
  );
}
