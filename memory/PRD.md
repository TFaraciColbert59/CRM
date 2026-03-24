# CRM Immobilier - Invisible Intelligence
## Product Requirements Document

### Mise à jour: 2026-03-24

---

## Problème Original

CRM immobilier moderne avec philosophie "Invisible Intelligence" où l'IA automatise tout, l'utilisateur valide. Focus sur la génération de revenus, des actions en moins de 5 secondes, et une scalabilité de 1 à 100 agents.

---

## User Personas

1. **Agent Immobilier Indépendant** - Gère ses propres leads et biens
2. **Manager d'Agence** - Supervise une équipe d'agents
3. **Directeur Commercial** - Analyse les performances et revenus

---

## Architecture Technique

### Backend (FastAPI + MongoDB)
- **server.py** - API REST complète avec:
  - Authentification JWT
  - CRUD Leads, Properties, Transactions, Communications
  - Inbox intelligent avec extraction IA
  - Scoring ML des leads (A/B/C/D)
  - Matching client-bien automatique
  - Génération de messages IA
  - WebSocket pour notifications temps réel

### Frontend (React + TailwindCSS)
- **Pages**: Login, Register, Dashboard, Inbox, Leads, Properties, Transactions, Communications, Settings
- **Composants Shadcn/UI**: Buttons, Cards, Dialogs, Selects, Badges, etc.
- **Design**: Swiss Functionalism avec palette neutre

### Intégrations
- **Claude Sonnet 4.5** via Emergent LLM Key pour:
  - Extraction de données depuis messages clients
  - Scoring intelligent des leads
  - Génération de messages de relance personnalisés

---

## Fonctionnalités Implémentées

### MVP (Phase 1) ✅
- [x] Authentification (Register/Login/JWT)
- [x] Gestion des leads (CRUD)
- [x] Gestion des biens immobiliers (CRUD)
- [x] Pipeline de transactions (Kanban)
- [x] Historique des communications
- [x] Dashboard avec KPIs

### Module Avancé Leads (Phase 2) ✅
- [x] **Inbox Universel Intelligent**
  - Agrégation leads multi-sources (email, web, téléphone)
  - Extraction IA automatique (nom, budget, zone, type bien, urgence)
  - Détection de doublons
- [x] **Scoring & Priorisation**
  - Score IA de 0 à 100
  - Grade automatique (A/B/C/D)
  - Action suggérée (appel, email, SMS, visite)
  - Probabilité de conversion
- [x] **Matching Client-Bien**
  - Matching temps réel avec scores
  - Critères flous (budget ±10-20%, surface)
  - Notifications de nouveaux biens correspondants
- [x] **Alertes Leads Chauds**
  - Détection leads non contactés >2h
  - Priorisation par urgence et score
- [x] **Génération de Messages IA**
  - Messages de relance personnalisés
  - Adaptation au canal (email, SMS, WhatsApp)

---

## Backlog Prioritaire

### P0 (Critique)
- [ ] Tests E2E complets avec Playwright
- [ ] Gestion des erreurs réseau améliorée

### P1 (Important)
- [ ] Workflows de relance automatiques (exécution planifiée)
- [ ] Upload de documents (contrats, photos)
- [ ] Notifications push

### P2 (Nice to have)
- [ ] Export données (RGPD)
- [ ] Intégration calendrier
- [ ] Mode offline-first
- [ ] Dashboard analytics avancé

---

## Endpoints API

### Auth
- `POST /api/auth/register` - Inscription
- `POST /api/auth/login` - Connexion
- `GET /api/auth/me` - Profil utilisateur

### Inbox
- `POST /api/inbox/process` - Traiter une demande avec IA
- `GET /api/inbox/items` - Liste des éléments inbox

### Leads
- `GET /api/leads` - Liste (filtres: status, grade, search, sort)
- `POST /api/leads` - Créer (avec scoring IA automatique)
- `GET/PUT/DELETE /api/leads/{id}` - CRUD
- `POST /api/leads/{id}/score` - Scorer avec IA
- `POST /api/leads/{id}/match-properties` - Trouver biens correspondants
- `POST /api/leads/{id}/contact` - Logger un contact
- `POST /api/leads/{id}/generate-followup` - Générer message IA
- `GET /api/leads/alerts/hot` - Alertes leads chauds

### Properties
- `GET/POST /api/properties` - Liste/Créer
- `GET/PUT/DELETE /api/properties/{id}` - CRUD

### Transactions
- `GET/POST /api/transactions` - Liste/Créer
- `GET/PUT /api/transactions/{id}` - Détail/Modifier

### Communications
- `GET/POST /api/communications` - Liste/Créer

### Dashboard
- `GET /api/dashboard/stats` - KPIs
- `GET /api/dashboard/recent-activity` - Activité récente
- `GET /api/dashboard/lead-distribution` - Distribution par grade

### WebSocket
- `WS /ws/{user_id}` - Notifications temps réel

---

## Prochaines Étapes

1. Exécution des workflows automatiques (cron jobs)
2. Upload d'images pour les biens
3. Enrichissement progressif des fiches clients
4. Intégration emails/SMS réels
