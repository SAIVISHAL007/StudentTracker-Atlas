import connectDB from '../../lib/mongodb';
import Student from '../../lib/models/student';

// CORS headers
function setCorsHeaders(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
}

export default async function handler(req, res) {
  setCorsHeaders(res);
  
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const { action, period, rollNo } = req.query;

  try {
    await connectDB();

    // Handle different routing patterns
    if (action === 'records' || period) {
      return await handleRecords(req, res);
    } else if (action === 'student' || (action === 'delete-student' && rollNo)) {
      if (req.method === 'DELETE') {
        return await handleDeleteStudent(req, res);
      } else {
        return await handleStudent(req, res);
      }
    } else {
      return res.status(404).json({ error: 'Action not found' });
    }
  } catch (err) {
    console.error('❌ API Error:', err);
    return res.status(500).json({ 
      error: "Internal server error",
      details: err.message 
    });
  }
}

// Handle records by period
async function handleRecords(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { period } = req.query;
  
  console.log('📊 Records API called with period:', period);
  const now = new Date();
  let startDate;

  switch (period) {
    case "weekly":
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      break;
    case "monthly":
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      break;
    case "semester":
      const currentMonth = now.getMonth();
      if (currentMonth >= 7) {
        startDate = new Date(now.getFullYear(), 7, 1);
      } else {
        startDate = new Date(now.getFullYear(), 0, 1);
      }
      break;
    default:
      return res.status(400).json({ error: "Invalid period. Use weekly, monthly, or semester" });
  }

  const students = await Student.find({
    "lateLogs.date": {
      $gte: startDate,
      $lte: now
    }
  }).select("rollNo name year lateDays lateLogs fines status gracePeriodUsed limitExceeded isInGracePeriod");

  const studentsWithFilteredLogs = students.map(student => ({
    ...student._doc,
    lateLogs: student.lateLogs.filter(log => 
      log.date >= startDate && log.date <= now
    ),
    lateCountInPeriod: student.lateLogs.filter(log => 
      log.date >= startDate && log.date <= now
    ).length
  })).filter(student => student.lateCountInPeriod > 0);

  res.json({
    period,
    startDate,
    endDate: now,
    students: studentsWithFilteredLogs
  });
}

// Handle individual student operations
async function handleStudent(req, res) {
  const { rollNo } = req.query;

  if (req.method === 'GET') {
    const student = await Student.findOne({ rollNo }).lean();

    if (!student) {
      return res.status(404).json({ error: "Student not found" });
    }

    res.json(student);
  } else {
    return res.status(405).json({ error: 'Method not allowed' });
  }
}

// Handle delete student
async function handleDeleteStudent(req, res) {
  if (req.method !== 'DELETE') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { rollNo } = req.query;
  const deletedStudent = await Student.findOneAndDelete({ rollNo });

  if (!deletedStudent) {
    return res.status(404).json({ error: "Student not found" });
  }

  res.json({
    message: `Successfully deleted student ${deletedStudent.name} (${rollNo})`,
    deletedStudent: {
      rollNo: deletedStudent.rollNo,
      name: deletedStudent.name,
      year: deletedStudent.year
    }
  });
}