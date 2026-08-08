const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  // Clients
  getAllClients: () => ipcRenderer.invoke('get-all-clients'),
  createClient: (client) => ipcRenderer.invoke('create-client', client),
  deleteClient: (id) => ipcRenderer.invoke('delete-client', id),
  updateClient: (id, client) => ipcRenderer.invoke('update-client', id, client),
  
  // Orders
  getAllOrders: () => ipcRenderer.invoke('get-all-orders'),
  getOrdersByStatus: (statuses) => ipcRenderer.invoke('get-orders-by-status', statuses),
  createOrder: (order) => ipcRenderer.invoke('create-order', order),
  updateOrderStatus: (id, status) => ipcRenderer.invoke('update-order-status', id, status),
  deleteOrder: (id) => ipcRenderer.invoke('delete-order', id),
  
  // Fournisseurs
  getAllFournisseurs: () => ipcRenderer.invoke('get-all-fournisseurs'),
  createFournisseur: (fournisseur) => ipcRenderer.invoke('create-fournisseur', fournisseur),
  deleteFournisseur: (id) => ipcRenderer.invoke('delete-fournisseur', id),
  
  // Achats
  createAchat: (achat) => ipcRenderer.invoke('create-achat', achat),
  getAllAchats: () => ipcRenderer.invoke('get-all-achats'),
  
  // Payments
  createClientPayment: (payment) => ipcRenderer.invoke('create-client-payment', payment),
  createFournisseurPayment: (payment) => ipcRenderer.invoke('create-fournisseur-payment', payment),
  
  // PDF Generation
  generateDevisPDF: (data) => ipcRenderer.invoke('generate-devis-pdf', data),
  generateTicketPDF: (data) => ipcRenderer.invoke('generate-ticket-pdf', data),
  generateFacturePDF: (orderId) => ipcRenderer.invoke('generate-facture-pdf', orderId),
  generateBilanPDF: (periodData) => ipcRenderer.invoke('generate-bilan-pdf', periodData),
});
