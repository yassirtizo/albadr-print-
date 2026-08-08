import React, { useState, useEffect } from 'react';

const Clients = ({ modalIntent, clearModalIntent }) => {
  const [clients, setClients] = useState([]);
  const [showNewClientModal, setShowNewClientModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [newClient, setNewClient] = useState({
    nom: '',
    societe_ou_marque: '',
    telephone: '',
    ville: '',
    adresse: ''
  });
  const [newPayment, setNewPayment] = useState({
    client_id: '',
    montant: 0
  });

  useEffect(() => {
    loadClients();
    
    if (modalIntent === 'nouveau_client') {
      setShowNewClientModal(true);
      clearModalIntent();
    } else if (modalIntent === 'ajouter_paiement') {
      setShowPaymentModal(true);
      clearModalIntent();
    }
  }, [modalIntent]);

  const loadClients = async () => {
    try {
      const data = await window.electronAPI.getAllClients();
      setClients(data);
    } catch (error) {
      console.error('Error loading clients:', error);
    }
  };

  const handleCreateClient = async () => {
    try {
      await window.electronAPI.createClient(newClient);
      setShowNewClientModal(false);
      loadClients();
      setNewClient({ nom: '', societe_ou_marque: '', telephone: '', ville: '', adresse: '' });
    } catch (error) {
      console.error('Error creating client:', error);
    }
  };

  const handleCreatePayment = async () => {
    try {
      await window.electronAPI.createClientPayment(newPayment);
      setShowPaymentModal(false);
      loadClients();
      setNewPayment({ client_id: '', montant: 0 });
    } catch (error) {
      console.error('Error creating payment:', error);
    }
  };

  const handleDeleteClient = async (id) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer ce client ?')) {
      try {
        await window.electronAPI.deleteClient(id);
        loadClients();
      } catch (error) {
        console.error('Error deleting client:', error);
      }
    }
  };

  const openWhatsApp = (phone) => {
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    window.open(`https://wa.me/212${cleanPhone}`, '_blank');
  };

  const filteredClients = clients.filter(client => 
    client.nom?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div>
      <header className="page-header">
        <div>
          <h2>Clients</h2>
          <p className="subtitle">Annuaire des clients et historique</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => setShowPaymentModal(true)}>
            Ajouter un paiement
          </button>
          <button className="btn btn-primary" onClick={() => setShowNewClientModal(true)}>
            Nouveau client
          </button>
        </div>
      </header>

      {/* Search Bar */}
      <div className="card mb-2">
        <input
          type="text"
          placeholder="Rechercher par client..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{ width: '100%', padding: '0.75rem', border: '1px solid #E5BF16', borderRadius: '6px' }}
        />
      </div>

      {/* Clients List */}
      <div className="grid">
        {filteredClients.map(client => (
          <div key={client.id} className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <h4 style={{ color: '#36469E', marginBottom: '0.25rem' }}>{client.nom}</h4>
                {client.societe_ou_marque && (
                  <p style={{ fontSize: '0.85rem', color: '#6c757d' }}>{client.societe_ou_marque}</p>
                )}
                <p style={{ fontSize: '0.85rem', color: '#6c757d' }}>
                  {client.ville} - {client.telephone}
                </p>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button className="btn btn-secondary" onClick={() => openWhatsApp(client.telephone)}>
                  WhatsApp
                </button>
                <button className="btn btn-danger" onClick={() => handleDeleteClient(client.id)}>
                  Supp
                </button>
              </div>
            </div>
            
            <div style={{ marginTop: '1rem' }}>
              <div className="progress-bar">
                <div className="progress-bar-fill paid" style={{ width: '0%' }}>0%</div>
              </div>
              <p style={{ fontSize: '0.8rem', color: '#6c757d', marginTop: '0.25rem' }}>
                0 / 0 DH (0%)
              </p>
            </div>
          </div>
        ))}
      </div>

      {filteredClients.length === 0 && (
        <div className="card text-center" style={{ padding: '3rem' }}>
          <p style={{ color: '#6c757d' }}>Aucun client trouvé</p>
        </div>
      )}

      {/* New Client Modal */}
      {showNewClientModal && (
        <div className="modal-overlay" onClick={() => setShowNewClientModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Nouveau client</h3>
              <button className="modal-close" onClick={() => setShowNewClientModal(false)}>&times;</button>
            </div>
            
            <div className="form-group">
              <label>Nom</label>
              <input
                type="text"
                value={newClient.nom}
                onChange={(e) => setNewClient(prev => ({ ...prev, nom: e.target.value }))}
              />
            </div>

            <div className="form-group">
              <label>Société ou marque</label>
              <input
                type="text"
                value={newClient.societe_ou_marque}
                onChange={(e) => setNewClient(prev => ({ ...prev, societe_ou_marque: e.target.value }))}
              />
            </div>

            <div className="form-group">
              <label>Téléphone</label>
              <input
                type="text"
                value={newClient.telephone}
                onChange={(e) => setNewClient(prev => ({ ...prev, telephone: e.target.value }))}
              />
            </div>

            <div className="form-group">
              <label>Ville</label>
              <input
                type="text"
                value={newClient.ville}
                onChange={(e) => setNewClient(prev => ({ ...prev, ville: e.target.value }))}
              />
            </div>

            <div className="form-group">
              <label>Adresse</label>
              <input
                type="text"
                value={newClient.adresse}
                onChange={(e) => setNewClient(prev => ({ ...prev, adresse: e.target.value }))}
              />
            </div>

            <button className="btn btn-primary" onClick={handleCreateClient} style={{ width: '100%' }}>
              Créer le client
            </button>
          </div>
        </div>
      )}

      {/* Add Payment Modal */}
      {showPaymentModal && (
        <div className="modal-overlay" onClick={() => setShowPaymentModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Ajouter un paiement</h3>
              <button className="modal-close" onClick={() => setShowPaymentModal(false)}>&times;</button>
            </div>
            
            <div className="form-group">
              <label>Client</label>
              <select
                value={newPayment.client_id}
                onChange={(e) => setNewPayment(prev => ({ ...prev, client_id: e.target.value }))}
              >
                <option value="">Sélectionner un client</option>
                {clients.map(client => (
                  <option key={client.id} value={client.id}>{client.nom}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Montant</label>
              <input
                type="number"
                value={newPayment.montant}
                onChange={(e) => setNewPayment(prev => ({ ...prev, montant: parseFloat(e.target.value) || 0 }))}
              />
            </div>

            <button className="btn btn-primary" onClick={handleCreatePayment} style={{ width: '100%' }}>
              Enregistrer le paiement
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Clients;
