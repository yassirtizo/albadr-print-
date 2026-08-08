import React, { useState } from 'react';

const Comptabilite = ({ modalIntent, clearModalIntent }) => {
  const [period, setPeriod] = useState('ce_mois');
  
  const kpis = {
    totalEntrees: 0,
    totalSorties: 0,
    beneficeNet: 0
  };

  React.useEffect(() => {
    if (modalIntent === 'export_bilan') {
      handleExportBilan();
      clearModalIntent();
    }
  }, [modalIntent]);

  const handleExportBilan = async () => {
    try {
      await window.electronAPI.generateBilanPDF({ period });
      alert('Bilan exporté avec succès !');
    } catch (error) {
      console.error('Error exporting bilan:', error);
      alert('Erreur lors de l\'export du bilan');
    }
  };

  return (
    <div>
      <header className="page-header">
        <div>
          <h2>Comptabilité</h2>
          <p className="subtitle">Suivi financier et bilans</p>
        </div>
        <button className="btn btn-primary" onClick={handleExportBilan}>
          Export Bilan
        </button>
      </header>

      {/* Period Selector */}
      <div className="card mb-2">
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          <button
            className={`btn ${period === 'ce_mois' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setPeriod('ce_mois')}
          >
            Ce mois
          </button>
          <button
            className={`btn ${period === 'cette_annee' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setPeriod('cette_annee')}
          >
            Cette année
          </button>
          <button
            className={`btn ${period === 'annee_precise' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setPeriod('annee_precise')}
          >
            Année précise
          </button>
          <button
            className={`btn ${period === 'mois_precis' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setPeriod('mois_precis')}
          >
            Mois précis
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-3 mb-2">
        <div className="card" style={{ borderLeft: '4px solid #E5BF16' }}>
          <h4 style={{ color: '#6c757d', fontSize: '0.9rem' }}>Total Entrées</h4>
          <p style={{ fontSize: '1.5rem', fontWeight: 700, color: '#36469E' }}>
            {kpis.totalEntrees.toLocaleString()} DH
          </p>
        </div>
        <div className="card" style={{ borderLeft: '4px solid #36469E' }}>
          <h4 style={{ color: '#6c757d', fontSize: '0.9rem' }}>Total Sorties</h4>
          <p style={{ fontSize: '1.5rem', fontWeight: 700, color: '#36469E' }}>
            {kpis.totalSorties.toLocaleString()} DH
          </p>
        </div>
        <div className="card" style={{ borderLeft: `4px solid ${kpis.beneficeNet >= 0 ? '#28a745' : '#dc3545'}` }}>
          <h4 style={{ color: '#6c757d', fontSize: '0.9rem' }}>Bénéfice Net</h4>
          <p style={{ fontSize: '1.5rem', fontWeight: 700, color: kpis.beneficeNet >= 0 ? '#28a745' : '#dc3545' }}>
            {kpis.beneficeNet.toLocaleString()} DH
          </p>
        </div>
      </div>

      {/* Entrées Dashboard */}
      <div className="card mb-2">
        <h3 className="card-title">Entrées</h3>
        <p style={{ color: '#6c757d', fontSize: '0.9rem' }}>Commandes 100% payées</p>
        <div style={{ marginTop: '1rem', textAlign: 'center', padding: '2rem', color: '#6c757d' }}>
          Aucune entrée pour cette période
        </div>
      </div>

      {/* Sorties Dashboard */}
      <div className="card">
        <h3 className="card-title">Sorties</h3>
        <p style={{ color: '#6c757d', fontSize: '0.9rem' }}>Achats 100% payés</p>
        <div style={{ marginTop: '1rem', textAlign: 'center', padding: '2rem', color: '#6c757d' }}>
          Aucune sortie pour cette période
        </div>
      </div>
    </div>
  );
};

export default Comptabilite;
