import { I18nextProvider } from 'react-i18next';
import { useLocation } from 'react-router';
import { MessageContainer } from '@/components/Message';
import { getI18n, getLanguage } from '@/i18n';
import AppRoutes from '@/routes';
import { usePageMeta } from '@/seo/usePageMeta';
import '@/styles/index.css';

const App = () => {
  const { pathname } = useLocation();
  usePageMeta(pathname);

  return (
    <I18nextProvider i18n={getI18n(getLanguage(pathname))}>
      <AppRoutes />
      <MessageContainer />
    </I18nextProvider>
  );
};

export default App;
