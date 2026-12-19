import React, { Suspense, lazy } from 'react';
import PageWrapper from '../../layouts/PageWrapper';
import PageLoader from '../../components/common/PageLoader';

const ParallaxMenu = lazy(() => import('./components/ParallaxMenu'));

const Menu: React.FC = () => {
  return (
    <PageWrapper className="relative h-dvh overflow-hidden bg-black">
      <div className="absolute inset-0 z-40 bg-black pt-16 lg:pt-20">
        <Suspense fallback={<PageLoader fullScreen={false} label="Đang tải thực đơn..." />}>
          <ParallaxMenu />
        </Suspense>
      </div>
    </PageWrapper>
  );
};

export default Menu;
