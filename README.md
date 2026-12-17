# SPPU SmartPrep AI

**AI-powered exam preparation platform for Savitribai Phule Pune University engineering students.**

SPPU SmartPrep AI helps students analyze previous-year questions, identify high-frequency topics, generate structured 8-mark answers, practice mock tests, explore the syllabus, and manage their exam preparation in one place.

![Home](frontend/public/images/home.png)

## Demo

[![Watch the SmartPrep AI demo](frontend/public/images/Dashboard.png)](frontend/public/SmartPrep_AI.mp4)

> Click the image to watch the complete product walkthrough.

## Key Features

- **PYQ Intelligence:** Analyze 2022–2025 question papers and identify recurring topics.
- **AI Notes:** Generate structured university-style notes with diagrams, formulas, and viva questions.
- **AI Exam Tutor:** Ask subject doubts and receive syllabus-grounded answers and explanations.
- **Mock Tests:** Practice timed SPPU-style objective questions.
- **Syllabus Explorer:** Browse subjects and units across multiple engineering branches.
- **Student Tools:** Calculate passing marks, estimate SGPA, manage profile, storage, sessions, and subscriptions.
- **Razorpay Billing:** Subscribe to Free, Starter, Professional, or Enterprise plans.

## Screenshots

### Core Experience

| Home | Dashboard |
|:---:|:---:|
| ![Home](frontend/public/images/home.png) | ![Dashboard](frontend/public/images/Dashboard.png) |

| PYQ Analyzer | PYQ Upload |
|:---:|:---:|
| ![PYQ Analyzer](frontend/public/images/PYQ-page.png) | ![PYQ Upload](frontend/public/images/PYQ-upload.png) |

### Study and Practice

| AI Notes Generator | Mock Test |
|:---:|:---:|
| ![AI Notes Generator](frontend/public/images/notes-generator.png) | ![Mock Test](frontend/public/images/mock-test.png) |

| AI Exam Tutor | Tutor Diagram |
|:---:|:---:|
| ![AI Exam Tutor](frontend/public/images/ai-tutor.png) | ![Tutor Diagram](frontend/public/images/ai-tutor2.png) |

| Syllabus Explorer |
|:---:|
| ![Syllabus Explorer](frontend/public/images/syllabus_courses.png) |

### Authentication and Account

| Login | Registration |
|:---:|:---:|
| ![Login](frontend/public/images/Login.png) | ![Registration](frontend/public/images/register.png) |

| Account Section | Subscription Billing |
|:---:|:---:|
| ![Account Section](frontend/public/images/accound-section.png) | ![Subscription Billing](frontend/public/images/billing.png) |

| UPI Payment | Development Team |
|:---:|:---:|
| ![UPI Payment](frontend/public/images/scanner.png) | ![Development Team](frontend/public/images/team.png) |

## Technology Stack

**Frontend:** React 19, TypeScript, Vite, Tailwind CSS, React Router, Recharts  
**Backend:** Node.js, Express, TypeScript, Zod  
**Database and Cache:** MongoDB, Redis  
**AI:** Google Gemini, retrieval-augmented generation, semantic caching  
**Payments:** Razorpay  
**Authentication:** JWT and bcrypt  
**Testing:** Vitest and Supertest  
**Deployment:** Docker and Docker Compose

## Architecture

```text
React Frontend
      |
      v
Express REST API
      |
      +--> MongoDB (users and application data)
      +--> Redis (cache, rate limiting, quotas)
      +--> Gemini AI (notes and exam tutor)
      +--> Razorpay (subscriptions)
```

## Getting Started

### Requirements

- Node.js 20+
- npm
- MongoDB
- Redis
- Google Gemini API key
- Razorpay test credentials

### Installation

```bash
git clone https://github.com/Yugtupe07/SPPU-SmartPre-AI.git
cd SPPU-SmartPre-AI

cd backend
cp .env.example .env
npm install
npm run dev
```

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

The frontend runs at `http://localhost:5173`.

### Docker

```bash
docker compose up -d
```

| Service | URL |
|---|---|
| Frontend | `http://localhost:5173` |
| Backend | `http://localhost:5000` |
| API Health | `http://localhost:5000/api/health` |
| MongoDB | `localhost:27017` |
| Redis | `localhost:6379` |

Stop the containers:

```bash
docker compose down
```

## Configuration

Copy `backend/.env.example` to `backend/.env` and configure the database, Redis, JWT, Gemini, CORS, and Razorpay values.

Important variables include:

```env
MONGO_URI=
JWT_SECRET=
REDIS_ENABLED=true
REDIS_HOST=127.0.0.1
REDIS_PORT=6379
GEMINI_API_KEY=
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
```

## Testing

```bash
cd backend
npm test
npm run type-check

cd ../frontend
npm run type-check
npm run build
```

## Team

| Name | Role |
|---|---|
| [Varad Gaikwad](https://github.com/Code-With-Varad) | Full-Stack Developer |
| [Jayesh Gujar](https://github.com/JayeshGujar327) | Full-Stack Developer |
| [Jay Avgune](https://github.com/jayavgune18) | AI Engineer |
| Vedant Gaikwad | Generative AI Engineer |

## License

ISC
