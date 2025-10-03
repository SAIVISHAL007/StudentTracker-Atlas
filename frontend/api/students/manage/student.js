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

  const { rollNo } = req.query;

  try {
    await connectDB();

    if (req.method === 'GET') {
      const student = await Student.findOne({ rollNo }).lean();

      if (!student) {
        return res.status(404).json({ error: "Student not found" });
      }

      res.json(student);
    } else if (req.method === 'DELETE') {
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
    } else {
      return res.status(405).json({ error: 'Method not allowed' });
    }
  } catch (err) {
    console.error('❌ Student API Error:', err);
    return res.status(500).json({ 
      error: "Failed to process student request",
      details: err.message 
    });
  }
}