import { Suspense } from 'react';
import { Outlet } from 'react-router';
import Header from '../Header';

const Base = () => (
  <>
    <Header />
    <main>
      <Suspense fallback={null}>
        <Outlet />
      </Suspense>
    </main>
  </>
);

export default Base;
