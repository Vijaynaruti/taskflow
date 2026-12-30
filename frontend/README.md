# TaskFlow – Task Management System (MERN Stack)

A full-stack Kanban-style task management application built with **MongoDB Atlas**, **Express.js**, **React.js**, and **Node.js**.

## Features
- Full CRUD operations (Create, Read, Update, Delete tasks)
- Task fields: Title, Description, Status (`Pending`, `In Progress`, `Completed`), Due Date, Created Date
- Live search across title and description
- Status filtering via tabs and sidebar
- Real-time dashboard statistics (Total, Pending, In Progress, Completed)
- Frontend and backend validation with centralized error handling
- Responsive Kanban board layout

## Installation & Setup

### 1. Backend
```bash
cd backend
npm install
cp .env.example .env
# Add your MongoDB Atlas connection string to MONGO_URI in .env
npm run dev