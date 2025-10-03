import connectDB from '../../../lib/mongodb';
import Student from '../../../lib/models/student';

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

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { period } = req.query;
  
  console.log('📊 Records API called with period:', period);

  try {
    await connectDB();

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

    console.log('📅 Searching for records from:', startDate.toISOString(), 'to:', now.toISOString());

    const students = await Student.find({
      "lateLogs.date": {
        $gte: startDate,
        $lte: now
      }
    }).select("rollNo name year lateDays lateLogs fines status gracePeriodUsed limitExceeded isInGracePeriod");

    console.log('👥 Found', students.length, 'students with late logs in period');

    const studentsWithFilteredLogs = students.map(student => ({
      ...student._doc,
      lateLogs: student.lateLogs.filter(log => 
        log.date >= startDate && log.date <= now
      ),
      lateCountInPeriod: student.lateLogs.filter(log => 
        log.date >= startDate && log.date <= now
      ).length
    })).filter(student => student.lateCountInPeriod > 0);

    console.log('📈 Filtered to', studentsWithFilteredLogs.length, 'students with late records in this period');

    res.json({
      period,
      startDate,
      endDate: now,
      students: studentsWithFilteredLogs
    });
  } catch (err) {
    console.error('❌ Records API Error:', err);
    return res.status(500).json({ 
      error: "Failed to fetch records",
      details: err.message 
    });
  }
}