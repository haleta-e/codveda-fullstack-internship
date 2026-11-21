# Task 1: Frontend with a JavaScript Framework (React)
## Level 2 Intermediate — Menged (መንገድ)

**Task Status:** Planned — Iteration 1  
**Official Requirement:** Set up a project with React (or Vue/Angular), use functional components and state management, implement API calls and handle loading states, and create reusable UI components.  
**Menged Approach:** Transition the existing Vanilla JavaScript frontend into a React component-based application while preserving all existing opportunity discovery functionality.

---

## Official Task Requirements

| Requirement | Menged Implementation |
|---|---|
| Set up a project with a JavaScript framework | React project scaffolded using Vite |
| Use functional components | All components implemented as functional components with hooks |
| State management | `useState`, `useEffect`, `useContext` for local and shared state |
| Implement API calls | `src/services/opportunityService.js` service layer wrapping the existing Express API |
| Handle loading states | `LoadingSpinner` component displayed during all API calls |
| Create reusable UI components | `OpportunityCard`, `Navbar`, `SearchBar`, `FilterPanel`, `OpportunityModal`, and more |

---

## Planned Component Architecture

```
src/
├── components/
│   ├── common/
│   │   ├── Navbar.jsx              # Site navigation with auth state awareness
│   │   ├── LoadingSpinner.jsx      # Reusable loading indicator
│   │   ├── ErrorBanner.jsx         # Reusable error display
│   │   └── EmptyState.jsx          # Reusable empty results display
│   ├── opportunities/
│   │   ├── OpportunityCard.jsx     # Individual opportunity display card
│   │   ├── OpportunityGrid.jsx     # Grid container for opportunity cards
│   │   ├── OpportunityModal.jsx    # Read-only opportunity detail overlay
│   │   └── SubmitOpportunityForm.jsx # Community opportunity submission form
│   └── filters/
│       ├── SearchBar.jsx           # Debounced text search input
│       ├── CategoryPills.jsx       # Opportunity type quick-filter pills
│       └── FilterPanel.jsx         # Discipline, location, and sorting controls
├── pages/
│   ├── HomePage.jsx                # Main opportunity discovery experience
│   ├── LoginPage.jsx               # User login form (Task 2)
│   └── RegisterPage.jsx            # User registration form (Task 2)
├── services/
│   └── opportunityService.js       # API layer: fetchOpportunities, submitOpportunity
├── hooks/
│   ├── useOpportunities.js         # Opportunity fetching and filtering logic
│   └── useDebounce.js              # 300ms debounce utility hook
├── context/
│   └── AuthContext.jsx             # Authentication state context (Task 2)
├── App.jsx                         # Root component with router configuration
└── main.jsx                        # Vite entrypoint
```

---

## Planned API Integration

The React frontend connects to the existing Express REST API:

| React Action | API Call |
|---|---|
| Load all opportunities | `GET /api/opportunities` |
| Search opportunities | `GET /api/opportunities?search=<query>` |
| Filter by type | `GET /api/opportunities?type=<type>` |
| Filter by field | `GET /api/opportunities?field=<field>` |
| Submit opportunity | `POST /api/opportunities` |
| Load single opportunity | `GET /api/opportunities/:id` |

---

## State Management Plan

| State | Location | Description |
|---|---|---|
| `opportunities` | `useOpportunities` hook | Fetched opportunity records array |
| `loading` | `useOpportunities` hook | API call in-flight indicator |
| `error` | `useOpportunities` hook | API or network error message |
| `searchQuery` | `HomePage` | Current search text (debounced) |
| `selectedType` | `HomePage` | Active category filter |
| `selectedField` | `HomePage` | Active discipline filter |
| `selectedLocation` | `HomePage` | Active location filter |
| `sortOrder` | `HomePage` | Active deadline sort direction |
| `selectedOpportunity` | `HomePage` | Opportunity open in detail modal |
| `user` | `AuthContext` | Authenticated user object (Task 2) |

---

## Documentation

- [`documentation/REACT_FRONTEND_DOCUMENTATION.md`](./documentation/REACT_FRONTEND_DOCUMENTATION.md) — Full component architecture, props interfaces, state management design, API integration, and development decisions.

---

## Setup (After Implementation)

```powershell
# Navigate to the React frontend directory
cd Level-2-Intermediate/Task-1-React-Frontend

# Install dependencies
npm install

# Start the development server
npm run dev
```

The React application will run on `http://localhost:5173` and connect to the Express API on `http://localhost:5000`.

---

## Scope

This task focuses exclusively on the frontend framework and component architecture.

Authentication forms (`LoginPage`, `RegisterPage`) and `AuthContext` are built in this iteration as structural scaffolding but their backend integration is completed in Task 2.

All public opportunity discovery features from Level 1 are preserved and re-implemented in React.
