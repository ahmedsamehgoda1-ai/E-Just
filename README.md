# VECTORI — Interactive Physics Laboratory

VECTORI (E-Just) is a browser-based physics learning platform developed as a team project for the **Software Development for Engineers** course at the University of Debrecen.

The application helps students understand physics by changing experimental parameters and observing the results in real time.

## Application preview

### Experiment library

Browse six physics experiments, filter by category, search equations and mark simulations as favorites.

![Experiment library showing six physics simulations](docs/screenshots/experiment-library.webp)

### Interactive simulation

Adjust Young's modulus and strain and observe the material deformation and stress–strain graph in real time.

<img src="docs/screenshots/stress-strain.webp" alt="Interactive stress and strain simulation with adjustable parameters" width="650">

### Personal favorites

Save frequently used experiments and open or remove them from the favorites page.

![Personal favorites page](docs/screenshots/favorites.webp)

### Experiment history

Review saved simulation parameters and timestamps from previous experiments.

<img src="docs/screenshots/history.webp" alt="Experiment history with saved input parameters" width="720">

## Features

- Six interactive physics simulations with adjustable parameters and real-time visualization.
- User registration, login and logout with BCrypt password hashing and token-based authentication.
- Automatic saving of experiment parameters and access to personal simulation history.
- Personal favorites for quick access to selected simulations.
- Persistent storage using a file-based H2 database.

Simulations can be explored without an account. Saving history and managing favorites require login.

## Physics simulations

| Simulation | Concept |
| --- | --- |
| Hooke's Law | Spring force and displacement |
| Simple Pendulum | Oscillation, pendulum length and gravity |
| Projectile Motion | Launch angle, velocity and trajectory |
| Ohm's Law | Voltage, current and resistance |
| Stress and Strain | Material deformation and elasticity |
| Waves and Superposition | Frequency, amplitude and interference |

## Technology stack

| Area | Technologies |
| --- | --- |
| Frontend | React 19, Vite 8, JavaScript, HTML Canvas, SVG, CSS |
| Backend | Java 25, Spring Boot 4.1.2, Spring Web MVC, Spring JDBC, BCrypt |
| Database | H2 (file mode), SQL, JdbcTemplate |
| Build and testing | Maven Wrapper, npm, JUnit, Mockito, MockMvc, JaCoCo, ESLint |
| Collaboration | Git, GitHub, Trello |

## System architecture

```mermaid
flowchart TD
    UI[React frontend] -->|HTTP / JSON| API[Spring Boot REST controllers]
    API --> DAO[DAO layer / JdbcTemplate]
    DAO --> DB[(H2 database)]
    API --> AUTH[TokenStore / CurrentUser]
```

Physics calculations and interactive rendering run locally in the browser. The backend handles authentication, validation, experiment metadata, history and favorites. Controllers use constructor-injected DAO classes to access the database. The Java `Functions` class also contains separately tested physics formulas.

The database contains four tables: `users`, `simulations`, `history`, and `favorites`. History and favorites connect users with simulations. A composite primary key prevents duplicate favorite entries.

## How to Run

### Prerequisites

- JDK 25
- Node.js 24 LTS (recommended) and npm
- Git

The Maven Wrapper is included, so a separate Maven installation is not required.

### 1. Clone the repository

```bash
git clone https://github.com/ahmedsamehgoda1-ai/E-Just.git
cd E-Just
```

### 2. Start the backend

Run the backend from the repository root.

**Windows (PowerShell)**

```powershell
.\mvnw.cmd spring-boot:run
```

**macOS / Linux**

```bash
./mvnw spring-boot:run
```

The REST API runs at:

```text
http://localhost:8085/api
```

The database schema is initialized automatically at startup, and data is stored locally in:

```text
data/ejust.mv.db
```

### 3. Start the frontend

Open a second terminal at the repository root:

```bash
cd frontend
npm ci
npm run dev
```

Open the frontend in your browser:

```text
http://localhost:5173
```

Keep both the frontend and backend terminals running while using the application. The backend's CORS configuration allows this frontend origin.

## REST API

Base URL: `http://localhost:8085/api`

| Resource | Endpoints |
| --- | --- |
| Authentication | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /me` |
| Simulations | `GET /simulations` |
| History | `POST /history`, `GET /history`, `GET /history/last`, `PUT /history/{id}`, `DELETE /history/{id}` |
| Favorites | `GET /favorites`, `PUT /favorites/{code}`, `DELETE /favorites/{code}` |

Registration, login and the simulation catalog endpoint are public. The remaining endpoints require an `Authorization: Bearer <token>` header. Tokens are held in memory and invalidated on logout; restarting the backend also clears them.

See the [API contract](api.md) for request and response examples, validation rules and status codes. The API list includes backend capabilities that may not be exposed by the current UI.

## Testing

Run the backend tests from the repository root:

```bash
./mvnw clean test
```

The test suite includes unit and integration tests for backend logic and REST endpoints. JaCoCo is configured to generate a coverage report during the test phase. Open `target/site/jacoco/index.html` after a successful test run.

To check the frontend:

```bash
cd frontend
npm run lint
npm run build
```

## Repository structure

```text
E-Just/
├── frontend/                       # React application
│   └── src/                        # UI, simulations and API client
├── src/
│   ├── main/
│   │   ├── java/com/ejust/Backend/  # Controllers, DAOs and domain logic
│   │   └── resources/              # Configuration and database schema
│   └── test/java/                  # Backend tests
├── docs/
│   └── screenshots/                # README screenshots
├── api.md                          # REST API contract
├── pom.xml                         # Maven configuration
└── README.md
```

## Development and collaboration

The team used personal Git branches, pull requests and a shared `main` branch. Trello was used for task assignment, deadlines, progress tracking and coordination.

- [Frontend architecture](docs/frontend-architecture.md)
- [Project management workflow](docs/project-management.md)
- [Trello board overview](docs/presentation/trello_board_overview.png)

**Team:** Ahmed Sameh, Omar Zaki, Ali Khalifa and Ayaka Kobayashi.

## Current limitations

This is an academic project built for local development. Authentication tokens are stored in-memory and do not expire automatically. The H2 console is enabled for development purposes only. Future improvements may include automated frontend testing, production-grade authentication, and deployment configuration