import React, { useState, useEffect } from 'react';

const TableauDeBord = ({ onDeepLink }) => {
  const [chartData, setChartData] = useState([]);

  const shortcuts = [
    { label: 'Nouvelle Commande', page: 'liste_des_taches', modal: 'nouvelle_commande' },
    { label: 'Devis', page: 'services', modal: 'devis' },
    { label: 'Ticket', page: 'services', modal: 'ticket' },
    { label: 'Acheter un produit', page: 'fournisseurs', modal: 'acheter_produit' },
    { label: 'Nouveau client', page: 'clients', modal: 'nouveau_client' },
    { label: 'Nouveau fournisseur', page: 'fournisseurs', modal: 'nouveau_fournisseur' },
    { label: 'Export Bilan', page: 'comptabilite', modal: 'export_bilan' }
  ];

  const handleShortcutClick = (shortcut) => {
    onDeepLink(shortcut.page, shortcut.modal);
  };

  // Mock chart data - will be replaced with real data from backend
  useEffect(() => {
    const months = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'];
    const mockData = months.map(month => ({
      month,
      entrees: Math.floor(Math.random() * 50000),
      sorties: Math.floor(Math.random() * 30000),
      revenuNet: 0
    }));
    mockData.forEach(d => d.revenuNet = d.entrees - d.sorties);
    setChartData(mockData);
  }, []);

  return (
    <div>
      <header className="page-header">
        <div>
          <h2>Tableau de bord</h2>
          <p className="subtitle">Vue d\'ensemble de l\'activité</p>
        </div>
      </header>

      {/* Chart Section */}
      <div className="card mb-2">
        <h3 className="card-title">Évolution mensuelle</h3>
        <div style={{ height: '300px', display: 'flex', alignItems: 'flex-end', gap: '8px', padding: '20px 0' }}>
          {chartData.map((data, index) => {
            const maxValue = Math.max(...chartData.map(d => Math.max(d.entrees, d.sorties, Math.abs(d.revenuNet))));
            const barHeight = maxValue > 0 ? (Math.abs(data.revenuNet) / maxValue) * 250 : 0;
            return (
              <div key={index} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <div 
                  style={{ 
                    width: '40px', 
                    height: `${barHeight}px`, 
                    background: data.revenuNet >= 0 ? '#E5BF16' : '#36469E',
                    borderRadius: '4px 4px 0 0',
                    transition: 'height 0.3s ease'
                  }}
                  title={`Revenu net: ${data.revenuNet.toLocaleString()} DH`}
                />
                <span style={{ fontSize: '0.7rem', marginTop: '4px', color: '#6c757d' }}>{data.month}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Shortcuts Section */}
      <div>
        <h3 className="card-title mb-1">Raccourcis</h3>
        <div className="grid grid-3">
          {shortcuts.map((shortcut, index) => (
            <button
              key={index}
              className="card"
              onClick={() => handleShortcutClick(shortcut)}
              style={{ 
                textAlign: 'left', 
                cursor: 'pointer',
                border: '2px solid #E5BF16',
                transition: 'transform 0.2s ease, box-shadow 0.2s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(229, 191, 22, 0.3)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 2px 8px rgba(0, 0, 0, 0.08)';
              }}
            >
              <h4 style={{ color: '#36469E', fontWeight: 700 }}>{shortcut.label}</h4>
              <span style={{ fontSize: '0.8rem', color: '#6c757d' }}>Cliquez pour accéder</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default TableauDeBord;
