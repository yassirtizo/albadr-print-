import React, { useState } from 'react';

const Services = ({ modalIntent, clearModalIntent }) => {
  const [activeTab, setActiveTab] = useState('devis');
  
  // Devis state
  const [devisData, setDevisData] = useState({
    client: '',
    date: new Date().toLocaleDateString('fr-FR'),
    products: [{ designation: '', quantite: 0, grammage: '', pu: 0 }]
  });
  
  // Ticket state
  const [ticketData, setTicketData] = useState({
    client: '',
    telephone: '',
    adresse: '',
    dimension: '',
    nombreTickets: 1,
    quantite1: 0,
    quantiteDerniere: 0
  });

  React.useEffect(() => {
    if (modalIntent === 'devis') {
      setActiveTab('devis');
      clearModalIntent();
    } else if (modalIntent === 'ticket') {
      setActiveTab('ticket');
      clearModalIntent();
    }
  }, [modalIntent]);

  const handleAddProduct = () => {
    setDevisData(prev => ({
      ...prev,
      products: [...prev.products, { designation: '', quantite: 0, grammage: '', pu: 0 }]
    }));
  };

  const handleProductChange = (index, field, value) => {
    setDevisData(prev => ({
      ...prev,
      products: prev.products.map((p, i) => 
        i === index ? { ...p, [field]: field === 'designation' || field === 'grammage' ? value : parseFloat(value) || 0 } : p
      )
    }));
  };

  const calculateDevisTotal = () => {
    return devisData.products.reduce((sum, p) => sum + (p.quantite * p.pu), 0);
  };

  const handleGenerateDevis = async () => {
    try {
      await window.electronAPI.generateDevisPDF({
        ...devisData,
        total: calculateDevisTotal()
      });
      alert('Devis généré avec succès !');
    } catch (error) {
      console.error('Error generating devis:', error);
      alert('Erreur lors de la génération du devis');
    }
  };

  const handleGenerateTickets = async () => {
    try {
      await window.electronAPI.generateTicketPDF(ticketData);
      alert('Tickets générés avec succès !');
    } catch (error) {
      console.error('Error generating tickets:', error);
      alert('Erreur lors de la génération des tickets');
    }
  };

  return (
    <div>
      <header className="page-header">
        <div>
          <h2>Services</h2>
          <p className="subtitle">Générateur de Devis et Tickets</p>
        </div>
      </header>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem' }}>
        <button
          className={`btn ${activeTab === 'devis' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setActiveTab('devis')}
        >
          Devis
        </button>
        <button
          className={`btn ${activeTab === 'ticket' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setActiveTab('ticket')}
        >
          Ticket
        </button>
      </div>

      {activeTab === 'devis' && (
        <div className="card">
          <h3 className="card-title">Générateur de Devis</h3>
          
          <div className="form-group">
            <label>Client</label>
            <input
              type="text"
              value={devisData.client}
              onChange={(e) => setDevisData(prev => ({ ...prev, client: e.target.value }))}
              placeholder="Nom du client"
            />
          </div>

          <div className="form-group">
            <label>Date</label>
            <input type="text" value={devisData.date} readOnly style={{ background: '#f5f5f5' }} />
          </div>

          <div className="form-group">
            <label>Produits</label>
            {devisData.products.map((product, index) => (
              <div key={index} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr auto', gap: '0.5rem', marginBottom: '0.5rem', alignItems: 'center' }}>
                <input
                  type="text"
                  placeholder="Désignation"
                  value={product.designation}
                  onChange={(e) => handleProductChange(index, 'designation', e.target.value)}
                />
                <input
                  type="number"
                  placeholder="Qté"
                  value={product.quantite || ''}
                  onChange={(e) => handleProductChange(index, 'quantite', e.target.value)}
                />
                <input
                  type="text"
                  placeholder="Grammage"
                  value={product.grammage}
                  onChange={(e) => handleProductChange(index, 'grammage', e.target.value)}
                />
                <input
                  type="number"
                  placeholder="P.U (HT)"
                  value={product.pu || ''}
                  onChange={(e) => handleProductChange(index, 'pu', e.target.value)}
                />
                <span style={{ fontWeight: 600, color: '#E5BF16' }}>
                  {(product.quantite * product.pu).toFixed(2)} DH
                </span>
              </div>
            ))}
            <button className="btn btn-secondary mt-1" onClick={handleAddProduct}>
              + Ajouter un produit
            </button>
          </div>

          <div className="card" style={{ background: '#f5f5f5', marginTop: '1rem' }}>
            <strong style={{ fontSize: '1.2rem', color: '#36469E' }}>Total: </strong>
            <span style={{ fontSize: '1.2rem', color: '#E5BF16', fontWeight: 700 }}>{calculateDevisTotal().toFixed(2)} DH</span>
          </div>

          <button className="btn btn-primary mt-2" onClick={handleGenerateDevis} style={{ width: '100%' }}>
            Générer PDF Devis & Enregistrer
          </button>
        </div>
      )}

      {activeTab === 'ticket' && (
        <div className="card">
          <h3 className="card-title">Générateur de Tickets</h3>
          
          <div className="form-group">
            <label>Client</label>
            <input
              type="text"
              value={ticketData.client}
              onChange={(e) => setTicketData(prev => ({ ...prev, client: e.target.value }))}
              placeholder="Nom du client"
            />
          </div>

          <div className="form-group">
            <label>Téléphone</label>
            <input
              type="text"
              value={ticketData.telephone}
              onChange={(e) => setTicketData(prev => ({ ...prev, telephone: e.target.value }))}
              placeholder="Numéro de téléphone"
            />
          </div>

          <div className="form-group">
            <label>Adresse</label>
            <input
              type="text"
              value={ticketData.adresse}
              onChange={(e) => setTicketData(prev => ({ ...prev, adresse: e.target.value }))}
              placeholder="Adresse"
            />
          </div>

          <div className="form-group">
            <label>Dimension</label>
            <input
              type="text"
              value={ticketData.dimension}
              onChange={(e) => setTicketData(prev => ({ ...prev, dimension: e.target.value }))}
              placeholder="ex: 35*25"
            />
          </div>

          <div className="form-group">
            <label>Nombre de tickets</label>
            <input
              type="number"
              value={ticketData.nombreTickets}
              onChange={(e) => setTicketData(prev => ({ ...prev, nombreTickets: parseInt(e.target.value) || 1 }))}
              min="1"
            />
          </div>

          <div className="form-group">
            <label>Quantité 1ère étiquette</label>
            <input
              type="number"
              value={ticketData.quantite1}
              onChange={(e) => setTicketData(prev => ({ ...prev, quantite1: parseInt(e.target.value) || 0 }))}
            />
          </div>

          {ticketData.nombreTickets > 1 && (
            <div className="form-group">
              <label>Quantité dernières étiquettes</label>
              <input
                type="number"
                value={ticketData.quantiteDerniere}
                onChange={(e) => setTicketData(prev => ({ ...prev, quantiteDerniere: parseInt(e.target.value) || 0 }))}
              />
            </div>
          )}

          <button className="btn btn-primary mt-2" onClick={handleGenerateTickets} style={{ width: '100%' }}>
            Générer PDF Tickets
          </button>
        </div>
      )}
    </div>
  );
};

export default Services;
