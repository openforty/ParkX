# 🚗 ParkX - Parking Management System

ParkX is a modern, full-stack parking management application designed to handle reservations, renewals, and violation reporting with a premium user experience.

## ✨ Features

- 🔐 **Secure Login** - 6-digit PIN authentication for residents and guests.
- 📅 **Smart Reservations** - Real-time spot allocation based on user role and duration.
- 🔄 **Easy Renewals** - One-click pass extensions with automated cost calculation.
- 📧 **Premium Notifications** - Rich HTML emails for confirmations and alerts via SendGrid.
- 📝 **Admin violations** - Structured violation reporting with automated admin alerts.
- 💰 **Dynamic Pricing** - Backend-driven pricing logic for hourly, daily, and long-term rates.

---

## 🏗️ Tech Stack

- **Frontend**: React 18, Vite, Tailwind CSS, Lucide Icons.
- **Backend**: Python 3.14 (Flask), SQLAlchemy (SQLite for local, GCP Cloud SQL for production).
- **Email**: SendGrid (GCP recommended equivalent to AWS SES).
- **Deployment**: Google Cloud Platform (Cloud Run, Firebase Hosting).

---

## 🚀 Local Development Setup

### 1. Prerequisites
- Node.js (v18+)
- Python (v3.10+)
- A SendGrid API Key (for email features)

### 2. Basic Installation
```bash
# Clone the repository
git clone <your-repo-url>
cd PARKX

# Install Frontend Dependencies
npm install

# Setup Backend Environment
pip install flask flask-cors sendgrid python-dotenv
```

### 3. Environment Configuration
Create a `.env` file in the root directory:
```env
# SendGrid Credentials
SENDGRID_API_KEY=SG.your_key_here
SENDGRID_SENDER_EMAIL=your_verified_email@gmail.com

# Admin Notifications
SES_ADMIN_EMAIL=admin@yourproject.com
```

### 4. Running the App
```bash
# Terminal 1: Start Flask API
python files/api_server.py

# Terminal 2: Start Vite Dev Server
npm run dev
```

---

## ☁️ Google Cloud Deployment Architecture

This application is designed to be hosted on Google Cloud Platform (GCP) for maximum scalability and reliability.

### 🏢 1. Backend: Cloud Run
Deploy the Flask API as a containerized service.
- **Why**: Serverless, scales to zero, and handles HTTPS automatically.
- **Configuration**: Use a Dockerfile to package the `files/` directory.

### 🌐 2. Frontend: Firebase Hosting
Host the built React application.
- **Why**: Fastest CDN delivery, global edge locations, and easy integration with GCP.
- **Command**: `npm run build` then `firebase deploy`.

### 🗄️ 3. Database: Cloud SQL
For production, migrate from the local `parkx.db` to a managed instance.
- **Option A (Recommended)**: Cloud SQL for PostgreSQL or MySQL.
- **Option B**: Mount a Persistent Disk to Cloud Run if using SQLite (not recommended for multi-region).

### 📧 4. Email: SendGrid 
Provisioned via the GCP Marketplace for integrated billing and performance.

---

## 📁 Project Overview

```text
PARKX/
├── src/                # React Frontend logic
├── files/              # Python Backend API
│   ├── api_server.py   # Main Flask app
│   ├── database.py     # SQLite/SQL logic
│   └── parking_calculator.py # Core business rules
├── .env                # Local secrets (never commit!)
└── README.md           # This file
```

## 📝 License
Distributed under the MIT License. See `LICENSE` for more information.

---
Made with ❤️ for high-efficiency property management.
