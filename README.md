# AlBadrPrint - Application de Gestion d'Imprimerie

Application desktop complète pour la gestion d'une imprimerie (impression sur emballage) au Maroc.

## Structure du Projet

```
/workspace
├── src/
│   ├── main/           # Processus principal Electron
│   │   ├── main.js     # Point d'entrée Electron
│   │   └── preload.js  # API IPC sécurisée
│   └── renderer/       # Application React
│       ├── public/
│       │   └── index.html
│       ├── src/
│       │   ├── components/   # Composants réutilisables
│       │   ├── pages/        # Pages de l'application
│       │   ├── styles/       # Styles CSS globaux
│       │   ├── hooks/        # Hooks React personnalisés
│       │   ├── db/           # Couche d'accès aux données
│       │   ├── App.js        # Composant racine
│       │   └── index.js      # Point d'entrée React
│       └── package.json
├── assets/
│   ├── templates/    # Templates SVG pour PDF
│   └── fonts/        # Polices Montserrat
├── package.json
└── README.md
```

## Fonctionnalités

### 6 Pages Principales

1. **Tableau de bord** - Vue d'ensemble avec graphique mensuel et raccourcis
2. **Liste des tâches** - Gestion des commandes (En attendant / Imprimé)
3. **Services** - Générateur de Devis et Tickets (standalone)
4. **Comptabilité** - Suivi financier, Entrées/Sorties, Export Bilan
5. **Clients** - Annuaire clients, paiements, historique
6. **Fournisseurs** - Annuaire fournisseurs, achats, paiements

## Thème & Design

- **Couleurs**: 
  - Or `#E5BF16` (45% - dominant)
  - Bleu `#36469E` (15% - accent)
  - Blanc `#FFFFFF` (50% - fond)
- **Police**: Montserrat (tous weights)
- **Style**: Moderne, SaaS premium

## Installation

### Prérequis
- Node.js >= 18.x
- npm >= 9.x

### Étapes

```bash
# Installer les dépendances du renderer
cd src/renderer
npm install

# Revenir à la racine et installer les dépendances principales
cd ../..
npm install

# Lancer en mode développement
npm run dev
```

## Base de Données SQLite

Tables principales:
- `clients` - Informations clients
- `client_payments` - Paiements clients
- `orders` - Commandes
- `order_dimensions` - Dimensions par commande
- `fournisseurs` - Informations fournisseurs
- `fournisseur_payments` - Paiements fournisseurs
- `achats` - Achats produits

## Génération PDF

4 types de documents:
1. **Devis** - À partir du template `devis.svg`
2. **Tickets** - Étiquettes colis (`colis_sticker_template.svg`)
3. **Facture** - `Facteur_info.svg` ou `Facteur_normal.svg`
4. **Bilan** - `bilan.svg`

Tous les PDF sont enregistrés sur le Bureau de l'utilisateur.

## Allocation FIFO des Paiements

Le système utilise une allocation FIFO (First In, First Out) pour les paiements:
- Les paiements sont appliqués aux commandes/achats les plus anciens d'abord
- Le champ `Avance` sur une nouvelle commande crée automatiquement un paiement
- Les commandes/achats 100% payés sont marqués et apparaissent en Comptabilité

## Statuts des Commandes

- `en_attendant` - Affiché dans "Liste des tâches"
- `imprime` - Affiché dans "Liste des tâches"
- `livre` - Masqué de "Liste des tâches", visible dans l'historique client

## Notes Importantes

- La page "Fournisseur" standalone a été fusionnée dans "Fournisseurs"
- La facture se génère depuis le détail de la commande, pas depuis le dashboard
- Le ticket est un outil manuel standalone sur la page "Services"
- Les commandes livrées disparaissent de "Liste des tâches" mais restent dans l'historique

## Architecture Technique

- **Electron** - Shell desktop
- **React 18** - Interface utilisateur
- **SQLite (better-sqlite3)** - Base de données locale
- **IPC** - Communication secure entre main et renderer
- **SVG-to-PDF** - Génération PDF précise

## Scripts npm

```bash
npm start          # Lance Electron (production)
npm run dev        # Mode développement (React + Electron)
npm run dev:react  # React seul (port 3000)
npm run build      # Build React pour production
```
