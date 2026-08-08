import React, { useState } from 'react';
import Sidebar from './components/Sidebar';
import TableauDeBord from './pages/TableauDeBord';
import ListeDesTaches from './pages/ListeDesTaches';
import Services from './pages/Services';
import Comptabilite from './pages/Comptabilite';
import Clients from './pages/Clients';
import Fournisseurs from './pages/Fournisseurs';
import './styles/App.css';

const PAGES = {
  tableau_de_bord: 'tableau_de_bord',
  liste_des_taches: 'liste_des_taches',
  services: 'services',
  comptabilite: 'comptabilite',
  clients: 'clients',
  fournisseurs: 'fournisseurs'
};

function App() {
  const [currentPage, setCurrentPage] = useState(PAGES.tableau_de_bord);
  const [modalIntent, setModalIntent] = useState(null);

  const handleNavigate = (page) => {
    setCurrentPage(page);
    setModalIntent(null);
  };

  const handleDeepLink = (page, modal) => {
    setCurrentPage(page);
    setModalIntent(modal);
  };

  return (
    <div className="app">
      <Sidebar currentPage={currentPage} onNavigate={handleNavigate} />
      <main className="main-content">
        {currentPage === PAGES.tableau_de_bord && (
          <TableauDeBord onDeepLink={handleDeepLink} />
        )}
        {currentPage === PAGES.liste_des_taches && (
          <ListeDesTaches modalIntent={modalIntent} clearModalIntent={() => setModalIntent(null)} />
        )}
        {currentPage === PAGES.services && (
          <Services modalIntent={modalIntent} clearModalIntent={() => setModalIntent(null)} />
        )}
        {currentPage === PAGES.comptabilite && (
          <Comptabilite modalIntent={modalIntent} clearModalIntent={() => setModalIntent(null)} />
        )}
        {currentPage === PAGES.clients && (
          <Clients modalIntent={modalIntent} clearModalIntent={() => setModalIntent(null)} />
        )}
        {currentPage === PAGES.fournisseurs && (
          <Fournisseurs modalIntent={modalIntent} clearModalIntent={() => setModalIntent(null)} />
        )}
      </main>
    </div>
  );
}

export default App;
