# Taxi - Taxi Service Web Application

Taxi is a full-stack web application for working with a taxi service. It combines a REST API backend built with ASP.NET Core and PostgreSQL with a lightweight frontend that talks to the API through the Fetch API.

## Tech Stack

### Frontend

- **Core:** HTML, CSS, JavaScript
- **API communication:** Fetch API (connects the frontend to the backend REST API)

### Backend & Infrastructure

- **API:** C# / ASP.NET Core
- **Database:** PostgreSQL
- **Architecture:** RESTful API with DTOs for data transfer between the API and the client
- **Configuration:** configuration-based application setup
- **Caching:** server-side caching to improve performance
- **Logging:** application logging for easier debugging and monitoring

### Tools & Development Environment

- JetBrains Rider
- Git / GitHub

## Key Features

- **REST API:** endpoints for [orders / drivers / clients - list what you really have].
- **Relational Database:** PostgreSQL schema designed for the taxi service domain, with related tables.
- **DTOs:** clean separation between database entities and API responses.
- **Caching & Logging:** cached data on the server side and logging of application events.
- **Frontend Integration:** pages written in HTML, CSS and JavaScript that call the backend through the Fetch API.

## Project Status

Developed step by step as a series of lab assignments and extended into a working application.
