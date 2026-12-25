import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router';
import { languages } from '@/i18n';
import { BaseLayout } from '@/layouts';

const Home = lazy(() => import('@/views/Home'));
const Calendar = lazy(() => import('@/views/Calendar'));
const Hirakana = lazy(() => import('@/views/Hirakana'));
const QRCode = lazy(() => import('@/views/QRCode'));
const TextImage = lazy(() => import('@/views/TextImage'));
const WidthChecker = lazy(() => import('@/views/WidthChecker'));
const NotFound = lazy(() => import('@/views/NotFound'));

// The routes of all languages share the same elements, so the state of a page
// is kept when switching the language.
const AppRoutes = () => (
  <Suspense fallback={null}>
    <Routes>
      {languages.map(({ code, prefix }) => (
        <Route key={code} path={prefix || '/'} element={<BaseLayout />}>
          <Route index element={<Home />} />
          <Route path="calendar" element={<Calendar />} />
          <Route path="hirakana" element={<Hirakana />} />
          <Route path="qrcode" element={<QRCode />} />
          <Route path="text_image" element={<TextImage />} />
          <Route path="width_checker" element={<WidthChecker />} />
        </Route>
      ))}
      <Route path="*" element={<NotFound />} />
    </Routes>
  </Suspense>
);

export default AppRoutes;
