<div align="center">

# VillageAPI

### India's Most Comprehensive Location & Address Intelligence Platform

Production-ready APIs for States, Districts, Subdistricts, and Villages with Authentication, API Key Management, Billing, Analytics, Caching, and Developer Portals.

<p align="center">

<a href="https://villageapi-phi.vercel.app/">Frontend</a>
•
<a href="https://village-location-api.onrender.com">Backend API</a>
•
<a href="https://village-location-api.onrender.com/api-docs">Swagger Docs</a>

</p>

<p align="center">

![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite)
![Express](https://img.shields.io/badge/Express-5-black?style=for-the-badge&logo=express)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Database-blue?style=for-the-badge&logo=postgresql)
![Prisma](https://img.shields.io/badge/Prisma-ORM-2D3748?style=for-the-badge&logo=prisma)
![Redis](https://img.shields.io/badge/Redis-Caching-red?style=for-the-badge&logo=redis)
![Stripe](https://img.shields.io/badge/Stripe-Billing-635BFF?style=for-the-badge&logo=stripe)
![JWT](https://img.shields.io/badge/JWT-Authentication-orange?style=for-the-badge)

</p>

</div>

---

# Overview

VillageAPI is a full-stack Location Intelligence Platform built to provide structured access to India's administrative hierarchy.

The platform delivers:

- State APIs
- District APIs
- Subdistrict APIs
- Village APIs
- Intelligent Search
- Autocomplete APIs
- API Key Management
- Usage Analytics
- Stripe Billing
- Admin Dashboard
- Developer Portal

Designed with scalability, performance, and developer experience in mind.

---

# Live Platform

## Frontend

https://villageapi-phi.vercel.app/

## Backend API

https://village-location-api.onrender.com

## Swagger Documentation

https://village-location-api.onrender.com/api-docs

---

# Platform Highlights

### 600,000+ Villages

Comprehensive village-level coverage across India.

### 700+ Districts

Structured administrative hierarchy.

### 36 States & UTs

Nationwide coverage.

### <100ms Cached Responses

Powered by Redis caching.

### Developer-Friendly APIs

RESTful endpoints with Swagger documentation.

---

# Features

## Location Intelligence

- State APIs
- District APIs
- Subdistrict APIs
- Village APIs
- Hierarchical Navigation
- Structured Address Data
- Village Search
- Autocomplete

---

## Authentication & Security

- JWT Authentication
- API Key Authentication
- Role-Based Access Control
- Password Hashing (bcrypt)
- Helmet Security
- Two-Factor Authentication
- Protected Routes

---

## Developer Platform

- Developer Dashboard
- API Key Management
- Usage Monitoring
- API Documentation
- API Testing Workspace
- Request Analytics

---

## Admin Portal

- B2B User Management
- API Monitoring
- Request Logs
- Sales Lead Tracking
- Platform Analytics
- Village Data Management

---

## Billing System

Powered by Stripe

- Subscription Management
- Customer Billing
- Plan Tracking
- Usage-Based Access

---

## Performance Features

- Upstash Redis Cache
- Query Optimization
- Rate Limiting
- Request Logging
- Prisma ORM
- PostgreSQL Indexing

---

# Architecture

```text
                     ┌────────────────────┐
                     │    React Frontend  │
                     │     (Vercel)       │
                     └─────────┬──────────┘
                               │
                               ▼

                     ┌────────────────────┐
                     │   Express Backend  │
                     │     (Render)       │
                     └─────────┬──────────┘
                               │

          ┌────────────────────┼────────────────────┐
          ▼                    ▼                    ▼

     PostgreSQL           Upstash Redis        Stripe
      Database               Cache             Billing

          ▼
      Prisma ORM
```

---

# Technology Stack

## Frontend

- React 19
- Vite 8
- Tailwind CSS
- TanStack Query
- Recharts
- React Select
- Lucide React

## Backend

- Node.js
- Express 5
- PostgreSQL
- Prisma ORM
- JWT
- bcrypt
- Speakeasy
- Swagger

## Infrastructure

- Render
- Vercel
- Upstash Redis
- Stripe
- GitHub

---

# Repository Structure

```text
village_api
│
├── backend
│   │
│   ├── controllers
│   │   ├── adminController.js
│   │   ├── authController.js
│   │   ├── billingController.js
│   │   ├── clientController.js
│   │   ├── locationController.js
│   │   ├── logController.js
│   │   └── publicController.js
│   │
│   ├── middleware
│   │   ├── auth.js
│   │   ├── logger.js
│   │   └── rateLimiter.js
│   │
│   ├── routes
│   │   ├── adminRoutes.js
│   │   ├── authRoutes.js
│   │   ├── clientRoutes.js
│   │   ├── locationRoutes.js
│   │   ├── logRoutes.js
│   │   └── publicRoutes.js
│   │
│   ├── prisma
│   │   └── schema.prisma
│   │
│   ├── generated
│   │   └── prisma
│   │
│   ├── db
│   │   └── index.js
│   │
│   ├── utils
│   │
│   ├── app.js
│   ├── swagger.js
│   ├── seed.js
│   ├── prisma.config.ts
│   ├── package.json
│   └── .env.example
│
├── frontend
│   │
│   ├── public
│   │
│   ├── src
│   │   │
│   │   ├── assets
│   │   │
│   │   ├── components
│   │   │   ├── AdminDashboard.jsx
│   │   │   ├── ApiDocs.jsx
│   │   │   ├── B2BPortal.jsx
│   │   │   ├── ClientDashboard.jsx
│   │   │   ├── Hero.jsx
│   │   │   ├── InfoPanel.jsx
│   │   │   ├── LocationForm.jsx
│   │   │   └── useWindowSize.js
│   │   │
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.jsx
│   │
│   ├── vite.config.js
│   ├── vercel.json
│   └── package.json
│
├── data_cleaning
│   │
│   ├── raw
│   ├── cleaned
│   ├── raw_work
│   └── clean_data.py
│
├── prd
│
└── README.md
```

---

# API Endpoints

## States

```http
GET /api/v1/states
```

## Districts

```http
GET /api/v1/states/:state_code/districts
```

## Subdistricts

```http
GET /api/v1/districts/:district_code/subdistricts
```

## Villages

```http
GET /api/v1/subdistricts/:subdistrict_code/villages
```

## Search

```http
GET /api/v1/search?q=nag
```

## Autocomplete

```http
GET /api/v1/autocomplete?q=nag
```

---

# Authentication Flow

## Register

```http
POST /api/auth/register
```

## Login

```http
POST /api/auth/login
```

## Generate API Key

```http
POST /api/auth/keys
```

Header:

```http
Authorization: Bearer JWT_TOKEN
```

## Use Protected Endpoints

```http
X-API-Key: YOUR_API_KEY
```

---

# Local Development

## Clone Repository

```bash
git clone https://github.com/shreyashambade/village_api.git
```

```bash
cd village_api
```

---

## Backend Setup

```bash
cd backend
npm install
```

Create:

```env
.env
```

Example:

```env
DATABASE_URL=
JWT_SECRET=

UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=

STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
```

Run migrations:

```bash
npx prisma generate
npx prisma migrate deploy
```

Start server:

```bash
npm run dev
```

---

## Frontend Setup

```bash
cd frontend
npm install
```

```bash
npm run dev
```

---

# Engineering Highlights

This project demonstrates production-grade backend concepts:

- REST API Design
- JWT Authentication
- API Key Infrastructure
- Role-Based Authorization
- Stripe Billing Integration
- Redis Caching
- PostgreSQL Optimization
- Prisma ORM
- Rate Limiting
- Request Logging
- Developer Portals
- Admin Dashboards
- Analytics Systems
- SaaS Architecture

---

# Roadmap

- GeoJSON Support
- Reverse Geocoding
- GIS Integrations
- Enterprise Workspaces
- API Usage Alerts
- SDK Support
- GraphQL APIs
- Webhooks
- Team Management

---

# Author

## Shreyash Ambade

Electronics & Telecommunication Engineer

Focused on:

- Backend Engineering
- API Infrastructure
- Data Systems
- SaaS Platforms
- Location Intelligence

GitHub:

https://github.com/shreyashambade

---

<div align="center">

### Built with React, Express, PostgreSQL, Prisma, Redis, and Stripe

⭐ Star the repository if you found it useful.

</div>