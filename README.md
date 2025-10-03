# 🎓 Student Tracker Atlas

A comprehensive full-stack application for tracking student attendance with advanced features including late day limits, grace periods, and fine management. **Now deployed live on Vercel with serverless architecture!**

## 🌐 Live Demo
**� [https://student-tracker-atlas-iq6gedhrr.vercel.app](https://student-tracker-atlas-iq6gedhrr.vercel.app)**

## �🚀 Features

- **📝 Student Registration & Late Marking** - Quick student enrollment and attendance tracking
- **⏰ Daily Late Reports** - View all students who were late today
- **📊 Comprehensive Analytics** - Weekly, monthly, and semester reports with detailed insights
- **🎯 Smart Limit System** - 10-day limit + 4-day grace period + ₹5 fines per day
- **⚙️ Admin Management** - Complete student management, semester promotion, and data reset
- **🎨 Professional UI** - Modern sidebar navigation with responsive design
- **☁️ Cloud Deployment** - Serverless functions on Vercel with MongoDB Atlas integration
- **🔒 Secure Architecture** - Environment variables, input validation, and CORS protection

## 🛠️ Tech Stack

### Frontend
- **React** with hooks and modern JavaScript
- **Axios** for API communication
- **CSS-in-JS** styling approach
- **Responsive design** with animations

### Backend (Serverless)
- **Vercel Serverless Functions** (Node.js runtime)
- **MongoDB Atlas** (Cloud database)
- **Mongoose ODM** for data modeling
- **CORS** enabled for cross-origin requests

### Deployment & DevOps
- **Vercel** - Frontend hosting & serverless functions
- **MongoDB Atlas** - Cloud database (Google Cloud, Asia-South1)
- **GitHub** - Version control and automated deployments
- **Environment Variables** - Secure credential management

## 📦 Installation & Setup

### Prerequisites
- Node.js 16+ installed
- MongoDB Atlas account
- Vercel CLI for deployment
- Git for version control

### Local Development Setup
```bash
# Clone the repository
git clone <your-repo-url>
cd StudentTracker-Atlas

# Frontend setup
cd frontend
npm install

# Create environment file
cp .env.example .env
# Add your MongoDB connection string to .env

# Start development server
npm run dev    # Starts on http://localhost:3000
```

### Environment Variables
Create `.env` file in the frontend directory:
```env
MONGODB_URI=mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/attendanceDB
```

### Production Deployment
```bash
# Install Vercel CLI
npm i -g vercel

# Deploy to production
vercel --prod
```

## 🔧 API Endpoints

### Core Student Operations
- `GET /api/students?endpoint=mark-late` - Mark student as late
- `GET /api/students?endpoint=late-today` - Get today's late students  
- `GET /api/students?endpoint=search` - Search students
- `GET /api/students?endpoint=health` - API health check

### Management APIs
- `GET /api/students/manage/records?period=weekly` - Get attendance records
- `POST /api/students/manage/student` - Add/Edit student
- `DELETE /api/students/manage/student` - Delete student

### Admin Operations  
- `POST /api/students?endpoint=promote-semester` - Promote all students
- `POST /api/students?endpoint=reset-all-data` - Reset late data
- `GET /api/students?endpoint=system-stats` - Get system statistics

### Database Testing
- `GET /api/test-db` - Test MongoDB connection and get stats





## 📊 Business Logic

### Late Day System
1. **Normal Period** (1-10 days) - Standard tracking
2. **Grace Period** (11-14 days) - 4 additional days without fines
3. **Fine Period** (15+ days) - ₹5 per day after grace period

### Admin Operations
- **Semester Promotion** - Increment semester, reset late data
- **Data Reset** - Clear attendance data for testing
- **Individual Management** - Delete specific students
- **System Statistics** - Real-time analytics

## 🔐 Security Features
- Input validation and sanitization
- MongoDB injection protection
- CORS configuration
- Environment variable protection

## 🚀 Deployment Architecture

### Vercel Serverless Functions
- **Function Limit Optimization** - Consolidated 15+ endpoints into 4 functions
- **Auto-scaling** - Handles traffic spikes automatically  
- **Global CDN** - Fast loading worldwide
- **HTTPS by default** - Secure connections

### Database Strategy
- **MongoDB Atlas Free Tier** - 512MB storage, shared clusters
- **Connection Pooling** - Optimized for serverless environment
- **Asia-South1 Region** - Optimized for Indian users

## 📊 Project Statistics
- **Total API Functions**: 4 (optimized for Vercel free tier)
- **Database Collections**: Students with embedded late logs
- **Frontend Components**: 8 main components with responsive design
- **Code Quality**: ESLint configured, error handling implemented

## 🔒 Security & Best Practices
- ✅ Environment variables for sensitive data
- ✅ Input validation and sanitization  
- ✅ MongoDB injection protection
- ✅ CORS properly configured
- ✅ Error handling and logging
- ✅ Git ignore for credentials

## 👨‍💻 Developer
**Chelluri Sai Vishal**
- 🎯 Built with modern React and serverless architecture
- 🏫 Optimized for educational institution use  
- 📈 Designed for scalability and maintainability
- ☁️ Deployed on Vercel with MongoDB Atlas integration

## 📝 License
This project is created for educational purposes and institutional use.

---
**Made with ❤️ for efficient student attendance management**