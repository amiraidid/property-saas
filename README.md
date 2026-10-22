# Property Management SaaS Backend

A REST API for property management teams to manage properties, rental units, tenants, landlords, leases, and financial operations. Built with NestJS, Prisma, and PostgreSQL, the service also provides role-based access control, reporting, and background document generation.

## Features

- **Property operations:** Manage companies, properties, units, landlords, tenants, and leases.
- **Authentication and access control:** JWT access and refresh tokens, hashed passwords, and role- and permission-based authorization.
- **Financial workflows:** Manage invoices, payments, payment methods, accounts, and transactions.
- **Reports:** Rent collection, outstanding-balance aging, occupancy, lease expiry forecasts, tenant statements, landlord payout statements, payment allocations, and transaction audit trails.
- **Background document processing:** Generate lease documents, invoices, and payment receipts as PDF files; queue processing with BullMQ and Redis, and store generated files in Cloudinary.
- **API safeguards and operations:** Request validation, sign-in throttling, request IDs, and structured logging.

## Technology stack

- TypeScript and NestJS
- PostgreSQL and Prisma ORM
- Redis and BullMQ
- JWT, Passport, and bcrypt
- Cloudinary and Puppeteer

## Requirements

- Node.js and Yarn
- PostgreSQL
- Redis
- A Cloudinary account

## Getting started

1. Install dependencies:

   ```bash
   yarn install
   ```

2. Create a `.env` file in the project root and provide the required settings:

   ```dotenv
   NODE_ENV=development
   PORT=3040
   API_PREFIX=api/v1

   DATABASE_URL=postgresql://USER:PASSWORD@localhost:5432/DATABASE?schema=public

   JWT_SECRET=replace-with-a-long-random-secret
   JWT_EXPIRES_IN=15m
   JWT_SECRET_REFRESH=replace-with-another-long-random-secret
   JWT_EXPIRES_IN_REFRESH=7d

   CLOUD_NAME=your-cloudinary-cloud-name
   CLOUD_API_KEY=your-cloudinary-api-key
   CLOUD_API_SECRET=your-cloudinary-api-secret

   REDIS_HOST=localhost
   REDIS_PORT=6379
   BULLMQ_HOST=localhost
   BULLMQ_PORT=6379
   ```

   Use separate, secure secrets for access and refresh tokens. Do not commit real credentials.

3. Generate the Prisma client and apply the database schema:

   ```bash
   yarn prisma generate
   yarn prisma migrate dev
   ```

4. Seed the database with the project's initial roles, permissions, user, and accounts:

   ```bash
   yarn seed
   ```

5. Start the development server:

   ```bash
   yarn start:dev
   ```

The API listens on port `3040` by default and uses the global `/api/v1` prefix. Set `PORT` to change the listening port.

## Available scripts

| Command | Description |
| --- | --- |
| `yarn start:dev` | Start the API in watch mode |
| `yarn build` | Build the application |
| `yarn start:prod` | Run the compiled application |
| `yarn test` | Run unit tests |
| `yarn test:e2e` | Run end-to-end tests |
| `yarn seed` | Seed initial application data |

## Project structure

```text
src/
  common/          Shared guards, decorators, filters, and middleware
  config/          Application and integration configuration
  infrastructure/  External services such as Cloudinary, PDF, and Redis
  modules/         Feature modules for users, properties, leases, finance, and reports
  prisma/          Prisma service and seed scripts
prisma/
  schema.prisma    PostgreSQL data model
```
