import React from 'react';

const NAV_ITEMS = [
  { id: 'tableau_de_bord', label: 'Tableau de bord' },
  { id: 'liste_des_taches', label: 'Liste des tâches' },
  { id: 'services', label: 'Services' },
  { id: 'comptabilite', label: 'Comptabilité' },
  { id: 'clients', label: 'Clients' },
  { id: 'fournisseurs', label: 'Fournisseurs' }
];

const Sidebar = ({ currentPage, onNavigate }) => {
  return (
    <nav className="sidebar">
      <div className="sidebar-header">
        <h1>AlBadrPrint</h1>
      </div>
      <ul className="nav-list">
        {NAV_ITEMS.map(item => (
          <li key={item.id}>
            <button
              className={`nav-item ${currentPage === item.id ? 'active' : ''}`}
              onClick={() => onNavigate(item.id)}
            >
              {item.label}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
};

export default Sidebar;
