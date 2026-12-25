import { BrowserRouter } from 'react-router';
import { MessageContainer } from '@/components/Message';
import AppRoutes from '@/routes';
import '@/styles/index.css';

const App = () => (
  <BrowserRouter>
    <AppRoutes />
    <MessageContainer />
  </BrowserRouter>
);

export default App;
