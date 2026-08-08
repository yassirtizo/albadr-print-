import React, { useState, useEffect } from 'react';

const BAG_TYPES = {
  'Sac nontissé': 'non-tissé',
  'Sac luxe': 'luxe',
  'Sac kraft': 'kraft'
};

const DIMENSIONS = {
  poigne: ['20*20', '25*20', '29*22', '35*25', '37*30', '50*40', '50*50'],
  anses: ['30*30', '39*30', '40*39', '35*40', '10*50*40', '10*40*50', '10*50*50', '10*60*50']
};

const ListeDesTaches = ({ modalIntent, clearModalIntent }) => {
  const [orders, setOrders] = useState([]);
  const [clients, setClients] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [newOrder, setNewOrder] = useState({
    client_id: '',
    date: new Date().toLocaleDateString('fr-FR'),
    type_sac: 'Sac nontissé',
    couleur_sac: 'Blanc',
    couleur_impression: '',
    type_facture: 'HT',
    ice_number: '',
    avance: 0,
    dimensions: []
  });

  useEffect(() => {
    loadOrders();
    loadClients();
    
    if (modalIntent === 'nouvelle_commande') {
      setShowModal(true);
      clearModalIntent();
    }
  }, [modalIntent]);

  const loadOrders = async () => {
    try {
      const data = await window.electronAPI.getOrdersByStatus(['en_attendant', 'imprime']);
      setOrders(data);
    } catch (error) {
      console.error('Error loading orders:', error);
    }
  };

  const loadClients = async () => {
    try {
      const data = await window.electronAPI.getAllClients();
      setClients(data);
    } catch (error) {
      console.error('Error loading clients:', error);
    }
  };

  const handleDimensionToggle = (dim, category) => {
    const exists = newOrder.dimensions.find(d => d.dimension_label === dim);
    if (exists) {
      setNewOrder(prev => ({
        ...prev,
        dimensions: prev.dimensions.filter(d => d.dimension_label !== dim)
      }));
    } else {
      setNewOrder(prev => ({
        ...prev,
        dimensions: [...prev.dimensions, { 
          dimension_label: dim, 
          dimension_category: category,
          quantite: 0,
          prix_unitaire: 0,
          gratuit: 0
        }]
      }));
    }
  };

  const handleDimensionChange = (index, field, value) => {
    setNewOrder(prev => ({
      ...prev,
      dimensions: prev.dimensions.map((d, i) => 
        i === index ? { ...d, [field]: parseFloat(value) || 0 } : d
      )
    }));
  };

  const calculateTotal = () => {
    return newOrder.dimensions.reduce((sum, dim) => sum + (dim.quantite * dim.prix_unitaire), 0);
  };

  const handleSubmitOrder = async () => {
    try {
      const orderData = {
        ...newOrder,
        montant_total: calculateTotal()
      };
      await window.electronAPI.createOrder(orderData);
      setShowModal(false);
      loadOrders();
      setNewOrder({
        client_id: '',
        date: new Date().toLocaleDateString('fr-FR'),
        type_sac: 'Sac nontissé',
        couleur_sac: 'Blanc',
        couleur_impression: '',
        type_facture: 'HT',
        ice_number: '',
        avance: 0,
        dimensions: []
      });
    } catch (error) {
      console.error('Error creating order:', error);
    }
  };

  const handleStatusChange = async (orderId, newStatus) => {
    try {
      await window.electronAPI.updateOrderStatus(orderId, newStatus);
      loadOrders();
    } catch (error) {
      console.error('Error updating status:', error);
    }
  };

  const handleDeleteOrder = async (orderId) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer cette commande ?')) {
      try {
        await window.electronAPI.deleteOrder(orderId);
        loadOrders();
      } catch (error) {
        console.error('Error deleting order:', error);
      }
    }
  };

  const filteredOrders = orders.filter(order => 
    order.client_nom?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div>
      <header className="page-header">
        <div>
          <h2>Liste des tâches</h2>
          <p className="subtitle">Gestion des commandes en cours</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          Nouvelle Commande
        </button>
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

      {/* Orders Grid */}
      <div className="grid grid-2">
        {filteredOrders.map(order => (
          <div key={order.id} className="card" style={{ position: 'relative' }}>
            <div style={{ 
              position: 'absolute', 
              top: '10px', 
              right: '10px',
              padding: '4px 8px',
              background: order.status === 'en_attendant' ? '#E5BF16' : '#36469E',
              color: '#fff',
              borderRadius: '12px',
              fontSize: '0.75rem',
              fontWeight: 600
            }}>
              {order.status === 'en_attendant' ? 'En attendant' : 'Imprimé'}
            </div>
            
            <h4 style={{ color: '#36469E', marginBottom: '0.5rem' }}>
              {order.societe_ou_marque || order.client_nom}
            </h4>
            <p style={{ fontSize: '0.85rem', color: '#6c757d' }}>
              {order.type_sac} - {order.couleur_sac}
            </p>
            <p style={{ fontSize: '0.85rem', marginTop: '0.5rem' }}>
              Avance: {order.avance > 0 ? `${order.avance} DH` : 'Aucune'}
            </p>
            <p style={{ fontSize: '0.85rem', fontWeight: 700, color: '#E5BF16' }}>
              Montant: {order.montant_total} DH
            </p>
            
            <div style={{ marginTop: '1rem', display: 'flex', gap: '0.5rem' }}>
              <select
                value={order.status}
                onChange={(e) => handleStatusChange(order.id, e.target.value)}
                style={{ flex: 1, padding: '0.5rem', borderRadius: '4px', border: '1px solid #ddd' }}
              >
                <option value="en_attendant">En attendant</option>
                <option value="imprime">Imprimé</option>
                <option value="livre">Livré</option>
              </select>
              <button 
                className="btn btn-danger" 
                onClick={() => handleDeleteOrder(order.id)}
                style={{ padding: '0.5rem 1rem' }}
              >
                Supp
              </button>
            </div>
          </div>
        ))}
      </div>

      {filteredOrders.length === 0 && (
        <div className="card text-center" style={{ padding: '3rem' }}>
          <p style={{ color: '#6c757d' }}>Aucune commande trouvée</p>
        </div>
      )}

      {/* New Order Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Nouvelle Commande</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            
            <div className="form-group">
              <label>Client</label>
              <select
                value={newOrder.client_id}
                onChange={(e) => setNewOrder(prev => ({ ...prev, client_id: e.target.value }))}
              >
                <option value="">Sélectionner un client</option>
                {clients.map(client => (
                  <option key={client.id} value={client.id}>{client.nom}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Type de sac</label>
              <select
                value={newOrder.type_sac}
                onChange={(e) => setNewOrder(prev => ({ ...prev, type_sac: e.target.value }))}
              >
                {Object.keys(BAG_TYPES).map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Couleur du sac</label>
              <input
                type="text"
                value={newOrder.couleur_sac}
                onChange={(e) => setNewOrder(prev => ({ ...prev, couleur_sac: e.target.value }))}
                list="couleurs"
              />
              <datalist id="couleurs">
                <option value="Blanc" />
                <option value="Noir" />
              </datalist>
            </div>

            <div className="form-group">
              <label>Couleur d'impression</label>
              <input
                type="text"
                value={newOrder.couleur_impression}
                onChange={(e) => setNewOrder(prev => ({ ...prev, couleur_impression: e.target.value }))}
              />
            </div>

            <div className="form-group">
              <label>Dimensions</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.5rem', marginBottom: '1rem' }}>
                {Object.entries(DIMENSIONS).map(([category, dims]) => (
                  <div key={category}>
                    <strong style={{ fontSize: '0.8rem', color: '#6c757d' }}>{category === 'poigne' ? 'Poigné' : 'Anses'}</strong>
                    {dims.map(dim => (
                      <label key={dim} style={{ display: 'block', fontSize: '0.85rem', margin: '0.25rem 0' }}>
                        <input
                          type="checkbox"
                          checked={!!newOrder.dimensions.find(d => d.dimension_label === dim)}
                          onChange={() => handleDimensionToggle(dim, category)}
                        />{' '}
                        {dim}
                      </label>
                    ))}
                  </div>
                ))}
              </div>

              {newOrder.dimensions.map((dim, index) => (
                <div key={index} style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem', alignItems: 'center' }}>
                  <span style={{ minWidth: '80px', fontSize: '0.9rem' }}>{dim.dimension_label}</span>
                  <input
                    type="number"
                    placeholder="Quantité"
                    value={dim.quantite || ''}
                    onChange={(e) => handleDimensionChange(index, 'quantite', e.target.value)}
                    style={{ flex: 1, padding: '0.5rem' }}
                  />
                  <input
                    type="number"
                    placeholder="P.U"
                    value={dim.prix_unitaire || ''}
                    onChange={(e) => handleDimensionChange(index, 'prix_unitaire', e.target.value)}
                    style={{ flex: 1, padding: '0.5rem' }}
                  />
                </div>
              ))}
            </div>

            <div className="form-group">
              <label>Avance</label>
              <input
                type="number"
                value={newOrder.avance}
                onChange={(e) => setNewOrder(prev => ({ ...prev, avance: parseFloat(e.target.value) || 0 }))}
                placeholder="0"
              />
            </div>

            <div className="form-group">
              <label>Type de facture</label>
              <select
                value={newOrder.type_facture}
                onChange={(e) => setNewOrder(prev => ({ ...prev, type_facture: e.target.value }))}
              >
                <option value="HT">H.T</option>
                <option value="TTC">T.T.C</option>
              </select>
            </div>

            {newOrder.type_facture === 'TTC' && (
              <div className="form-group">
                <label>Numéro ICE</label>
                <input
                  type="text"
                  value={newOrder.ice_number}
                  onChange={(e) => setNewOrder(prev => ({ ...prev, ice_number: e.target.value }))}
                />
              </div>
            )}

            <div className="card" style={{ background: '#f5f5f5', marginBottom: '1rem' }}>
              <strong>Total: </strong>{calculateTotal()} DH
            </div>

            <button className="btn btn-primary" onClick={handleSubmitOrder} style={{ width: '100%' }}>
              Créer la commande
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ListeDesTaches;
