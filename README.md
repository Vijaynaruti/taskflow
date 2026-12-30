# TaskFlow – Task Management System

TaskFlow is a full-stack Kanban-style task management web application built with **React**, **Express.js**, **Node.js**, and **MongoDB / Mongoose** (with an automatic local JSON file fallback when MongoDB is not configured or unavailable). It lets users create, track, search, filter, update, and delete tasks across **Pending**, **In Progress**, and **Completed** workflows alongside real-time dashboard statistics and deadline insights.

## Demo & Repository Links

- **GitHub Repository:** `https://github.com/Vijaynaruti/taskflow`
- **Live Demo / Walkthrough Video:** *(Add deployment or video walkthrough URL here once hosted)*

---

## Features and Functionality

- **Full Task CRUD:** Create, view, edit, and delete tasks via a clean modal form (`TaskModal`) and Kanban cards (`TaskCard`).
- **Kanban Board View:** Organizes tasks into three status columns: `Pending`, `In Progress`, and `Completed`, with per-column counts and quick-add buttons.
- **Real-Time Statistics Bar:** Displays total task count alongside counts for `Pending`, `In Progress`, and `Completed` across the workspace (`StatsBar`).
- **Dashboard Insights:** Includes an overall **Task completion** progress ring with status breakdown, a **Due soon** widget highlighting non-completed tasks due within the next 7 days (including overdue and due-today indicators), and a **Recent activity** feed sorted by last updated time (`DashboardInsights`).
- **Live Search & Debouncing:** Search across task titles and descriptions with a 250 ms debounce before querying the backend API.
- **Status Filtering:** Filter tasks by `All`, `Pending`, `In Progress`, or `Completed` from either the sidebar navigation or top filter tabs.
- **Validation & Error Handling:** Client-side form validation (title minimum 3 chars, description minimum 5 chars, required due date), Mongoose schema validation (length limits, status enum, required fields), and centralized Express error-handling middleware (`notFound` and `errorHandler`).
- **Dual Persistence Mode:** Stores tasks in **MongoDB** via Mongoose when `MONGO_URI` is connected (local or Atlas), and automatically logs a warning and falls back to `backend/data/tasks.json` when `MONGO_URI` is unset or unreachable.
- **Responsive Layout & Typography:** Centralized CSS-variable typography system using **Inter** with fluid `clamp()` sizing, tabular numeric alignment, and responsive layouts across desktop, tablet, and mobile screens.

---

## Technologies Used

### Frontend (`frontend/`)
- **React 18** (`react`, `react-dom`) – Component-based UI and state management
- **Vite 5** (`vite`, `@vitejs/plugin-react`) – Fast dev server and production bundler
- **CSS3 + Google Fonts (Inter)** – Custom responsive styling, Kanban grid, conic-gradient progress ring
- **Fetch API** – Native HTTP client used in `src/services/taskService.js` *(note: `axios` and `lucide-react` are also installed in `frontend/package.json`)*

### Backend (`backend/`)
- **Node.js** – JavaScript runtime
- **Express 4** (`express`) – REST API framework and middleware pipeline
- **MongoDB & Mongoose 8** (`mongoose`) – Primary database and schema modeling/validation
- **CORS** (`cors`) – Cross-origin resource sharing configured via `CLIENT_URL`
- **dotenv** (`dotenv`) – Environment variable loading
- **Nodemon** (`nodemon`, devDependency) – Auto-restart during local development
- **File System (`fs`)** – Built-in Node module backing the local JSON fallback store (`backend/data/tasks.json`)

---

## Application Architecture

TaskFlow uses a decoupled **client–server REST architecture** with separate `frontend/` and `backend/` packages.

```mermaid
flowchart LR
    U["User Browser"] --> FE["React + Vite Frontend\n(http://localhost:5173)"]
    FE -->|"HTTP JSON\n/api/tasks"| API["Express REST API\n(http://localhost:5000)"]
    API --> MW["Middleware\nCORS · JSON · Error Handler"]
    MW --> R["taskRoutes.js"]
    R --> C["taskController.js"]
    C -->|"Mongoose connected"| DB[("MongoDB / Atlas\nTask Model")]
    C -->|"Fallback mode"| JSON[("Local JSON Store\nbackend/data/tasks.json")]
```

### Project Structure

```text
taskflow/
├── backend/
│   ├── config/
│   │   └── db.js                # MongoDB connection helper (uses JSON storage when MONGO_URI is unset)
│   ├── controllers/
│   │   └── taskController.js    # CRUD logic, search/filter, stats, JSON fallback
│   ├── data/
│   │   └── tasks.json           # Local fallback task storage
│   ├── middleware/
│   │   └── errorHandler.js      # 404 notFound and centralized errorHandler
│   ├── models/
│   │   └── Task.js              # Mongoose schema & validation rules
│   ├── routes/
│   │   └── taskRoutes.js        # /api/tasks REST route definitions
│   ├── .env.example             # Sample backend environment variables
│   ├── package.json
│   └── server.js                # Express app entry point
├── frontend/
│   ├── public/                  # Static assets (favicon, icons)
│   ├── src/
│   │   ├── components/
│   │   │   ├── DashboardInsights.jsx  # Completion ring, Due soon, Recent activity
│   │   │   ├── Sidebar.jsx            # Navigation filters & create button
│   │   │   ├── StatsBar.jsx           # Summary metric cards
│   │   │   ├── TaskCard.jsx           # Individual Kanban card
│   │   │   └── TaskModal.jsx          # Create/edit task modal with validation
│   │   ├── pages/
│   │   │   └── Dashboard.jsx          # Main page orchestrating state & layout
│   │   ├── services/
│   │   │   └── taskService.js         # API service wrapper using Fetch API
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── styles.css
│   ├── .env.example             # Sample frontend environment variables
│   ├── index.html
│   ├── package.json
│   └── vite.config.js           # Vite configuration (port 5173)
├── docs/
│   └── screenshots/             # Application screenshots for README
│       ├── dashboard.png
│       └── dashboard-tablet.png
├── scripts/
│   └── start-dev.js             # Single-command launcher (reuses running ports)
├── package.json                 # Root scripts (npm run dev, npm run build)
├── .gitignore
└── README.md
```

### REST API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Health check returning `{ success: true, message: "TaskFlow API is running" }` |
| `GET` | `/api/tasks` | List tasks (optional query params: `search`, `status`) + global `stats` |
| `GET` | `/api/tasks/:id` | Retrieve a single task by ID |
| `POST` | `/api/tasks` | Create a new task (`title`, `description`, `status`, `dueDate`) |
| `PUT` | `/api/tasks/:id` | Update an existing task by ID |
| `DELETE` | `/api/tasks/:id` | Delete a task by ID |

### Task Data Model (`backend/models/Task.js`)

| Field | Type | Rules / Notes |
| --- | --- | --- |
| `title` | `String` | Required, trimmed, 3–100 characters |
| `description` | `String` | Required, trimmed, 5–500 characters |
| `status` | `String` | Enum: `Pending`, `In Progress`, `Completed` (default: `Pending`) |
| `dueDate` | `Date` | Required |
| `createdAt` / `updatedAt` | `Date` | Managed automatically via Mongoose `timestamps: true` |

> **Note:** In local JSON fallback mode (when MongoDB is not connected), length and enum checks are primarily enforced by the frontend form (`TaskModal`) and server status checks; connect MongoDB for full Mongoose schema validation.

---

## Setup and Installation Instructions

### Prerequisites
- **Node.js** (v18+ recommended; includes `npm`)
- **Git**
- **MongoDB Atlas** cluster or local MongoDB instance *(optional — without `MONGO_URI`, the backend automatically uses `backend/data/tasks.json`)*

### 1. Clone the Repository

```bash
git clone https://github.com/Vijaynaruti/taskflow.git
cd taskflow
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Create your environment file from the example:

- **Windows (PowerShell):**
  ```powershell
  Copy-Item .env.example .env
  ```
- **macOS / Linux:**
  ```bash
  cp .env.example .env
  ```

To use MongoDB Atlas, create a cluster, add a database user, allow your development IP under **Network Access**, and copy the Node.js connection string. Put it in `backend/.env` (replace the placeholders; do not commit this file):

```env
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@<cluster-url>/taskflow?retryWrites=true&w=majority
CLIENT_URL=http://localhost:5173
```

If your database password contains special characters, URL-encode them in the connection string. For a local MongoDB server, use `MONGO_URI=mongodb://127.0.0.1:27017/taskflow` instead. Leave `MONGO_URI` unset or commented out to use the local JSON fallback store. The backend loads `backend/.env` even when started from the project root.

### 3. Frontend Setup

Open a second terminal from the project root:

```bash
cd frontend
npm install
```

Create your environment file from the example:

- **Windows (PowerShell):**
  ```powershell
  Copy-Item .env.example .env
  ```
- **macOS / Linux:**
  ```bash
  cp .env.example .env
  ```

Confirm `frontend/.env` points to your backend API:

```env
VITE_API_URL=http://localhost:5000/api
```

---

## Instructions to Run the Application

### Quick Start (Recommended — Single Terminal)

From the project root (`taskflow/`):

```bash
npm run dev
```

This runs `scripts/start-dev.js`, which starts both the backend (`http://localhost:5000`) and frontend (`http://localhost:5173`), waits for `/api/health`, and safely reuses either server if it is already running (avoiding `EADDRINUSE` or extra ports like `5174`/`5175`).

### Manual Start (Two Separate Terminals)

#### 1. Start the Backend Server

From `backend/`:

```bash
# Development mode (auto-reloads with nodemon)
npm run dev

# Production mode
npm start
```

The API starts on `http://localhost:5000`. Verify it is running:

```bash
curl http://localhost:5000/api/health
```

#### 2. Start the Frontend App

From `frontend/`:

```bash
npm run dev
```

Open **`http://localhost:5173`** in your browser.

### Additional Frontend Scripts

```bash
npm run build     # Build optimized production bundle to frontend/dist/
npm run preview   # Preview the production build locally
```

---

## Screenshots

### Desktop Dashboard & Kanban Board

![TaskFlow desktop dashboard showing stats bar, completion ring, due soon widget, recent activity, and three Kanban columns](docs/screenshots/dashboard.png)

### Tablet Responsive Layout

![TaskFlow tablet layout showing stacked stats bar and insights section](docs/screenshots/dashboard-tablet.png)

> *Optional demonstration:* You can also add a short screen recording (GIF/MP4 link) or deployed app URL under [Demo & Repository Links](#demo--repository-links) demonstrating creating, editing, searching, filtering, and deleting a task.

---

## AI Development Experience (Code0)

During the development of TaskFlow, **Code0** was used as an AI-assisted development workflow to accelerate scaffolding, verify cross-file integration between the React frontend and Express backend, and troubleshoot edge cases faster. Specifically, it helped to:

- Break down full-stack features into clear, structured implementation steps across `frontend/` and `backend/`.
- Maintain consistent API contracts (request payloads, status enums, stats objects, and error response formats) between `taskService.js`, `taskController.js`, and `Task.js`.
- Speed up boilerplate generation, UI component refinement, and code review so effort could focus on application flow and polish.
- Debug issues quickly and iterate on documentation and usability improvements.

---

## Specific Tasks Completed with Code0

1. **REST API & Dual-Persistence Backend (`backend/`):** Designing and structuring the Express routes (`taskRoutes.js`), Mongoose schema validation (`Task.js`), centralized error handling (`errorHandler.js`), and controller logic (`taskController.js`) with a local JSON fallback when MongoDB is disconnected.
2. **Kanban Dashboard & Task Management UI (`frontend/src/`):** Building the main `Dashboard.jsx` layout, `Sidebar.jsx` navigation, `StatsBar.jsx` metric cards, `TaskCard.jsx` cards, and `TaskModal.jsx` create/edit form with client-side validation.
3. **Search, Filtering & Live Insights:** Implementing debounced search across task title and description, status filtering tabs synced with the sidebar, and the `DashboardInsights.jsx` panel (completion ring, due-soon deadline list, and recent activity feed).
4. **Testing, Cleanup & Documentation:** Debugging frontend–backend API integration (CORS, environment variables, error states) and creating the project `README.md` with architecture diagrams, setup instructions, and screenshots.
