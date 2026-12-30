import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import LegalPage from './components/LegalPage.jsx';
import LoginPage from './components/LoginPage.jsx';
import './styles.css';
import Workspace from './components/Workspace.jsx';
import BI from './components/BI.jsx';
import BusonDev from './components/BusonDev.jsx';
import AboutPage from './components/AboutPage.jsx';
import ApiPage from './components/ApiPage.jsx';
import UseCasesPage from './components/UseCasesPage.jsx';
import ProductsPage from './components/ProductsPage.jsx';
import SignInPopup from './components/SignInPopup.jsx';
import './mobile.css';

const root = document.getElementById('root');
const page = root.dataset.page;
const screens = { login: <LoginPage />, app: <Workspace />, bi: <BI />, dev: <BusonDev />, about: <AboutPage />, api: <ApiPage />, usecases: <UseCasesPage />, products: <ProductsPage /> };

createRoot(root).render(
  <StrictMode>
    {screens[page] || (page ? <LegalPage page={page} /> : <App />)}
    {/* Not on the sign-in page itself, nor in the workspace, where the link there means log out. */}
    {page !== 'login' && page !== 'app' && <SignInPopup />}
  </StrictMode>
);
