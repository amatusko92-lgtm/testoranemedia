import React from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import { HAD_CACHE, usePage, useFirstPaintGate } from './cms/store';
import { Site } from './site/Site';
import { AdminGate } from './admin/AdminGate';
import { isAdminPath } from './cms/types';

const isAdmin = isAdminPath();

function App() {
  const store = usePage();
  // Первый визит: ждём контент из базы (до 3,5 с), чтобы не мигала стандартная страница.
  const show = useFirstPaintGate(store.ready, HAD_CACHE);
  if (isAdmin) return <AdminGate store={store} />;
  return show ? <Site page={store.page} /> : <div className="boot" aria-busy="true"><span>ORANE</span></div>;
}

createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>);
