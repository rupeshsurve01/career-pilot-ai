<div align="center">

# ✈️ CareerPilot-AI

### Premium AI-Powered Career Assistant for Job Seekers

<p align="center">
AI-driven platform for Resume Optimization, ATS Analysis, Interview Preparation, Skill Gap Detection, and Career Roadmap Planning.
</p>

<br>

![License](https://img.shields.io/badge/License-MIT-blue)
![React](https://img.shields.io/badge/Frontend-React-blue)
![Node](https://img.shields.io/badge/Backend-Node.js-green)
![MongoDB](https://img.shields.io/badge/Database-MongoDB-brightgreen)
![AI](https://img.shields.io/badge/AI-Google_Gemini-orange)

<br><br>

### 🌐 Live Demo

https://carrierpilot-ai.netlify.app/

</div>

---

# 📌 Overview

CareerPilot-AI is an intelligent career assistant designed to help job seekers prepare smarter and faster.

Instead of manually analyzing resumes, job descriptions, and interview preparation strategies, CareerPilot-AI uses AI to automate the entire workflow and provide actionable insights.

---

# ✨ Features

| Feature                   | Description                                |
| ------------------------- | ------------------------------------------ |
| 📝 Resume Optimization    | Improve resume quality & ATS score         |
| 🎯 Interview Intelligence | Generate role-specific interview questions |
| 📊 Skill Gap Analysis     | Detect missing skills                      |
| 📅 7-Day Flight Plan      | Personalized roadmap                       |
| 📄 PDF Generation         | Export professional resumes                |

---

# 🏗️ Architecture

```id="7luj3s"
User → Frontend (React)
      ↓
Backend API (Node + Express)
      ↓
MongoDB Database
      ↓
Google Gemini AI
```

---

# 🛠 Tech Stack

## Frontend

* React.js
* SCSS
* Axios

## Backend

* Node.js
* Express.js

## Database

* MongoDB
* Mongoose

## AI & Tools

* Google Gemini API
* Puppeteer
* Multer
* Zod Validation

---

# 📂 Folder Structure

```id="eovc4q"
CareerPilot-AI/
│
├── Frontend/
│   ├── src/
│   └── public/
│
├── Backend/
│   ├── controllers/
│   ├── routes/
│   ├── models/
│   └── middleware/
│
└── README.md
```

---

## Running locally

Use Node.js 22.13 or newer, a MongoDB instance and a Google Gemini API key. Resume exports use Chrome through Puppeteer when available. If Chrome cannot launch or print, a simpler, searchable PDF is generated from the same tailored content. Its built-in fonts support Western European characters. Use Chrome for other scripts.

### Backend

In the `Backend` directory, run `npm ci`. If `.env` does not already exist, copy `.env.example` to `.env`. Set `MONGO_URI` and `GOOGLE_GENAI_API_KEY` on the server. You can override the model with `GEMINI_MODEL`.

Run `npm run dev` for development or `npm start` to serve the API. The default port is 3000.

### Frontend

In a second terminal, open the `Frontend` directory and run `npm ci` followed by `npm run dev`. Open http://localhost:5173. Set `VITE_API_BASE_URL` to the backend origin if you change the default http://localhost:3000.

### Report history

The dashboard opens directly. Enter a job description and either describe your experience or upload a PDF with selectable text up to 3 MB.

The browser stores a random history key in local storage and sends it in the `X-Report-History` header. The API stores the key's SHA-256 hash alongside the plan and source text in MongoDB. Report lists, details and PDF exports require the same key. Existing account records remain untouched and are excluded from browser histories.

Anyone using the same browser profile can see its plans. Clearing site data loses access without deleting the database records. If local storage is disabled, history lasts only until the page reloads. Gemini receives the submitted profile and job description for generation.

### Troubleshooting resume downloads

Check the browser console and backend terminal for `[resume]` messages. A failed request includes a request ID when the server can respond. Match it to the backend log to distinguish missing plans, AI errors and rendering problems. If your browser blocks the automatic save, use **Save PDF again** on the report.

### Deployment and checks

Deploy the backend and frontend together. Set `FRONTEND_ORIGIN` on the backend to your frontend origin, or a comma-separated list of origins. Set `VITE_API_BASE_URL` at frontend build time. On Netlify, publish `Frontend/dist` after building. The included redirect handles direct visits to report pages. Set request limits and monitor AI usage before opening the service to public traffic.

Run `npm test` in `Backend` for in-memory API tests with simulated MongoDB, Gemini and PDF export. Run `npm run lint` and `npm run build` in `Frontend`.

---

# 🚀 Future Improvements

* AI Mock Interviews
* Cover Letter Generator
* Job Recommendation Engine
* LinkedIn Optimization
* Resume Score Dashboard

---

# 👨‍💻 Author

## Rupesh Surve

MERN Stack Developer | Full Stack Developer

GitHub: https://github.com/rupeshsurve01
LinkedIn: https://www.linkedin.com/in/rupeshsurve/

---

<div align="center">

### ⭐ If you like this project, please star this repository ⭐

</div>
