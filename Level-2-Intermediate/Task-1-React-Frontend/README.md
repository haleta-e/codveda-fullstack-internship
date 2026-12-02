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
│   │   ├── CategoryIcon.jsx          # Domain-matched Lucide icons for all 9 categories
│   │   ├── EmptyState.jsx
│   │   ├── ErrorMessage.jsx
│   │   ├── Footer.jsx
│   │   ├── JourneyTracker.jsx        # 6-stage interactive career path tracker
│   │   ├── LoadingSpinner.jsx
│   │   ├── MengedAvatar.jsx          # Technology-themed 2D navigator avatar with 6 stage poses
│   │   ├── Modal.jsx
│   │   ├── Navbar.jsx                # Role-separated nav + logo lightbox + Light/Dark mode toggle
│   │   ├── ProtectedRoute.jsx        # Role-based route guard + PublicOnlyRoute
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
│   ├── HomePage.jsx                  # Preserved Level 1 hero + 3D cards + featured + categories
│   ├── OpportunitiesPage.jsx
│   ├── OpportunityDetailsPage.jsx
│   ├── LoginPage.jsx
│   ├── RegisterPage.jsx
│   ├── AdminLoginPage.jsx            # Dedicated /admin/login portal
│   ├── DashboardPage.jsx             # Clean student overview + recommendations
│   ├── ProfilePage.jsx               # Academic profile + Level 3 Document Vault teaser
│   ├── SavedOpportunitiesPage.jsx
│   ├── ApplicationsPage.jsx          # Per-opportunity interactive step tracker
│   ├── AnalyticsPage.jsx             # Dedicated /analytics outcome & time-perspective charts
│   ├── SubmissionsPage.jsx
│   ├── ProviderPortalPage.jsx        # Strict Partner Portal (/provider)
│   └── AdminDashboardPage.jsx
├── services/
│   └── api.js                        # Fetch API wrapper with credentials: 'include'
└── styles/
    ├── index.css                     # Preserved Level 1 Emerald & Gold + Night Mode tokens
    └── landing.css                   # Level 1 3D floating cards, ambient glows & logo modal
```

## Build Verification

```bash
cd ../Menged/frontend
npm install
npm run build   # Verified: vite build completes cleanly
npm run dev     # Starts dev server on http://localhost:5173
```
