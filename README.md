# AI Messaging Integration System - Backend Exercise

A TypeScript/Node.js backend system for managing job applications and candidate conversations. This system processes job application webhooks, creates conversations, and provides APIs for conversation management.

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Prerequisites](#prerequisites)
- [Getting Started](#getting-started)
- [API Documentation](#api-documentation)
- [Testing](#testing)
- [Project Structure](#project-structure)
- [Technology Stack](#technology-stack)

## Overview

When a job application event is received via webhook, the system:

1. Validates the candidate's phone number
2. Checks for active conversations (CREATED or ONGOING)
3. Prevents duplicate applications for the same job
4. Creates a new conversation with status `CREATED`
5. Stores candidate information

The conversation then flows through statuses: `CREATED` → `ONGOING` → `COMPLETED`

## Features

1. **Webhook Handler** - Processes job application events
2. **REST API** - Fetch and filter conversations
3. **Token-based Authentication** - Secures API and webhook endpoints
4. **Phone Number Validation** - International format with country code
5. **Duplicate Prevention** - Business logic to prevent duplicate applications
6. **Comprehensive Testing** - 56 tests (34 unit + 22 integration)
7. **Type Safety** - Full TypeScript implementation with Prisma ORM

## Prerequisites

- **Node.js** v14 or later
- **npm** or **yarn** package manager
- **Docker & Docker Compose** (for PostgreSQL)
- **Git**

## Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/ehabcoder/ehab-backend-exercise.git
cd ehab-backend-exercise
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create a `.env` file in the root directory:

```env
# Database Configuration
POSTGRES_PASSWORD=your_secure_password
DATABASE_URL=postgresql://postgres:${POSTGRES_PASSWORD}@localhost:5432/postgres

# API Security
API_SECRET_KEY=your_api_secret_key
WEBHOOK_SECRET_TOKEN=your_webhook_secret_token

# Application Configuration
PORT=3000
NODE_ENV=development
```

**Important:** Replace placeholder values with strong, unique secrets.

### 4. Start PostgreSQL Database

```bash
docker-compose up -d db
```

Verify the database is running:

```bash
docker ps
```

### 5. Run Database Migrations

```bash
npm prisma:migrate:deploy
or if you use yarn
yarn prisma:migrate:deploy
```

This will:

- Create the `Candidate` and `Conversation` tables
- Apply all database migrations
- Generate the Prisma Client

**Note:** you can use PostgreSQL vs-code extension to connect to the database easily from inside the vs-code.

### 6. Start the Development Server

```bash
npm run dev
or
yarn dev
```

The server will start at `http://localhost:3000`

### 7. Verify Installation

**Health Check:**

```bash
curl http://localhost:3000/api/hello
```

**Run Tests:**

```bash
npm test
or,
yarn test
```

Expected: All 56 tests pass ✅

## API Documentation

### Postman Collection

A complete Postman collection is available for testing all API endpoints:

**📥 Import the Collection:**

1. **Using the collection file:**

   - Import `postman_collection.json` from the repository root
   - Open Postman → Import → Upload the file

2. **Using the public link:**
   - [View & Fork Collection](https://dark-shadow-769218.postman.co/workspace/ehab's-workspace~d5342669-735e-4318-860c-40ff6abe635c/collection/12564279-d85e3368-b31c-4074-8a5a-325cc006ac55?action=share&creator=12564279&active-environment=12564279-7b6a6a6f-ec92-4740-a829-b75774774d9e)

**⚙️ Setup Environment Variables:**

After importing, create a Postman environment with:

```json
{
  "base_url": "http://localhost:3000",
  "api_secret_key": "your_api_secret_key",
  "webhook_secret_token": "your_webhook_secret_token"
}
```

**📂 Collection Contents:**

- **Health Check** - Test server availability
- **Webhook Handler** - Create job application event
- **API Development**
  - Fetch all conversations
  - Filter conversations by status
  - Retrieve single conversation by ID

All requests include proper authentication headers and example payloads except for the health check endpoint.

### Authentication

**API Endpoints:**

```
Authorization: Bearer <API_SECRET_KEY>
```

**Webhook Endpoint:**

```
X-Webhook-Token: <WEBHOOK_SECRET_TOKEN>
```

### Endpoints

#### 1. Get All Conversations

**GET** `/api/conversations`

Retrieve all conversations with optional status filtering.

**Query Parameters:**

- `status` (optional): `CREATED` | `ONGOING` | `COMPLETED`

**Example:**

```bash
curl -H "Authorization: Bearer your_api_secret_key" \
     "http://localhost:3000/api/conversations?status=CREATED"
```

**Response:**

```json
{
  "status": "success",
  "results": 2,
  "data": {
    "conversations": [
      {
        "id": "uuid",
        "candidate_id": "candidate-id",
        "job_id": "job-id",
        "status": "CREATED",
        "created_at": "2024-01-01T10:00:00.000Z",
        "updated_at": "2024-01-01T10:00:00.000Z"
      }
    ]
  }
}
```

#### 2. Get Conversation by ID

**GET** `/api/conversations/:id`

Retrieve a specific conversation by UUID.

**Example:**

```bash
curl -H "Authorization: Bearer your_api_secret_key" \
     http://localhost:3000/api/conversations/123e4567-e89b-12d3-a456-426614174000
```

**Response:**

```json
{
  "status": "success",
  "data": {
    "conversation": {
      "id": "123e4567-e89b-12d3-a456-426614174000",
      "candidate_id": "candidate-1",
      "job_id": "job-1",
      "status": "CREATED",
      "created_at": "2024-01-01T10:00:00.000Z",
      "updated_at": "2024-01-01T10:00:00.000Z"
    }
  }
}
```

#### 3. Job Application Webhook

**POST** `/api/webhook/job-application`

Process incoming job applications and create conversations.

**Request Body:**

```json
{
  "id": "application-123",
  "job_id": "job-456",
  "candidate_id": "candidate-789",
  "candidate": {
    "phone_number": "+12025551234",
    "first_name": "Jane",
    "last_name": "Doe",
    "email_address": "jane.doe@example.com"
  }
}
```

**Example:**

```bash
curl -X POST http://localhost:3000/api/webhook/job-application \
  -H "X-Webhook-Token: your_webhook_secret_token" \
  -H "Content-Type: application/json" \
  -d '{
    "id": "application-123",
    "job_id": "job-456",
    "candidate_id": "candidate-789",
    "candidate": {
      "phone_number": "+12025551234",
      "first_name": "Jane",
      "last_name": "Doe",
      "email_address": "jane.doe@example.com"
    }
  }'
```

**Success Response (201):**

```json
{
  "status": "success",
  "message": "Conversation created successfully",
  "data": {
    "conversation": {
      "id": "conv-123",
      "candidate_id": "candidate-789",
      "job_id": "job-456",
      "status": "CREATED",
      "created_at": "2024-01-01T10:00:00.000Z",
      "updated_at": "2024-01-01T10:00:00.000Z"
    },
    "candidate": {
      "id": "candidate-789",
      "phone_number": "+12025551234",
      "first_name": "Jane",
      "last_name": "Doe",
      "email_address": "jane.doe@example.com"
    }
  }
}
```

**Error Responses:**

- **400** - Invalid phone number format
- **409** - Candidate has active conversation
- **409** - Duplicate application (already applied for this job)

### Business Logic

The webhook enforces these rules:

1. **Phone Validation** - Must include country code (E.164 format)
2. **Active Conversation Check** - No multiple active conversations (CREATED/ONGOING)
3. **Duplicate Prevention** - No duplicate applications per job (even if COMPLETED)
4. **Status Flow** - CREATED → ONGOING → COMPLETED

## Testing

The project has comprehensive test coverage with **56 tests** organized into:

### Unit Tests (34 tests)

Test individual components in isolation with mocked dependencies:

```bash
npm run test:unit
or
yarn test:unit
```

- `phoneValidator.test.ts` (10 tests) - Phone number validation
- `conversationService.test.ts` (13 tests) - Conversation CRUD operations
- `candidateService.test.ts` (12 tests) - Candidate upsert and active checks

### Integration Tests (22 tests)

Test full request-response cycles with Express middleware:

```bash
npm run test:integration
or
yarn test:integration
```

- `webhookController.test.ts` (9 tests) - Webhook flow
- `conversationController.test.ts` (13 tests) - API endpoints

### Run All Tests

```bash
npm test
or
yarn test
```

### Watch Mode

```bash
npm run test:watch
or
yarn test:watch
```

## Project Structure

```
src/
├── __tests__/
│   ├── unit/                          # Unit tests
│   └── integration/                   # Integration tests
├── controllers/                       # Request handlers
│   ├── conversationController.ts      # GET /conversations endpoints
│   └── webhookController.ts           # POST /webhook endpoint
├── services/                          # Business logic layer
│   ├── conversationService.ts         # Conversation operations
│   └── candidateService.ts            # Candidate operations
├── middleware/                        # Express middleware
│   ├── auth.ts                        # Authentication
│   └── validation.ts                  # Request validation
├── dtos/                              # Data Transfer Objects
├── mappers/                           # Entity to DTO conversion
├── utils/                             # Utilities
│   ├── errorHandler.ts                # Global error handling
│   └── phoneValidator.ts              # Phone validation
├── routes/                            # Route definitions
├── app.ts                             # Express app setup
└── server.ts                          # Entry point

prisma/
├── schema.prisma                      # Database schema
└── migrations/                        # Database migrations
```

## Technology Stack

- **Runtime:** Node.js with TypeScript
- **Framework:** Express.js
- **Database:** PostgreSQL with Prisma ORM
- **Testing:** Jest + Supertest
- **Validation:** express-validator + libphonenumber-js
- **Authentication:** Token-based (Bearer + Custom Header)
- **Build:** Webpack
- **Container:** Docker & Docker Compose

## Database Schema

### Candidate

```prisma
model Candidate {
  id            String         @id
  phoneNumber   String
  firstName     String
  lastName      String
  emailAddress  String
  conversations Conversation[]
}
```

### Conversation

```prisma
model Conversation {
  id          String             @id @default(uuid())
  candidateId String
  jobId       String
  status      ConversationStatus @default(CREATED)
  createdAt   DateTime           @default(now())
  updatedAt   DateTime           @updatedAt
  candidate   Candidate          @relation(fields: [candidateId], references: [id])

  @@unique([candidateId, jobId])
}

enum ConversationStatus {
  CREATED
  ONGOING
  COMPLETED
}
```

## Available Scripts

- `yarn dev` - Start development server with hot-reload
- `yarn build` - Build for production with Webpack
- `yarn start` - Run production build
- `yarn test` - Run all tests
- `yarn test:unit` - Run unit tests only
- `yarn test:integration` - Run integration tests only
- `yarn test:watch` - Run tests in watch mode
- `yarn prisma:studio` - Open Prisma Studio GUI
- `yarn prisma:migrate` - Create and run new migration

**_NOTE:_** If you're using `npm` as a package manager, please replace the `yarn` keyword with `npm` or `npm run`

## Docker Quick Start

Run everything with Docker:

```bash
# Build and start containers
yarn build:start

# Run migrations
docker-compose exec app yarn prisma:migrate:deploy

# View logs
docker-compose logs -f app
```

## Troubleshooting

**Database connection issues:**

- Verify PostgreSQL is running: `docker ps`
- Check `DATABASE_URL` in `.env`

**Prisma errors:**

- Regenerate client: `yarn prisma:generate`

**Port already in use:**

- Change `PORT` in `.env`
- Or stop the process using port 3000

---

**_THANK YOU FOR YOUR TIME READING THIS_**
