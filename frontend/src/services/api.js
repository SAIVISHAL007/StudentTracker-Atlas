import axios from "axios";

const API = axios.create({ 
  baseURL: process.env.NODE_ENV === 'production' 
    ? "/api"
    : "http://localhost:5000/api"
});

// Wrapper functions for the new consolidated API
API.markStudentLate = (data) => API.post("/students/mark-late", data);
API.getLateToday = (params) => API.get("/students/late-today", { params });
API.searchStudents = (params) => API.get("/students/search", { params });
API.getHealth = () => API.get("/students/health");
API.getSystemStats = () => API.get("/students/system-stats");
API.promoteSemester = () => API.post("/students/promote-semester");
API.resetAllData = () => API.post("/students/reset-all-data");
API.deleteAllStudents = () => API.delete("/students/delete-all-students");
API.removeLateRecord = (data) => API.delete("/students/remove-late-record", { data });
API.getRecords = (period) => API.get(`/students/manage/records?period=${period}`);
API.getStudent = (rollNo) => API.get(`/students/manage/student?rollNo=${rollNo}`);
API.deleteStudent = (rollNo) => API.delete(`/students/manage/delete-student?rollNo=${rollNo}`);

export default API;
