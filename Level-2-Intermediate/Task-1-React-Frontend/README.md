# Task 1: Frontend with a JavaScript Framework (React)
## Level 2 Intermediate — Menged (መንገድ)

**Task Status:** Implemented (`Menged/frontend/`)  
**Framework:** React 18 + Vite + React Router v6 + Framer Motion + Recharts + Lucide Icons  

---

## Implemented Architecture (`../Menged/frontend/src/`)

```
src/
├── components/
│   ├── common/
│   │   ├── EmptyState.jsx
│   │   ├── ErrorMessage.jsx
│   │   ├── Footer.jsx
│   │   ├── JourneyTracker.jsx        # 6-stage interactive career path tracker
│   │   ├── LoadingSpinner.jsx
│   │   ├── MengedAvatar.jsx          # 2D illustrated student guide with 6 stage poses
│   │   ├── Modal.jsx
│   │   ├── Navbar.jsx                # Auth-aware nav + Light/Dark mode toggle
│   │   ├── ProtectedRoute.jsx        # Auth & role-based route guard
│   │   └── StatusBadge.jsx
│   ├── dashboard/
│   │   ├── ApplicationAnalyticsPanel.jsx  # Recharts time-perspective & status charts
│   │   └── DocumentVaultPlaceholder.jsx   # Level 3 upcoming feature container
│   └── opportunities/
│       ├── FilterPanel.jsx
│       ├── OpportunityCard.jsx
│       ├── OpportunityGrid.jsx
│       ├── Pagination.jsx
│       ├── SearchBar.jsx
│       └── SuggestOpportunityForm.jsx
├── context/
│   ├── AuthContext.jsx
│   ├── ThemeContext.jsx
│   └── ToastContext.jsx
├── hooks/
│   └── useDebounce.js
├── pages/
│   ├── HomePage.jsx
│   ├── OpportunitiesPage.jsx
│   ├── OpportunityDetailsPage.jsx
│   ├── LoginPage.jsx
│   ├── RegisterPage.jsx
│   ├── DashboardPage.jsx
│   ├── ProfilePage.jsx
│   ├── SavedOpportunitiesPage.jsx
│   ├── ApplicationsPage.jsx
│   ├── SubmissionsPage.jsx
│   └── AdminDashboardPage.jsx
├── services/
│   └── api.js                        # Fetch API wrapper with credentials: 'include'
└── styles/
    └── index.css                     # Preserved Level 1 Emerald & Gold + Night Mode tokens
```

## Build Verification

```bash
cd ../Menged/frontend
npm install
npm run build   # Verified: vite build completes cleanly
npm run dev     # Starts dev server on http://localhost:5173
```
