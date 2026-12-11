import { Suspense, lazy } from 'react';
import PageWrapper from '../../layouts/PageWrapper';
import PageLoader from '../../components/common/PageLoader';

const ParallaxMenu = lazy(() => import('./components/ParallaxMenu'));

const Menu = () => {
  return (
    <PageWrapper className="relative h-dvh overflow-hidden bg-black">
      {/*
        ParallaxMenu handles its own full-screen layout.
        We wrap it in a container that ensures it sits below the navbar
        and fills the rest of the screen cleanly.
      */}
      <div className="absolute inset-0 z-40 bg-black pt-16 lg:pt-20">
        <Suspense fallback={<PageLoader fullScreen={false} label="Đang tải thực đơn..." />}>
          <ParallaxMenu />
        </Suspense>
      </div>
    </PageWrapper>
  );
};

export default Menu;
