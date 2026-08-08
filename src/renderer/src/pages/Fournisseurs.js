import React, { useState, useEffect } from 'react';

const PRODUCT_TYPES = ['Marchandises', 'En cre', 'Chiché', 'Consommable', 'Serigraphie', 'Autre'];

const Fournisseurs = ({ modalIntent, clearModalIntent }) => {
  const [fournisseurs, setFournisseurs] = useState([]);
  const [showNewFournisseurModal, setShowNewFournisseurModal] = useState(false);
  const [showAcheterModal, setShowAcheterModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  
  const [newFournisseur, setNewFournisseur] = useState({
    nom: '',
    societe_ou_marque: '',
    telephone: '',
    ville: '',
    adresse: '',
    type_produit: 'Marchandises'
  });
  
  const [newAchat, setNewAchat] = useState({
    fournisseur_id: '',
    produits: [{ nom: '' }],
    montant_total: 0
  });
  
  const [newPayment, setNewPayment] = useState({
    fournisseur_id: '',
    montant: 0
  });

  useEffect(() => {
    loadFournisseurs();
    
    if (modalIntent === 'nouveau_fournisseur') {
      setShowNewFournisseurModal(true);
      clearModalIntent();
    } else if (modalIntent === 'acheter_produit') {
      setShowAcheterModal(true);
      clearModalIntent();
    }
  }, [modalIntent]);

  const loadFournisseurs = async () => {
    try {
      const data = await window.electronAPI.getAllFournisseurs();
      setFournisseurs(data);
    } catch (error) {
      console.error('Error loading fournisseurs:', error);
    }
  };

  const handleCreateFournisseur = async () => {
    try {
      await window.electronAPI.createFournisseur(newFournisseur);
      setShowNewFournisseurModal(false);
      loadFournisseurs();
      setNewFournisseur({ nom: '', societe_ou_marque: '', telephone: '', ville: '', adresse: '', type_produit: 'Marchandises' });
    } catch (error) {
      console.error('Error creating fournisseur:', error);
    }
  };

  const handleAddProduct = () => {
    setNewAchat(prev => ({
      ...prev,
      produits: [...prev.produits, { nom: '' }]
    }));
  };

  const handleProductChange = (index, value) => {
    setNewAchat(prev => ({
      ...prev,
      produits: prev.produits.map((p, i) => i === index ? { ...p, nom: value } : p)
    }));
  };

  const handleCreateAchat = async () => {
    try {
      await window.electronAPI.createAchat(newAchat);
      
      // Open WhatsApp with products
      const fournisseur = fournisseurs.find(f => f.id == newAchat.fournisseur_id);
      if (fournisseur && fournisseur.telephone) {
        const productList = newAchat.produits.map(p => `- ${p.nom}`).join('%0A');
        const message = `Bonjour, je voudrais commander:%0A${productList}`;
        const cleanPhone = fournisseur.telephone.replace(/[^0-9]/g, '');
        window.open(`https://wa.me/212${cleanPhone}?text=${message}`, '_blank');
      }
      
      setShowAcheterModal(false);
      loadFournisseurs();
      setNewAchat({ fournisseur_id: '', produits: [{ nom: '' }], montant_total: 0 });
    } catch (error) {
      console.error('Error creating achat:', error);
    }
  };

  const handleCreatePayment = async () => {
    try {
      await window.electronAPI.createFournisseurPayment(newPayment);
      setShowPaymentModal(false);
      loadFournisseurs();
      setNewPayment({ fournisseur_id: '', montant: 0 });
    } catch (error) {
      console.error('Error creating payment:', error);
    }
  };

  const openWhatsApp = (phone) => {
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    window.open(`https://wa.me/212${cleanPhone}`, '_blank');
  };

  const filteredFournisseurs = fournisseurs.filter(f => 
    f.nom?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div>
      <header className="page-header">
        <div>
          <h2>Fournisseurs</h2>
          <p className="subtitle">Annuaire des fournisseurs et achats</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={() => setShowPaymentModal(true)}>
            Ajouter un paiement
          </button>
          <button className="btn btn-primary" onClick={() => setShowAcheterModal(true)}>
            Acheter un produit
          </button>
          <button className="btn btn-primary" onClick={() => setShowNewFournisseurModal(true)}>
            Nouveau fournisseur
          </button>
        </div>
      </header>

      {/* Search Bar */}
      <div className="card mb-2">
        <input
          type="text"
          placeholder="Rechercher par fournisseur..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{ width: '100%', padding: '0.75rem', border: '1px solid #E5BF16', borderRadius: '6px' }}
        />
      </div>

      {/* Fournisseurs List */}
      <div className="grid">
        {filteredFournisseurs.map(fournisseur => (
          <div key={fournisseur.id} className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <h4 style={{ color: '#36469E', marginBottom: '0.25rem' }}>{fournisseur.nom}</h4>
                {fournisseur.societe_ou_marque && (
                  <p style={{ fontSize: '0.85rem', color: '#6c757d' }}>{fournisseur.societe_ou_marque}</p>
                )}
                <p style={{ fontSize: '0.85rem', color: '#6c757d' }}>
                  {fournisseur.type_produit} - {fournisseur.ville}
                </p>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button className="btn btn-secondary" onClick={() => openWhatsApp(fournisseur.telephone)}>
                  WhatsApp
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

      {filteredFournisseurs.length === 0 && (
        <div className="card text-center" style={{ padding: '3rem' }}>
          <p style={{ color: '#6c757d' }}>Aucun fournisseur trouvé</p>
        </div>
      )}

      {/* New Fournisseur Modal */}
      {showNewFournisseurModal && (
        <div className="modal-overlay" onClick={() => setShowNewFournisseurModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Nouveau fournisseur</h3>
              <button className="modal-close" onClick={() => setShowNewFournisseurModal(false)}>&times;</button>
            </div>
            
            <div className="form-group">
              <label>Nom</label>
              <input
                type="text"
                value={newFournisseur.nom}
                onChange={(e) => setNewFournisseur(prev => ({ ...prev, nom: e.target.value }))}
              />
            </div>

            <div className="form-group">
              <label>Société ou marque</label>
              <input
                type="text"
                value={newFournisseur.societe_ou_marque}
                onChange={(e) => setNewFournisseur(prev => ({ ...prev, societe_ou_marque: e.target.value }))}
              />
            </div>

            <div className="form-group">
              <label>Téléphone</label>
              <input
                type="text"
                value={newFournisseur.telephone}
                onChange={(e) => setNewFournisseur(prev => ({ ...prev, telephone: e.target.value }))}
              />
            </div>

            <div className="form-group">
              <label>Ville</label>
              <input
                type="text"
                value={newFournisseur.ville}
                onChange={(e) => setNewFournisseur(prev => ({ ...prev, ville: e.target.value }))}
              />
            </div>

            <div className="form-group">
              <label>Adresse</label>
              <input
                type="text"
                value={newFournisseur.adresse}
                onChange={(e) => setNewFournisseur(prev => ({ ...prev, adresse: e.target.value }))}
              />
            </div>

            <div className="form-group">
              <label>Type de produit</label>
              <select
                value={newFournisseur.type_produit}
                onChange={(e) => setNewFournisseur(prev => ({ ...prev, type_produit: e.target.value }))}
              >
                {PRODUCT_TYPES.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>

            <button className="btn btn-primary" onClick={handleCreateFournisseur} style={{ width: '100%' }}>
              Créer le fournisseur
            </button>
          </div>
        </div>
      )}

      {/* Acheter Modal */}
      {showAcheterModal && (
        <div className="modal-overlay" onClick={() => setShowAcheterModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Acheter un produit</h3>
              <button className="modal-close" onClick={() => setShowAcheterModal(false)}>&times;</button>
            </div>
            
            <div className="form-group">
              <label>Fournisseur</label>
              <select
                value={newAchat.fournisseur_id}
                onChange={(e) => setNewAchat(prev => ({ ...prev, fournisseur_id: e.target.value }))}
              >
                <option value="">Sélectionner un fournisseur</option>
                {fournisseurs.map(f => (
                  <option key={f.id} value={f.id}>{f.nom}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Produits</label>
              {newAchat.produits.map((produit, index) => (
                <div key={index} style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
                  <input
                    type="text"
                    placeholder="Nom du produit"
                    value={produit.nom}
                    onChange={(e) => handleProductChange(index, e.target.value)}
                    style={{ flex: 1 }}
                  />
                </div>
              ))}
              <button className="btn btn-secondary mt-1" onClick={handleAddProduct}>
                + Ajouter un produit
              </button>
            </div>

            <button className="btn btn-primary" onClick={handleCreateAchat} style={{ width: '100%' }}>
              Commander & Ouvrir WhatsApp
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
              <label>Fournisseur</label>
              <select
                value={newPayment.fournisseur_id}
                onChange={(e) => setNewPayment(prev => ({ ...prev, fournisseur_id: e.target.value }))}
              >
                <option value="">Sélectionner un fournisseur</option>
                {fournisseurs.map(f => (
                  <option key={f.id} value={f.id}>{f.nom}</option>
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

export default Fournisseurs;
