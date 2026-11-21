# React Frontend Documentation
## Level 2 — Task 1: Frontend with a JavaScript Framework

**Project:** Menged (መንገድ — Opportunity Discovery Platform)  
**Task:** Task 1 — Frontend with a JavaScript Framework  
**Framework:** React (Vite scaffold)  
**Status:** Planned

---

## 1. Overview

Task 1 transitions Menged's frontend from a monolithic Vanilla JavaScript single-page application into a component-driven React application. The goal is to preserve all existing public opportunity discovery functionality while introducing a maintainable, reusable, and extensible component architecture that can support authentication (Task 2) and future personalization features (Level 3).

---

## 2. Technology Decisions

### Framework: React

React was selected over Vue and Angular for the following reasons:

- Largest ecosystem and community support.
- Functional component model aligns with modern JavaScript patterns.
- Hooks API (`useState`, `useEffect`, `useContext`) provides flexible and readable state management without additional libraries.
- React Router provides declarative client-side routing.
- Vite provides fast development server and optimized production builds.

### Build Tool: Vite

Vite replaces the previous file-system-based loading model with a module-bundled development workflow:

- Near-instant dev server startup via native ESM.
- Hot Module Replacement (HMR) for fast UI feedback.
- Optimized production builds with tree-shaking.

### Styling Approach

CSS Modules or scoped styles are used per component to avoid global class name collisions while preserving the existing Menged visual identity (deep emerald palette, Obsidian Night Mode, CSS custom properties).

---

## 3. Project Structure

```
Task-1-React-Frontend/
├── src/
│   ├── components/
│   │   ├── common/
│   │   │   ├── Navbar.jsx
│   │   │   ├── LoadingSpinner.jsx
│   │   │   ├── ErrorBanner.jsx
│   │   │   └── EmptyState.jsx
│   │   ├── opportunities/
│   │   │   ├── OpportunityCard.jsx
│   │   │   ├── OpportunityGrid.jsx
│   │   │   ├── OpportunityModal.jsx
│   │   │   └── SubmitOpportunityForm.jsx
│   │   └── filters/
│   │       ├── SearchBar.jsx
│   │       ├── CategoryPills.jsx
│   │       └── FilterPanel.jsx
│   ├── pages/
│   │   ├── HomePage.jsx
│   │   ├── LoginPage.jsx
│   │   └── RegisterPage.jsx
│   ├── services/
│   │   └── opportunityService.js
│   ├── hooks/
│   │   ├── useOpportunities.js
│   │   └── useDebounce.js
│   ├── context/
│   │   └── AuthContext.jsx
│   ├── App.jsx
│   └── main.jsx
├── public/
│   └── logo.png
├── index.html
├── vite.config.js
├── package.json
└── README.md
```

---

## 4. Component Specifications

### 4.1 `Navbar`

**Purpose:** Site-wide navigation bar.  
**Location:** `src/components/common/Navbar.jsx`

**Props:** None (reads from `AuthContext`)

**Responsibilities:**
- Display Menged brand name and logo.
- Show Night Mode toggle.
- Show Login and Register links when unauthenticated.
- Show user name and Logout button when authenticated (Task 2).
- Scroll-spy active section highlighting.

---

### 4.2 `OpportunityCard`

**Purpose:** Renders a single opportunity as a discoverable card.  
**Location:** `src/components/opportunities/OpportunityCard.jsx`

**Props:**

| Prop | Type | Required | Description |
|---|---|---|---|
| `opportunity` | `Object` | Yes | Full opportunity record from the API |
| `onSelect` | `Function` | Yes | Callback invoked with the opportunity when the card is clicked |

**Responsibilities:**
- Display title, organization, type badge, field, location, and deadline.
- Apply 3D card tilt effect on mouse move (desktop).
- Trigger `onSelect` on click to open the detail modal.
- Apply visual urgency indicator for deadlines within 7 days.

---

### 4.3 `OpportunityGrid`

**Purpose:** Renders the full grid of `OpportunityCard` components.  
**Location:** `src/components/opportunities/OpportunityGrid.jsx`

**Props:**

| Prop | Type | Required | Description |
|---|---|---|---|
| `opportunities` | `Array` | Yes | Array of opportunity records |
| `loading` | `Boolean` | Yes | Display loading state when true |
| `error` | `String` | No | Display error state when set |
| `onSelectOpportunity` | `Function` | Yes | Passed down to each `OpportunityCard` |

**Responsibilities:**
- Render `LoadingSpinner` while loading.
- Render `ErrorBanner` on error.
- Render `EmptyState` when opportunities array is empty.
- Render `OpportunityCard` for each opportunity record.

---

### 4.4 `OpportunityModal`

**Purpose:** Read-only detailed view of a selected opportunity.  
**Location:** `src/components/opportunities/OpportunityModal.jsx`

**Props:**

| Prop | Type | Required | Description |
|---|---|---|---|
| `opportunity` | `Object` | No | The opportunity to display; `null` closes the modal |
| `onClose` | `Function` | Yes | Callback to clear the selected opportunity |

**Responsibilities:**
- Display full description, eligibility, deadline, and application link.
- Provide "Apply Now" external link.
- Close on overlay click or Escape key press.
- Trap keyboard focus within the modal while open.

---

### 4.5 `SearchBar`

**Purpose:** Debounced text search input.  
**Location:** `src/components/filters/SearchBar.jsx`

**Props:**

| Prop | Type | Required | Description |
|---|---|---|---|
| `value` | `String` | Yes | Current search query |
| `onChange` | `Function` | Yes | Callback invoked with new query value |
| `placeholder` | `String` | No | Input placeholder text |

**Responsibilities:**
- Render a styled text input.
- Invoke `onChange` on each keystroke (debouncing handled by the `useDebounce` hook in the parent).

---

### 4.6 `CategoryPills`

**Purpose:** Quick-select opportunity type filter pills.  
**Location:** `src/components/filters/CategoryPills.jsx`

**Props:**

| Prop | Type | Required | Description |
|---|---|---|---|
| `selected` | `String` | No | Currently active category |
| `onSelect` | `Function` | Yes | Callback invoked with selected category |

**Responsibilities:**
- Render one pill per opportunity type (Internships, Scholarships, Remote jobs, Training programs, Fellowships).
- Highlight the active selection.
- Invoke `onSelect` with the category name on click; `null` to clear.

---

### 4.7 `FilterPanel`

**Purpose:** Discipline, location, and sort controls.  
**Location:** `src/components/filters/FilterPanel.jsx`

**Props:**

| Prop | Type | Required | Description |
|---|---|---|---|
| `field` | `String` | No | Active discipline filter |
| `location` | `String` | No | Active location filter |
| `sortOrder` | `String` | No | Active sort order (`asc` or `desc`) |
| `onChange` | `Function` | Yes | Callback invoked with `{ field, location, sortOrder }` |

---

### 4.8 `SubmitOpportunityForm`

**Purpose:** Community opportunity contribution form.  
**Location:** `src/components/opportunities/SubmitOpportunityForm.jsx`

**Responsibilities:**
- Render all required opportunity fields with client-side validation.
- POST to `POST /api/opportunities` on submit.
- Display success toast on completion.
- Display error feedback on failure.
- Clear form after successful submission.

---

### 4.9 `LoadingSpinner`

**Purpose:** Reusable loading indicator.  
**Location:** `src/components/common/LoadingSpinner.jsx`

**Props:**

| Prop | Type | Required | Description |
|---|---|---|---|
| `message` | `String` | No | Optional loading message beneath the spinner |

---

### 4.10 `ErrorBanner`

**Purpose:** Reusable error display.  
**Location:** `src/components/common/ErrorBanner.jsx`

**Props:**

| Prop | Type | Required | Description |
|---|---|---|---|
| `message` | `String` | Yes | Error message to display |
| `onRetry` | `Function` | No | Optional retry callback |

---

### 4.11 `EmptyState`

**Purpose:** Displayed when no opportunities match the current filters.  
**Location:** `src/components/common/EmptyState.jsx`

**Props:**

| Prop | Type | Required | Description |
|---|---|---|---|
| `message` | `String` | No | Custom message text |

---

## 5. Custom Hooks

### 5.1 `useOpportunities`

**Location:** `src/hooks/useOpportunities.js`

**Purpose:** Encapsulates all opportunity fetching and filtering logic.

**Parameters:**

| Parameter | Type | Description |
|---|---|---|
| `filters` | `Object` | `{ search, type, field, location, sortOrder }` |

**Returns:**

| Return | Type | Description |
|---|---|---|
| `opportunities` | `Array` | Filtered opportunity records |
| `loading` | `Boolean` | True during API call |
| `error` | `String` | Error message if the call failed |
| `refetch` | `Function` | Manually re-trigger fetch |

---

### 5.2 `useDebounce`

**Location:** `src/hooks/useDebounce.js`

**Purpose:** Returns a debounced version of a value, delaying updates by the specified delay.

**Parameters:**

| Parameter | Type | Description |
|---|---|---|
| `value` | `any` | Value to debounce |
| `delay` | `Number` | Delay in milliseconds (default: 300) |

**Returns:** Debounced value.

---

## 6. API Service Layer

**Location:** `src/services/opportunityService.js`

All HTTP communication with the Express backend is centralized here. No component makes direct `fetch` calls.

```js
// Example service structure
const API_BASE = 'http://localhost:5000/api';

export async function fetchOpportunities(filters = {}) { ... }
export async function fetchOpportunityById(id) { ... }
export async function submitOpportunity(data) { ... }
```

**Benefits:**
- Single point for base URL configuration.
- Centralized error normalization.
- Easy to swap the backend URL for production deployment.

---

## 7. Night Mode

Night Mode is preserved from Level 1 and adapted for React:

- A `ThemeContext` provides `isDark` state and a `toggleTheme` function.
- Theme preference is persisted in `localStorage`.
- The root `<html>` or `<body>` element receives a `data-theme` attribute driven by context.
- CSS custom properties control the visual token system (unchanged from Level 1).

---

## 8. Routing

React Router is used for client-side navigation:

| Route | Component | Access |
|---|---|---|
| `/` | `HomePage` | Public |
| `/login` | `LoginPage` | Public |
| `/register` | `RegisterPage` | Public |
| `/profile` | `ProfilePage` | Protected (Task 2) |

---

## 9. Offline Fallback

The defensive offline fallback from Level 1 (`DEMO_FALLBACK_OPPORTUNITIES`) is preserved. If the API call fails and no error message should be surfaced, the service layer falls back to local demonstration data.

---

## 10. Development Decisions

| Decision | Rationale |
|---|---|
| Vite over Create React App | Faster dev server, smaller bundle, modern ESM support |
| Hooks over class components | Modern React pattern; cleaner, more readable code |
| Custom hooks over Redux | Application state is local and simple; Redux overhead not justified at this scale |
| CSS Modules over Tailwind | Preserves the existing Menged token-based design system |
| Fetch API over Axios | No additional dependency required; native browser support |
