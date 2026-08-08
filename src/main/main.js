const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');

let mainWindow;
let db;

// Initialize database
function initDB() {
  const dbPath = path.join(app.getPath('userData'), 'albadrprint.db');
  db = new Database(dbPath);
  
  // Enable foreign keys
  db.pragma('foreign_keys = ON');
  
  // Create tables
  db.exec(`
    CREATE TABLE IF NOT EXISTS clients (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nom TEXT NOT NULL,
      societe_ou_marque TEXT,
      telephone TEXT,
      ville TEXT,
      adresse TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    
    CREATE TABLE IF NOT EXISTS client_payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      client_id INTEGER NOT NULL,
      montant REAL NOT NULL,
      source TEXT CHECK(source IN ('manuel', 'avance_commande')) NOT NULL,
      recu_path TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE
    );
    
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      client_id INTEGER NOT NULL,
      date TEXT NOT NULL,
      type_sac TEXT CHECK(type_sac IN ('Sac nontissé', 'Sac luxe', 'Sac kraft')) NOT NULL,
      couleur_sac TEXT NOT NULL,
      couleur_impression TEXT,
      type_facture TEXT CHECK(type_facture IN ('HT', 'TTC')) NOT NULL,
      ice_number TEXT,
      montant_total REAL NOT NULL,
      avance REAL DEFAULT 0,
      status TEXT CHECK(status IN ('en_attendant', 'imprime', 'livre')) DEFAULT 'en_attendant',
      is_fully_paid INTEGER DEFAULT 0,
      moved_to_comptabilite INTEGER DEFAULT 0,
      facture_path TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE
    );
    
    CREATE TABLE IF NOT EXISTS order_dimensions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      dimension_label TEXT NOT NULL,
      dimension_category TEXT CHECK(dimension_category IN ('poigne', 'anses')) NOT NULL,
      quantite INTEGER NOT NULL,
      prix_unitaire REAL NOT NULL,
      gratuit INTEGER DEFAULT 0,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
    );
    
    CREATE TABLE IF NOT EXISTS order_livraison (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL UNIQUE,
      montant REAL NOT NULL,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
    );
    
    CREATE TABLE IF NOT EXISTS fournisseurs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nom TEXT NOT NULL,
      societe_ou_marque TEXT,
      telephone TEXT,
      ville TEXT,
      adresse TEXT,
      type_produit TEXT CHECK(type_produit IN ('Marchandises', 'En cre', 'Chiché', 'Consommable', 'Serigraphie', 'Autre')),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    
    CREATE TABLE IF NOT EXISTS fournisseur_payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      fournisseur_id INTEGER NOT NULL,
      montant REAL NOT NULL,
      recu_path TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (fournisseur_id) REFERENCES fournisseurs(id) ON DELETE CASCADE
    );
    
    CREATE TABLE IF NOT EXISTS achats (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      fournisseur_id INTEGER NOT NULL,
      produits TEXT NOT NULL,
      montant_total REAL NOT NULL,
      status TEXT CHECK(status IN ('en_attendant', 'livre')) DEFAULT 'en_attendant',
      facture_upload_path TEXT,
      is_fully_paid INTEGER DEFAULT 0,
      moved_to_comptabilite INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (fournisseur_id) REFERENCES fournisseurs(id) ON DELETE CASCADE
    );
  `);
  
  console.log('Database initialized at:', dbPath);
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });
  
  // Load React app in development or production
  const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;
  if (isDev) {
    mainWindow.loadURL('http://localhost:3000');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../../renderer/build/index.html'));
  }
  
  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  initDB();
  createWindow();
  
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// IPC Handlers for Clients
ipcMain.handle('get-all-clients', () => {
  return db.prepare('SELECT * FROM clients ORDER BY nom ASC').all();
});

ipcMain.handle('create-client', (event, client) => {
  const stmt = db.prepare(`
    INSERT INTO clients (nom, societe_ou_marque, telephone, ville, adresse)
    VALUES (?, ?, ?, ?, ?)
  `);
  const result = stmt.run(client.nom, client.societe_ou_marque, client.telephone, client.ville, client.adresse);
  return { id: result.lastInsertRowid, ...client };
});

ipcMain.handle('delete-client', (event, id) => {
  db.prepare('DELETE FROM clients WHERE id = ?').run(id);
  return true;
});

ipcMain.handle('update-client', (event, id, client) => {
  db.prepare(`
    UPDATE clients SET nom = ?, societe_ou_marque = ?, telephone = ?, ville = ?, adresse = ?
    WHERE id = ?
  `).run(client.nom, client.societe_ou_marque, client.telephone, client.ville, client.adresse, id);
  return { id, ...client };
});

// IPC Handlers for Orders
ipcMain.handle('get-all-orders', () => {
  return db.prepare(`
    SELECT o.*, c.nom as client_nom, c.societe_ou_marque, c.telephone, c.ville, c.adresse
    FROM orders o
    LEFT JOIN clients c ON o.client_id = c.id
    ORDER BY o.created_at DESC
  `).all();
});

ipcMain.handle('get-orders-by-status', (event, statuses) => {
  const placeholders = statuses.map(() => '?').join(',');
  return db.prepare(`
    SELECT o.*, c.nom as client_nom, c.societe_ou_marque, c.telephone, c.ville, c.adresse
    FROM orders o
    LEFT JOIN clients c ON o.client_id = c.id
    WHERE o.status IN (${placeholders})
    ORDER BY o.created_at DESC
  `).all(...statuses);
});

ipcMain.handle('create-order', (event, order) => {
  const transaction = db.transaction(() => {
    // Insert order
    const orderStmt = db.prepare(`
      INSERT INTO orders (client_id, date, type_sac, couleur_sac, couleur_impression, type_facture, ice_number, montant_total, avance, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'en_attendant')
    `);
    const orderId = orderStmt.run(
      order.client_id,
      order.date,
      order.type_sac,
      order.couleur_sac,
      order.couleur_impression,
      order.type_facture,
      order.ice_number,
      order.montant_total,
      order.avance || 0
    ).lastInsertRowid;
    
    // Insert dimensions
    const dimStmt = db.prepare(`
      INSERT INTO order_dimensions (order_id, dimension_label, dimension_category, quantite, prix_unitaire, gratuit)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    order.dimensions.forEach(dim => {
      dimStmt.run(orderId, dim.dimension_label, dim.dimension_category, dim.quantite, dim.prix_unitaire, dim.gratuit || 0);
    });
    
    // Handle advance payment
    if (order.avance && order.avance > 0) {
      const paymentStmt = db.prepare(`
        INSERT INTO client_payments (client_id, montant, source)
        VALUES (?, ?, 'avance_commande')
      `);
      paymentStmt.run(order.client_id, order.avance);
      
      // Run FIFO allocation
      allocateClientPayments(order.client_id);
    }
    
    return { id: orderId, ...order };
  });
  
  return transaction();
});

ipcMain.handle('update-order-status', (event, id, status) => {
  db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, id);
  return true;
});

ipcMain.handle('delete-order', (event, id) => {
  db.prepare('DELETE FROM orders WHERE id = ?').run(id);
  return true;
});

// Helper: FIFO payment allocation for clients
function allocateClientPayments(clientId) {
  const payments = db.prepare(`
    SELECT * FROM client_payments 
    WHERE client_id = ? 
    ORDER BY created_at ASC
  `).all(clientId);
  
  const orders = db.prepare(`
    SELECT * FROM orders 
    WHERE client_id = ? AND is_fully_paid = 0 
    ORDER BY created_at ASC
  `).all(clientId);
  
  let remainingBalance = payments.reduce((sum, p) => sum + p.montant, 0);
  
  for (const order of orders) {
    if (remainingBalance <= 0) break;
    
    const owed = order.montant_total - (order.avance || 0);
    const toApply = Math.min(remainingBalance, owed);
    
    if (toApply > 0) {
      const newAvance = (order.avance || 0) + toApply;
      const isFullyPaid = newAvance >= order.montant_total ? 1 : 0;
      
      db.prepare(`
        UPDATE orders SET avance = ?, is_fully_paid = ?
        WHERE id = ?
      `).run(newAvance, isFullyPaid, order.id);
      
      remainingBalance -= toApply;
    }
  }
}

// Export for use in other modules
module.exports = { allocateClientPayments };
