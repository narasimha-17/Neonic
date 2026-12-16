import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import LegalPage from './components/LegalPage.jsx';
import LoginPage from './components/LoginPage.jsx';
import './styles.css';
import Workspace from './components/Workspace.jsx';
import BI from './components/BI.jsx';
import BusonDev from './components/BusonDev.jsx';

const root = document.getElementById('root');
const page = root.dataset.page;
const screens = { login: <LoginPage />, app: <Workspace />, bi: <BI />, dev: <BusonDev /> };

createRoot(root).render(
  <StrictMode>
    {screens[page] || (page ? <LegalPage page={page} /> : <App />)}
  </StrictMode>
);
