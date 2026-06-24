# RRA Tax Dashboard Backend

This is the Spring Boot backend for the RRA Tax Dashboard.

## Prerequisites

1.  **Java 17** or higher
2.  **Maven**
3.  **PostgreSQL** Database running on localhost:5432

## Database Setup

1.  Create a database named `rra_tax_db` in your PostgreSQL.
2.  The application expects the username `postgres` and password `postgres`.
3.  If your credentials differ, update them in `src/main/resources/application.properties`.

## Running the Application

1.  Open the terminal in this directory.
2.  Run the following command:
    ```bash
    mvn spring-boot:run
    ```
    OR use the `run-backend.bat` script provided.

## Features

*   **Authentication**: JWT based auth.
*   **Data Seeding**: Automatically populates the database with:
    *   **Admin**: `admin@rra.gov.rw` / `password123`
    *   **Manager**: `manager@rra.gov.rw` / `password123`
    *   **Analyst**: `analyst@rra.gov.rw` / `password123`
    *   Mock Tax Collections & Declarations.

## API Endpoints

*   `POST /api/auth/login`: Login
*   `GET /api/dashboard/stats`: Get Dashboard Statistics
