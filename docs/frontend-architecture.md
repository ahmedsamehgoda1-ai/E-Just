
# Frontend Architecture — VECTORI

## 1. Overview

The frontend is built with React and Vite.
It provides an interactive experiment library,
physics simulations, user authentication,
and experiment history.

Physics calculations and visualization run
in the browser, while persistent data is
managed by the Spring Boot backend.

## 2. Source Structure

| File | Responsibility |
|---|---|
| main.jsx | Application entry point |
| App.jsx | Application layout and navigation |
| experiments.js | Experiment metadata and formulas |
| Login.jsx | Registration, login and logout |
| History.jsx | Experiment history presentation |
| historyData.js | Simulation code and name mapping |
| api.js | Communication with the backend |
| useSaveHistory.js | Automatic history persistence |
| Simulation components | Physics calculations and visualization |
| CSS files | Styling and layout |

## 3. Application Navigation

App.jsx manages navigation using URL hashes
and React state.

The main routes are:

- #/ — Experiment library
- #/reference — Equation reference
- #/login — User authentication
- #/history — Experiment history
- #/experiments/{id} — Individual experiment

The application listens for hash changes
and renders the corresponding component.

## 4. Component-Based Design

The application separates responsibilities
into reusable React components.

- Sidebar: main navigation
- Library: experiment search and filtering
- ExperimentCard: individual experiment previews
- Diagram: SVG experiment illustrations
- SimulationFor: selects a simulation component
- HistoryPage: retrieves history from the backend
- Login: handles user authentication
- History: presents saved experiment data

## 5. Experiment Components

The application contains six simulations:

- Hooke's Law
- Simple Pendulum
- Projectile Motion
- Stress and Strain
- Waves and Superposition
- Ohm's Law

Experiment metadata is currently defined
locally in experiments.js.

## 6. State Management

React hooks are used to manage application
state and side effects.

- useState: UI state and user input
- useEffect: navigation, data retrieval,
  and automatic saving
- useRef: persistent references used by
  the history-saving hook

## 7. Separation of Responsibilities

The frontend handles user interaction,
navigation, rendering and physics simulations.

The API module centralizes communication
with the backend. The backend handles
authentication, validation and database access.

This separation allows the frontend and backend
to be developed and maintained independently.

## 8. Source Reference

This document describes the frontend
implementation at commit 2086bf9.

It should be updated if the application
architecture changes.
