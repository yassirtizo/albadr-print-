# AlBadrPrint — Prompts for OpenCode / DeepSeek (Updated Master Version)

This file reflects the CURRENT, up-to-date structure of AlBadrPrint after all changes made during design iteration. Give these prompts to opencode/deepseek **in order**. Tag `@frontend-design` / `@ui-ux-pro-max` where mentioned.

FINAL PAGE LIST (6 pages, in this order):
1. **Tableau de bord**
2. **Liste des tâches** (formerly "Clients") — orders workflow (En attendant / Imprimé only)
3. **Services** (new) — standalone Devis generator + manual Ticket generator
4. **Comptabilité**
5. **Clients** (formerly "Informations clients") — client directory, payments, history
6. **Fournisseurs** (formerly "Informations fournisseurs", merged with the old standalone "Fournisseur" page which is now REMOVED) — supplier directory, purchases ("Acheter un produit"), payments, history

KEY BEHAVIOR CHANGES vs the original spec:
- The old "Fournisseur" page (Acheter un produit + purchases dashboard) is DELETED as a separate page — its functionality is merged into "Fournisseurs".
- "Facteur" (invoice) is no longer a standalone dashboard button — it is generated/downloaded from inside the order's (or purchase's) detail panel.
- "Ticket" is no longer auto-tied to switching an order's status to "Imprimé" — it becomes a fully manual, standalone generator on the "Services" page.
- "Liste des tâches" dashboard only ever shows orders with status "En attendant" or "Imprimé" (never "Livré") and is displayed as illustrated bag cards, not a table.
- Color ratio: ~50% white, ~45% gold `#E5BF16`, ~15% blue `#36469E`. Font: Montserrat everywhere.

---

## PROMPT 0 — Project Setup & Architecture

```
You are setting up a new desktop application called "AlBadrPrint" for a print shop (impression sur emballage) in Morocco. Goal: organize and improve the print shop's daily workflow — orders, suppliers/purchases, accounting, and document generation (quotes, invoices, packing tickets, balance sheets).

STACK:
- Electron (desktop shell) + React (functional components/hooks) + SQLite (better-sqlite3 or sqlite3), with a repository/DAO layer.
- Main process handles IPC, PDF generation, filesystem access; renderer is pure React. Use a preload contextBridge API for IPC.
- PDF generation: use a library capable of rendering SVG templates to PDF with precisely positioned dynamic text (e.g. svg-to-pdfkit, or puppeteer rendering SVG/HTML to PDF, or pdf-lib + custom SVG parsing). Explain your choice in a comment.
- Generated PDFs save directly to the user's Desktop.

PROJECT STRUCTURE:
- /src/main        -> Electron main process, IPC handlers, PDF generation, filesystem
- /src/renderer     -> React app (pages, components, hooks, styles)
- /src/db           -> SQLite schema, migrations, repository/query functions
- /assets/templates -> devis.svg, Facteur_info.svg, Facteur_normal.svg, bilan.svg, colis_sticker_template.svg
- /assets/fonts     -> Montserrat-Medium.ttf, Montserrat-Bold.ttf

DATABASE SCHEMA (SQLite) — design relational tables with foreign keys to support everything below (refine names/types as needed, but keep this shape):

- clients (id, nom, societe_ou_marque, telephone, ville, adresse, created_at)
- client_payments (id, client_id, montant, source "manuel"|"avance_commande", recu_path nullable, created_at)
- orders (id, client_id, date auto DD/MM/YYYY, type_sac, couleur_sac, couleur_impression, type_facture "HT"/"TTC", ice_number nullable, montant_total, avance, status "en_attendant"|"imprime"|"livre", created_at)
- order_dimensions (id, order_id, dimension_label, dimension_category "poigne"|"anses", quantite, prix_unitaire, gratuit default 0)
- order_livraison (id, order_id, montant)
- fournisseurs (id, nom, societe_ou_marque, telephone, ville, adresse, type_produit, created_at)
- fournisseur_payments (id, fournisseur_id, montant, recu_path nullable, created_at)
- achats (id, fournisseur_id, produits JSON or child table, montant_total manual, status "en_attendant"|"livre", facture_upload_path, created_at)
- Track FIFO paid/owed allocation and a `is_fully_paid` / `moved_to_comptabilite` flag on orders and achats so fully-paid records can be filtered into Comptabilité's Entrées/Sorties while remaining in full history elsewhere.
- Track a separate `status` filter concern independent from the paid flag: "Liste des tâches" only shows orders with status en_attendant/imprime — status=livre orders simply stop appearing there but stay fully intact and queryable from the "Clients" page's history.

COLOR THEME & FONT (apply globally, reused everywhere):
- ~50% white background, ~45% accent gold `#E5BF16` (dominant: primary buttons, active nav, key highlights, badges, chart primary series), ~15% accent blue `#36469E` (secondary: secondary buttons/links, secondary chart series, focus states). Keep functional green/red only for payment progress bars.
- Font: Montserrat everywhere (@fontsource/montserrat or self-hosted), weights 500/600/700/800 as needed.
- Use the @ui-ux-pro-max skill for all layout/spacing/typography/component decisions — bold, polished, modern SaaS desktop look, not generic templated UI.

NAVIGATION — left sidebar, exactly these 6 items in this order:
1. Tableau de bord
2. Liste des tâches
3. Services
4. Comptabilité
5. Clients
6. Fournisseurs

Scaffold the app shell (Electron main window, routing, sidebar, empty page components, SQLite connection + migrations) now. Confirm the schema before moving on.
```

---

## PROMPT 1 — Page: Tableau de bord

```
Build the "Tableau de bord" page. Exactly 2 sections:

1) LINE CHART: 12 monthly points (Jan-Déc, current year) using recharts or Chart.js, gold `#E5BF16` as the primary line (Revenu net), blue `#36469E` as a secondary reference series if shown. Data per month: Entrées = sum of montant from fully-paid orders that month; Sorties = sum of montant from fully-paid achats that month; Revenu net = Entrées − Sorties. On hover/click of a monthly point, show a clean tooltip (no stray characters/hashtags) with all 3 values, each with a small colored square to the LEFT of its label (not overlapping text), formatted as MAD currency.

2) SHORTCUTS SECTION below the chart: quick-action cards using gold/blue accents:
   - "Nouvelle Commande" → Liste des tâches, opens Nouvelle commande modal directly.
   - "Devis" → Services page, opens Devis generator directly.
   - "Ticket" → Services page, opens manual Ticket generator directly.
   - "Acheter un produit" → Fournisseurs page, opens Acheter un produit modal directly.
   - "Nouveau client" → Clients page, opens Nouveau client modal directly.
   - "Nouveau fournisseur" → Fournisseurs page, opens Nouveau fournisseur modal directly.
   - "Export Bilan" → Comptabilité page, triggers Export Bilan.

Implement a deep-link/intent mechanism (e.g. `?openModal=...`) so these shortcuts can open modals on the target page even though those pages are built in later prompts.
```

---

## PROMPT 2 — Page: Liste des tâches (orders workflow)

```
Build the "Liste des tâches" page. Header: title + subtitle, a gold "Nouvelle Commande" button top-right (Devis is NOT on this page anymore — it lives on "Services").

=== "Nouvelle commande" modal ===
Fields, in order:
1. Client name — autocomplete against `clients` (A–Z incremental filter, case-insensitive). No "add client" button here — adding clients only happens on the "Clients" page.
2. Type de sac — exactly 3 options: "Sac nontissé", "Sac luxe", "Sac kraft".
3. Couleur du sac — exactly "Blanc" and "Noir", plus a manual free-text option for any other color.
4. Couleur d'impression — manual free-text color input.
5. Dimension — multi-select, grouped:
   - "Poigné": 20*20, 25*20, 29*22, 35*25, 37*30, 50*40, 50*50
   - "Anses": 30*30, 39*30, 40*39, 35*40, 10*50*40, 10*40*50, 10*50*50, 10*60*50
6. Quantité — one numeric input per selected dimension, in selection order.
7. P.U — one numeric input per selected dimension, in selection order.
8. Avance — optional numeric input. If > 0, immediately create a `client_payments` row for this client (montant = Avance, source = "avance_commande") and run the existing FIFO payment-allocation logic (applies to that client's oldest unpaid order per the existing rule). This must be reflected instantly in: the client's payment history and Reste bar/breakdown on the "Clients" page, and this new order's own paid/owed state.
9. Type de facture — "H.T" / "T.T.C"; if the option requiring it is chosen, reveal an ICE number field.
10. Montant (read-only, computed) = Σ (Quantité_i × P.U_i) across dimensions.
Status always starts as "En attendant" on creation (not user-selectable here).
On submit, the new order must appear in the dashboard immediately (no navigation required to refresh).

=== Dashboard — illustrated bag-card grid (NOT a table) ===
- Search bar above the grid, filtering by client name (A–Z incremental).
- Only orders with status "En attendant" or "Imprimé" ever appear here. The instant an order's status is switched to "Livré" (via the status control described below), it disappears from this grid immediately — but its data is NOT deleted; it remains fully intact and visible in that client's history on the "Clients" page (including its payment/Reste calculations and its eventual appearance in Comptabilité once fully paid — these two things are independent, don't merge them).
- Grid: 2 bag cards per row, each an inline SVG (dynamic, not a static image):
  - If an order has multiple selected dimensions, render one bag card per dimension.
  - Bag body: clean RECTANGLE silhouette (sharp/near-sharp corners, real bag look — not a soft rounded UI card), background color = that dimension's order's "Couleur du sac".
  - Handle: rounded rectangular cutout at the top for "Poigné" dimensions; curved loop/rope-style arching handle above the bag for "Anses" dimensions.
  - Center text = client's société/marque (fallback to client name), colored per "Couleur d'impression".
  - Horizontal divider line below the center text, then: "Avance : {value or 'Aucune'}", "Quantité : {value}", "Montant : {value} DH" — with comfortable bottom padding inside the card below these lines (don't let text sit flush against the bottom edge).
  - "N°" arrow labels: vertical arrow + number on the left = the dimension's first measurement, horizontal arrow + number at bottom = the dimension's second measurement (real numbers, not literal "N°").
  - A small status badge pill ("En attendant" / "Imprimé") in a corner.
  - A footer strip below/on the card with client name + order date, and action controls: a Status control allowing switching between "En attendant" / "Imprimé" / "Livré" (switching to "Livré" removes it from this grid per above), and a "Supp" button (confirm before delete). No "Ticket" or "Facteur" button anywhere on this page — those live elsewhere now (see Services page and the order detail panel below).
- Clicking a card (except on interactive controls) opens "Détail de la commande": all order info cleanly laid out, correctly pulling linked client data (téléphone, adresse, société, ville — verify the client_id foreign key join is correct, never silently blank), including a "Télécharger la facture" action (see next bullet).

=== Facture generation now lives in the order detail panel ===
Inside "Détail de la commande", once relevant (e.g. once the order is delivered/livré or on demand), include a "Télécharger la facture" button. On click, pick /assets/templates/Facteur_info.svg (if the order needs an ICE/TTC) or /assets/templates/Facteur_normal.svg otherwise, and generate the invoice PDF:
- Date auto (moment of generation), Client, Désignation/Quantité/P.U from dimensions, ICE if applicable.
- If Livraison amount > 0: append a "Livraison" row to the Désignation table with its amount in Montant (included in Total/TVA/MONTANT calculations).
- For each dimension with Gratuit > 0: add a small secondary line "Gratuit (N)" directly under that dimension's row — informational only, NOT included in Quantité/P.U/Montant/Total calculations.
- Total = sum of dimension row montants + Livraison. TVA 20% = Total × 0.20. MONTANT = Total + TVA 20%.
- Use Montserrat-Medium for regular values, Montserrat-Bold for Montant/Total, with a base font size small enough to never overflow their template boxes even for large numbers (e.g. "12 500,00 DH"), plus an auto-shrink safety net, and comfortable padding so text never touches the box border.
- Save to Desktop, and keep the file path stored so it can be re-downloaded from this same detail panel later.

Wire everything to SQLite via IPC, following/extending the Prompt 0 schema.
```

---

## PROMPT 3 — Page: Services (Devis + manual Ticket)

```
Build the new "Services" page. It has 2 independent tools, each standalone (not tied to any order/database record):

=== TOOL A: "Devis" ===
Assets: /assets/templates/devis.svg, /assets/fonts/Montserrat-Medium.ttf, /assets/fonts/Montserrat-Bold.ttf.
This tool is fully independent from stored client/order data.
Form:
- Client — free text input.
- Date — auto-filled today, DD/MM/YYYY, read-only.
- Nombre de produits — number input; dynamically renders that many repeated rows of Désignation / Quantité / Grammage / P.U (HT), each with a computed row Total (Quantité × P.U). Lay these rows out with generous spacing (grid/flex with consistent gaps, Désignation wider than the others) — never cramped, and the Total badge must have clear margin from P.U (HT) and align vertically with the other fields.
- Grand Total = sum of all row totals.
Button "Générer PDF Devis & Enregistrer": parses devis.svg to find each label's exact position (the template uses small placeholder "." dots next to labels marking where values go), injects Date/Client/each product row/Total using Montserrat-Medium (values) and Montserrat-Bold (Total), with font size and auto-shrink logic ensuring nothing overflows its box even for large numbers, and saves the PDF to the Desktop ("Devis_<Client>_<date>.pdf"). Nothing is written to the database.

=== TOOL B: "Ticket" (now fully manual, standalone) ===
Assets: /assets/templates/colis_sticker_template.svg (4 sticker slots per page).
Form (all manual entry now — this is no longer auto-linked to any order or status change):
- Client — free text (optionally offer autocomplete against existing clients as a convenience, but allow fully custom text too).
- Téléphone, Adresse, Dimension — free text inputs (optionally auto-filled if the user picks an existing client from autocomplete, but editable).
- Nombre de tickets — number input.
- Quantité 1ère étiquette — number input.
- Quantité dernières étiquettes — number input, HIDDEN if Nombre de tickets = 1.
Generation rule (implement exactly): given Nombre de tickets = N, Quantité 1ère étiquette = Q1, Quantité dernières étiquettes = Q2 — tickets #1 through #(N−1) show Q1, and ONLY the last ticket (#N) shows Q2. If N=1, the single ticket shows Q1 only. Example to verify: N=5, Q1=500, Q2=1000 → tickets 1-4 show 500, ticket 5 shows 1000.
Button "Générer PDF Tickets": fills Client/Téléphone/Adresse/Dimension identically into every ticket slot, varies Quantité per the rule above, generates as many 4-slot pages as needed (leaving unused slots blank on the last page), and saves to Desktop ("Tickets_<Client>_<date>.pdf").

Layout: present these 2 tools as clearly separated sections or tabs on the same "Services" page, styled consistently with the rest of the app (gold primary buttons, Montserrat, generous spacing) using the @ui-ux-pro-max skill.
```

---

## PROMPT 4 — Page: Comptabilité

```
Build "Comptabilité". 4 parts:

A) Period selector top bar: "Ce mois" / "Cette année" / a specific "Année précise" / a specific "Mois précis" — filters everything below.

B) 3 KPI cards: Total Entrées (sum of montant from fully-paid orders in the period), Total Sorties (sum of montant from fully-paid achats in the period), Bénéfice Net = Total Entrées − Total Sorties.

C) Two dashboards:
- "Entrées": sourced from orders once 100% paid (regardless of their "Liste des tâches" status/visibility — being fully paid is a separate condition). Columns: Client, Montant (plain neutral text, not the progress bar), Facteur (preview/download the invoice generated from that order's detail panel).
- "Sorties": sourced from achats once 100% paid. Columns: Client (fournisseur name), Montant (plain neutral text), Facteur (preview/download the uploaded supplier invoice).
Both filtered by the period selector. Row click (except the Facteur link) opens a full detail view.

D) "Export Bilan" button (top): generates a PDF from /assets/templates/bilan.svg, saved to Desktop:
- Date: MM/YYYY for "Ce mois"/"Mois précis", or YYYY only for "Cette année"/"Année précise".
- Sorties/Entrées table regions: one row per record "{client_name} - {montant}" for the selected period.
- Totals at the bottom of each column matching the KPI cards; Balance = Total Entrées − Total Sorties.
- Parse bilan.svg for exact label positions; Montserrat-Medium for values, Montserrat-Bold for totals/balance.
```

---

## PROMPT 5 — Page: Clients (client directory)

```
Build the "Clients" page (formerly "Informations clients"). 3 parts:

A) "Nouveau client" modal: Nom, Société ou marque, Téléphone, Ville, Adresse. Insert into `clients`.

B) "Ajouter un paiement" modal: Client select/autocomplete, Montant, Reçu upload (image or PDF). On submit, insert into `client_payments` and immediately run FIFO allocation across that client's unpaid orders oldest-first (same shared logic used for the Avance field on "Liste des tâches"), updating every affected order's paid/owed state and triggering the Comptabilité "move" for any order that becomes 100% paid.

C) Dashboard: search bar (A–Z incremental by client name). Each row/card:
   1. Client name.
   2. Reste — shared progress-bar component (identical styling/behavior to the one used elsewhere in the app) showing "{total_paid} / {total_owed} (X%)" with proportional green (paid) / red (unpaid) fill — must actually render the green portion correctly. Clicking it expands to show one mini progress bar per individual order this client has ever had (all orders, regardless of "Liste des tâches" visibility/status).
   3. Number of commandes (all-time count).
   4. "Ouvrir dans WhatsApp" button (wa.me link from the client's phone).
   5. "Supp" button with confirmation.
   Clicking the row (except the controls above) opens a full detail view: profile, complete order history (including orders no longer visible on "Liste des tâches" because they're delivered), complete payment history, and the Reste breakdown.

Use the @ui-ux-pro-max skill for card/list styling, matching the polished look established across the app (rounded-end progress bars, clear status pills, grouped action controls, hover affordance on clickable rows without blocking inner controls).
```

---

## PROMPT 6 — Page: Fournisseurs (merged supplier directory + purchases)

```
Build the "Fournisseurs" page (formerly "Informations fournisseurs"; the old standalone "Fournisseur"/purchases page is REMOVED and merged in here). 4 parts:

A) "Nouveau fournisseur" modal: Nom, Société ou marque, Téléphone, Ville, Adresse, Type de produit (select: "Marchandises", "En cre", "Chiché", "Consommable", "Serigraphie", "Autre"). Insert into `fournisseurs`.

B) "Acheter un produit" modal (moved here from the deleted page): Nom du fournisseur (autocomplete, no inline "add" button — use the modal above for that), repeatable "Produit" text rows via "+Ajouter", a facture upload (image or PDF), and on submit auto-opens a WhatsApp chat (wa.me link from the fournisseur's phone) pre-filled with the listed products. Insert into `achats` (status defaults "En attendant").

C) "Ajouter un paiement" modal: Fournisseur select, Montant, Reçu upload. On submit, insert into `fournisseur_payments` and run the same FIFO allocation logic (mirrored from Prompt 5) against that supplier's `achats`, oldest-unpaid first, triggering the Comptabilité "Sorties" move once fully paid.

D) Dashboard: search bar (A–Z incremental by fournisseur name). Each row/card:
   1. Fournisseur name.
   2. Reste — the SAME shared progress-bar component (with correctly rendering green portion), "{total_paid_by_us} / {total_owed}". Clicking expands to per-purchase mini bars.
   3. Number of achats (all-time count).
   4. Status control ("En attendant" / "Livré") for the underlying achat(s) shown when expanded, or per purchase in the detail view.
   5. "Ouvrir dans WhatsApp" and "Supp" buttons.
   Clicking anywhere on the row/card (except interactive controls, including the Montant/progress area) opens the full detail view — this must work from every part of the card, not just the progress bar area. Detail view includes the uploaded facture (preview/download) for each purchase.

New purchases and payments must appear in this dashboard immediately without needing to navigate away and back.
```

---

## PROMPT 7 — Global UI/UX Pass (run after all pages exist)

```
Do a bold, decisive full UI/UX pass across all 6 pages and every modal in AlBadrPrint (Tableau de bord, Liste des tâches, Services, Comptabilité, Clients, Fournisseurs). Tag and use @ui-ux-pro-max.

- Color ratio: ~50% white, ~45% gold `#E5BF16` (dominant), ~15% blue `#36469E` (secondary accent) — keep green/red only for payment progress bars.
- Font: Montserrat everywhere, consistent type scale (titles/section titles/card titles/body/meta) across all pages.
- Commit to one clear, premium, modern-SaaS style direction; rebuild components (buttons, inputs, modals, badges, progress bars, cards, sidebar, the illustrated bag cards) rather than lightly restyling; add tasteful hover/transition micro-interactions.
- Ensure the shared progress-bar component (Reste / Montant) is visually identical and correctly renders its green portion everywhere it's used: Liste des tâches (inside order detail), Clients, Fournisseurs.
- Ensure page header pattern (title + subtitle + primary action button top-right) is consistent across all 6 pages.
- Ensure every modal follows the same header style, field spacing/grouping, and primary(gold)/secondary button placement.
- Recheck empty states (e.g. "Aucune commande") for consistency everywhere a list can be empty.

Do NOT change data logic, calculations, FIFO allocation, or PDF generation in this pass. Summarize key visual changes at the end.
```

---

## PROMPT 8 — Final consistency & QA pass (run last)

```
Final pass across AlBadrPrint:
1. Confirm the 6-page structure and names exactly: Tableau de bord, Liste des tâches, Services, Comptabilité, Clients, Fournisseurs — no leftover old names ("Clients" meaning the old orders page, "Informations clients", "Informations fournisseurs", or a standalone "Fournisseur" purchases page) anywhere in UI text, tooltips, empty states, or modal titles.
2. Confirm "Liste des tâches" never shows status="livré" orders, and that such orders remain fully intact/visible on the "Clients" page history and correctly flow into Comptabilité once fully paid, independent of that status filter.
3. Confirm Facture generation lives only inside order/purchase detail panels (not as a separate dashboard button), and Ticket generation lives only on the "Services" page as a manual tool.
4. Confirm the Avance field on "Nouvelle commande" correctly creates a payment and runs FIFO allocation, reflected instantly everywhere (Clients page Reste, order card, no page revisit needed).
5. Confirm the shared progress-bar component renders correctly (visible green portion) on every dashboard that uses it, and that clicking anywhere on a row/card (except real interactive controls) opens its detail view, consistently on every page.
6. Confirm new orders/achats/payments appear immediately in their dashboards without requiring navigation away and back.
7. Confirm all 4 PDF generators (Devis, Ticket, Facture, Bilan) correctly parse their SVG templates for label positions, use Montserrat-Medium/Bold appropriately, never overflow their boxes (test with large numbers), and save to Desktop.
8. List any assumptions made or open questions for me at the end.
```
