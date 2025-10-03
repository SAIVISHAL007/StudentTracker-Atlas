import connectDB from '../../lib/mongodb';
import Student from '../../lib/models/student';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    await connectDB();
    
    const totalStudents = await Student.countDocuments();
    const studentsWithLateLogs = await Student.countDocuments({ 
      lateLogs: { $exists: true, $not: { $size: 0 } } 
    });
    
    // Get a sample of recent late logs
    const recentLogs = await Student.aggregate([
      { $unwind: "$lateLogs" },
      { $sort: { "lateLogs.date": -1 } },
      { $limit: 10 },
      {
        $project: {
          rollNo: 1,
          name: 1,
          logDate: "$lateLogs.date"
        }
      }
    ]);

    res.json({
      status: 'Database connection successful',
      timestamp: new Date().toISOString(),
      stats: {
        totalStudents,
        studentsWithLateLogs,
        recentLogs
      }
    });
  } catch (err) {
    console.error('❌ Test API Error:', err);
    res.status(500).json({
      error: 'Database connection failed',
      details: err.message,
      timestamp: new Date().toISOString()
    });
  }
}