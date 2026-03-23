# Production-Ready Schema Registry & Compatibility Visualizer

A robust system for managing JSON Schema evolution and enforcing data contracts in microservice architectures. This project features a custom compatibility engine, a RESTful API, and a React-based visualizer.

## 🚀 Overview

In distributed systems, changing data formats can lead to silent failures. This Schema Registry acts as a source of truth, ensuring that every new schema version is compatible with existing consumers before it's ever deployed.

### Key Features
- **Custom Compatibility Engine**: Hand-crafted logic for `BACKWARD`, `FORWARD`, and `FULL` compatibility checks (no external diff libraries used for core logic).
- **RESTful API**: Manage subjects, versions, and validation via a secure API.
- **Contract Enforcement Middleware**: Protect your endpoints by validating incoming payloads against the latest schemas.
- **Visualizer UI**: 
  - **Schema Browser**: Explore all subjects and their evolution.
  - **Visual Diff**: Side-by-side comparison of schema versions.
  - **Compatibility Matrix**: A safety grid showing compatibility across the entire version history.
  - **Payload Validator**: Real-time testing of JSON payloads.

## 🛠️ Architecture

- **Backend**: Node.js, Express, Prisma ORM.
- **Database**: PostgreSQL (main storage), automated seeding for demo data.
- **Frontend**: React, Vite, Vanilla CSS (Premium design).
- **Infrastructure**: Docker Compose with health checks for all services.

## 🚦 Getting Started

### Prerequisites
- Docker & Docker Compose

### One-Command Setup
Clone the repository and run:
```bash
docker-compose up --build
```

The system will be available at:
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:3000
- **Database**: Port 5432 (internal to Docker)

### Environment Configuration
Copy `.env.example` to `.env` (handled automatically in Docker):
- `DATABASE_URL`: Connection string.
- `API_KEY`: Secret for mutating endpoints (Default: `a-secure-test-api-key-12345`).

## 🧪 API Usage

### Register a New Schema
```bash
curl -X POST http://localhost:3000/api/schemas/user-profile \
     -H "X-API-KEY: a-secure-test-api-key-12345" \
     -H "Content-Type: application/json" \
     -d '{"schema": {"type": "object", "properties": {"id": {"type": "string"}, "email": {"type": "string"}}, "required": ["id"]}}'
```

### Validate a Payload
```bash
curl -X POST http://localhost:3000/api/validate/user-profile \
     -H "Content-Type: application/json" \
     -d '{"id": "user_123", "email": "test@example.com"}'
```

## 🧠 Compatibility Logic Explained

- **BACKWARD**: New schema can read old data. (No required fields removed, new fields must be optional or have defaults).
- **FORWARD**: Old schema can read new data. (New fields must have defaults).
- **FULL**: Both BACKWARD and FORWARD compatible.

## 📝 Submission Details
- **API Key**: `a-secure-test-api-key-12345`
- **Seeded Data**: `user-profile` (2 versions), `order-event` (1 version).
