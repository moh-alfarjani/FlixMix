# 🎬 FlixMix: Professional Streaming CMS & UI

A full-stack **Movie & Series Streaming Platform** built with **React 19**, **TypeScript**, **Node.js**, and **PostgreSQL** — featuring a robust built-in CMS, JWT authentication, dynamic hero carousels, watch progress tracking, personal lists, and an interactive episode-based comment system.

---

## 📸 Project Preview
![FlixMix Preview](public/assets/backdrops/RedFlower.jpg)

---

## 🚀 Project Overview

**FlixMix** is a production-ready web application designed to deliver a premium streaming experience. From content discovery and real-time search to a full-featured admin management suite, the platform bridges the gap between high-end UI design and technical robustness.

The platform serves two primary user roles:

- **Customers** can browse an extensive library of movies, series, and anime, manage their "My List", track their watch progress, and engage with the community via comments.
- **Admins** have access to a "God-Mode" Dashboard to manage the entire content library, update hero highlights, and oversee the platform's metadata.

The application is engineered with **"Logic Shields"** — a custom layer of defense ensuring data integrity, preventing race conditions in search/actions, and securing all financial and personal data points.

---

## 📅 Development Plan (As Implemented)

| Phase | Focus Area | Outcome |
|-------|-----------|---------|
| 1 | Schema Architecture | Normalised PostgreSQL schema with support for Content, Users, Hero Items, and Progress tracking |
| 2 | Auth & Security | JWT-based authentication with logic-shielded role enforcement and secure password hashing |
| 3 | Content Discovery | High-performance search engine with parallel data fetching and real-time category filtering |
| 4 | Multimedia Engine | Integrated support for posters, backdrops, trailers, and dynamic image upload management |
| 5 | User Persistence | Secure synchronization of "My List", "Continue Watching", and profile metadata |
| 6 | Interactive Layers | Episode-safe comment system allowing users to discuss specific threads across different items |
| 7 | Admin Power Tools | Full CMS dashboard for content lifecycle management and dynamic hero configuration |
| 8 | UX Hardening | Precision scroll locking, error boundaries, and master-level responsive design for all devices |

---

## 🗂️ Project Structure

```
FlixMix/
├── components/                    # Core React components
│   ├── Admin/                     # CMS & Dashboard components
│   ├── Auth/                      # Authentication (Login/Register)
│   ├── Header.tsx                 # Navigation & Search logic
│   ├── Hero.tsx                   # Dynamic Carousel engine
│   ├── MovieModal.tsx             # Detail view & playback hub
│   ├── ProfilePage.tsx            # User settings & activity tracker
│   └── ...
├── server/                        # Node.js + Express Backend
│   ├── db.ts                      # Neon PostgreSQL connection & pool logic
│   ├── index.ts                   # REST API endpoints & Security middleware
│   ├── seedContent.ts             # Initial library seeder
│   └── ...
├── services/                      # Frontend API orchestration
│   ├── authService.ts             # JWT handling & session management
│   ├── contentService.ts          # Content CRUD & interaction logic
├── src/                           # Static assets & Styles
│   ├── img/                       # Data-driven image assets
│   └── vid/                       # Integrated video assets
├── types.ts                       # Unified TypeScript definitions
├── vite.config.ts                 # Build & performance configuration
├── package.json                   # Root dependencies & scripts
├── .env.example                   # Environment variable template
└── README.md                      # (This file)
```

---

## 🛠️ Technologies & Tools

### Frontend
- **React 19** — State-of-the-art UI with functional hooks
- **TypeScript** — Absolute type safety across the entire stack
- **Vite 6** — Next-generation frontend tooling for near-instant builds
- **Tailwind CSS** — Utility-first styling with a premium dark theme
- **Lucide React** — Modern iconography system
- **TanStack Query** — High-performance data fetching and caching
- **Framer Motion** — Smooth animations and page transitions

### Backend
- **Node.js + Express** — Robust server-side logic and REST API
- **JWT (JsonWebToken)** — Industry-standard secure authentication
- **Multer** — Management of image uploads and file paths
- **bcryptjs** — Secure password hashing and encryption
- **dotenv** — Environment configuration management

### Database
- **PostgreSQL (Neon)** — Serverless cloud database with connection pooling
- **pg (node-postgres)** — Direct, high-performance database driver

---

## 🔍 Features (Detailed)

### 🔐 Multi-Tier Authentication
- Secure **Sign-In and Sign-Up** flows with JWT persistence.
- **Role-based access control (RBAC)**: Admins get the CMS; Users get the streaming experience.
- Automatic session restoration and secure logout with "Ghost State" wiping.

### 🎬 Advanced Content CMS
- **Full Metadata Management**: Title, Year, Rating, Cast, Director, Type, and multi-genre tagging.
- **Multimedia Flexibility**: Upload local images or specify external URLs.
- **Episode Awareness**: Distinct handling for Movies vs. Series (seasons/episodes).

### 📺 Immersive Playback UI
- **Unified Movie Modal**: One-click to view details, trailers, or start watching.
- **Sync & Save**: Automatically adds items to "Continue Watching" and bookmarks them in "My List".
- **Related Content**: Smart recommendation engine based on user genres.

### 💬 Global Comment Threads
- Interactive community section for every movie and series.
- **Thread Isolation**: Comments are tied to content IDs; series comments can be filtered by episode number.
- High-performance fetching with a dedicated comments service.

### 🛡️ Hardened Security
- **Request Logger**: Forensic visibility for all backend operations.
- **Logic Shielding**: Protection against race conditions in search and duplicate database entries.
- **Directory Protection**: Prevention of directory-traversal during image management.

---

## ✅ How To Run (Local)

### Prerequisites
- **Node.js** v20 or later
- A **PostgreSQL** database (e.g., [Neon.tech](https://neon.tech))

### Steps

1. **Clone the repository:**
   ```bash
   git clone https://github.com/yourusername/flixmix.git
   cd FlixMix
   ```

2. **Install dependencies:**
   ```bash
   # Install root dependencies
   npm install
   # Install server dependencies
   cd server && npm install && cd ..
   ```

3. **Configure environment:**
   ```bash
   cp server/.env.example server/.env
   # Edit server/.env and set your DATABASE_URL and JWT_SECRET
   ```

4. **Initialize the database:**
   ```bash
   cd server
   npm run seed  # This will seed the initial categories and content
   cd ..
   ```

5. **Start development mode:**
   ```bash
   # Run both frontend and backend (separate terminals)
   npm run dev        # Frontend (Vite)
   cd server && npm run dev  # Backend (Express)
   ```

---

## 🏗️ Build for Production

```bash
npm run build       # Bundles the React application
cd server && npm run build  # Compiles TypeScript backend
```

---

## 🌐 Contact & Follow
- Project Link: [github.com/yourusername/flixmix](https://github.com/yourusername/flixmix)
- Developer: [Mohammad Alfarjani](https://github.com/moh-alfarjani)

---

💬 **Final Words**

FlixMix is a testament to modern web architecture, balancing extreme visual aesthetics with a production-hardened backend. Every feature was built to solve specific data-integrity problems, from search race conditions to multi-tenant comment isolation.

---
