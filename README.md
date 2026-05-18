# Health-Tracker
Health Tracker full-stack web application with authentication, exercise/diet tracking, goals, routines, statistics, and social features using Express.js and PostgreSQL.

## Overview:

This project is a full-stack Health Tracker web application developed as part of a university Software Engineering module. The application allows users to manage their health and fitness activities through a browser-based dashboard connected to a PostgreSQL database.

The system demonstrates practical use of backend development, database integration, authentication, frontend rendering, and full-stack application architecture using Express.js and PostgreSQL.

Users can register/login, track exercises and meals, monitor goals and statistics, manage workout routines, and interact with social/community features.

## Features:
* User registration and login system
* Session-based authentication
* Exercise logging (cardio and strength workouts)
* Diet and meal tracking
* Custom food entry support
* Dashboard metrics and overview statistics
* Goals and active goal tracking
* Exercise library with search/filter functionality
* Workout routines management
* Social/community features
* Profile management and editing
* Validation and error handling
* Dynamic rendering using Pug templates

## Tech Stack:
* Node.js
* Express.js
* PostgreSQL
* Pug
* JavaScript
* CSS

## Database Concepts:
* SQL operations: INSERT, UPDATE, DELETE, SELECT
* Relational database structure
* Aggregation queries for dashboard metrics
* User-specific data retrieval
* Authentication and session handling
* Data persistence using PostgreSQL
* Dynamic server-side rendering with database data

## Project Structure:
<p align="center">
  <code>app.js - Main Express application</code> <code>routes/ - Backend Express routes</code>
  <code>views/ - Pug frontend templates</code> <code>public/ - CSS, JavaScript, assets</code> 
  <code>model/ - Database connection logic</code> <code>modules/ - Utility modules (e.g. password hashing)</code>
  <code>FullSchema.sql - PostgreSQL database schema</code> <code>package.json - Project dependencies and scripts</code> 
</p>

## How to Run:
Install dependencies:
npm install

### Configure database connection:
Update database credentials inside the database configuration file:
* database name
* username
* password
* host
* port
* Start the application:
* npm start
* Open in browser:
* http://localhost:3000

## Notes:
* This project was developed as part of university coursework.
* Database credentials are not included for security reasons.
* The application requires PostgreSQL with the provided schema loaded.
* Some social/community features were implemented as extension functionality.
