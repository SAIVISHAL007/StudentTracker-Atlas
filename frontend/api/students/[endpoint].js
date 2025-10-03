import connectDB from '../../lib/mongodb';
import Student from '../../lib/models/student';

// CORS headers
function setCorsHeaders(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
}

// Error handler
function handleError(err, res) {
  console.error('❌ API Error:', err);
  
  if (err.name === 'ValidationError') {
    return res.status(400).json({ 
      error: "Invalid data provided",
      details: Object.values(err.errors).map(e => e.message)
    });
  }
  
  if (err.code === 11000) {
    return res.status(409).json({ 
      error: "Duplicate entry - this data already exists"
    });
  }
  
  if (err.name === 'MongooseError' && err.message.includes('timed out')) {
    return res.status(503).json({ 
      error: "Database timeout. Please try again.",
      details: "The operation took too long to complete"
    });
  }
  
  return res.status(500).json({ 
    error: "Internal server error",
    details: err.message 
  });
}

export default async function handler(req, res) {
  setCorsHeaders(res);
  
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const { endpoint } = req.query;

  try {
    await connectDB();

    switch (endpoint) {
      case 'mark-late':
        return await handleMarkLate(req, res);
      case 'late-today':
        return await handleLateToday(req, res);
      case 'search':
        return await handleSearch(req, res);
      case 'health':
        return await handleHealth(req, res);
      case 'system-stats':
        return await handleSystemStats(req, res);
      case 'promote-semester':
        return await handlePromoteSemester(req, res);
      case 'reset-all-data':
        return await handleResetAllData(req, res);
      case 'delete-all-students':
        return await handleDeleteAllStudents(req, res);
      case 'remove-late-record':
        return await handleRemoveLateRecord(req, res);
      default:
        return res.status(404).json({ error: 'Endpoint not found' });
    }
  } catch (err) {
    return handleError(err, res);
  }
}

// Mark student late
async function handleMarkLate(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { rollNo, name, year } = req.body;

  // Validation
  if (!rollNo) {
    return res.status(400).json({ 
      error: "Roll number is required",
      required: ["rollNo"]
    });
  }
  
  if (typeof rollNo !== 'string' || rollNo.trim().length === 0) {
    return res.status(400).json({ 
      error: "Roll number must be a non-empty string" 
    });
  }
  
  if (name !== undefined && (typeof name !== 'string' || name.trim().length === 0)) {
    return res.status(400).json({ 
      error: "Name must be a non-empty string if provided" 
    });
  }
  
  if (year !== undefined && (!Number.isInteger(year) || year < 1 || year > 4)) {
    return res.status(400).json({ 
      error: "Year must be an integer between 1 and 4 if provided" 
    });
  }

  console.log(`📝 Marking student late: ${rollNo}${name ? ` - ${name}` : ''}${year ? ` (Year ${year})` : ''}`);

  // Check if student exists
  let student = await Student.findOne({ rollNo });

  if (!student) {
    // For new students, name and year are required
    if (!name || !year) {
      return res.status(400).json({ 
        error: "New student detected. Name and year are required for first-time registration.",
        required: ["name", "year"],
        rollNo: rollNo
      });
    }
    // Create new student
    student = new Student({ rollNo, name, year });
  } else {
    // For existing students, use stored data
    console.log(`✅ Found existing student: ${student.name} (Year ${student.year})`);
  }

  // Increment lateDays and add log
  student.lateDays += 1;
  student.lateLogs.push({ date: new Date() });

  const LATE_LIMIT = 10;
  const GRACE_PERIOD_DAYS = 4;
  const FINE_PER_DAY = 5;

  let statusMessage = "";
  let alertType = "success";
  
  if (student.lateDays <= LATE_LIMIT) {
    // Normal or approaching limit
    if (student.lateDays >= 8) {
      student.status = 'approaching_limit';
      statusMessage = `⚠️ Warning: ${student.name} is approaching the late limit! (${student.lateDays}/${LATE_LIMIT} days used)`;
      alertType = "warning";
    } else {
      student.status = 'normal';
      statusMessage = `✅ ${student.name} marked late! (${student.lateDays}/${LATE_LIMIT} days used)`;
    }
  } else if (student.lateDays > LATE_LIMIT && student.gracePeriodUsed < GRACE_PERIOD_DAYS) {
    if (!student.limitExceeded) {
      student.limitExceeded = true;
      student.isInGracePeriod = true;
    }
    
    student.gracePeriodUsed += 1;
    student.status = 'grace_period';
    
    const graceDaysLeft = GRACE_PERIOD_DAYS - student.gracePeriodUsed;
    
    if (graceDaysLeft > 0) {
      statusMessage = `🔶 GRACE PERIOD: ${student.name} has exceeded the ${LATE_LIMIT}-day limit! Grace period: ${student.gracePeriodUsed}/${GRACE_PERIOD_DAYS} days used. ${graceDaysLeft} grace days remaining.`;
      alertType = "warning";
    } else {
      statusMessage = `🔴 GRACE PERIOD COMPLETED: ${student.name} has used all ${GRACE_PERIOD_DAYS} grace days! From now on, ₹${FINE_PER_DAY} will be charged per late day.`;
      alertType = "error";
    }
  } else {
    student.status = 'fined';
    student.fines += FINE_PER_DAY;
    
    const totalExcessDays = student.lateDays - LATE_LIMIT - GRACE_PERIOD_DAYS;
    statusMessage = `💸 FINE APPLIED: ${student.name} charged ₹${FINE_PER_DAY}! Total fines: ₹${student.fines} (${totalExcessDays} days beyond grace period)`;
    alertType = "error";
  }

  await student.save();
  
  console.log(`✅ Successfully marked ${student.name} (${rollNo}) as late`);
  
  res.json({
    ...student._doc,
    message: statusMessage,
    alertType: alertType,
    daysRemaining: Math.max(0, LATE_LIMIT - student.lateDays),
    graceDaysRemaining: student.isInGracePeriod ? Math.max(0, GRACE_PERIOD_DAYS - student.gracePeriodUsed) : GRACE_PERIOD_DAYS
  });
}

// Get students late today
async function handleLateToday(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 50;
  const skip = (page - 1) * limit;
  
  const students = await Student.find({
    "lateLogs.date": {
      $gte: today,
      $lt: tomorrow
    }
  })
  .select("rollNo name year lateDays lateLogs status gracePeriodUsed fines limitExceeded isInGracePeriod")
  .sort({ lateDays: -1, rollNo: 1 })
  .skip(skip)
  .limit(limit)
  .lean();
  
  const totalCount = await Student.countDocuments({
    "lateLogs.date": {
      $gte: today,
      $lt: tomorrow
    }
  });
  
  const studentsWithTodayLogs = students.map(student => ({
    ...student,
    lateLogs: student.lateLogs.filter(log => 
      log.date >= today && log.date < tomorrow
    )
  }));
  
  res.json({
    date: today.toDateString(),
    count: studentsWithTodayLogs.length,
    totalCount,
    page,
    totalPages: Math.ceil(totalCount / limit),
    hasNextPage: page < Math.ceil(totalCount / limit),
    hasPrevPage: page > 1,
    students: studentsWithTodayLogs
  });
}

// Search students
async function handleSearch(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { q, year, page = 1, limit = 20 } = req.query;
  
  if (!q || q.trim().length < 2) {
    return res.status(400).json({ 
      error: "Search query must be at least 2 characters long" 
    });
  }
  
  const skip = (parseInt(page) - 1) * parseInt(limit);
  let query = {};
  
  if (q) {
    query.$or = [
      { rollNo: { $regex: q.trim(), $options: 'i' } },
      { name: { $regex: q.trim(), $options: 'i' } }
    ];
  }
  
  if (year && year !== 'all') {
    query.year = parseInt(year);
  }
  
  const students = await Student.find(query)
    .select("rollNo name year lateDays status fines limitExceeded")
    .sort({ lateDays: -1, rollNo: 1 })
    .skip(skip)
    .limit(parseInt(limit))
    .lean();
  
  const totalCount = await Student.countDocuments(query);
  
  res.json({
    query: q,
    year: year || 'all',
    page: parseInt(page),
    limit: parseInt(limit),
    totalCount,
    totalPages: Math.ceil(totalCount / parseInt(limit)),
    students
  });
}

// Health check
async function handleHealth(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const testCount = await Student.countDocuments().timeout(5000);
  
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    database: 'connected',
    totalStudents: testCount,
    message: 'Student API is running normally'
  });
}

// System stats
async function handleSystemStats(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const totalStudents = await Student.countDocuments();
  const studentsWithLateRecords = await Student.countDocuments({ lateDays: { $gt: 0 } });
  const studentsInGracePeriod = await Student.countDocuments({ status: 'grace_period' });
  const studentsBeingFined = await Student.countDocuments({ status: 'fined' });
  const totalFinesCollected = await Student.aggregate([
    { $group: { _id: null, total: { $sum: "$fines" } } }
  ]);

  const yearDistribution = await Student.aggregate([
    { $group: { _id: "$year", count: { $sum: 1 } } },
    { $sort: { _id: 1 } }
  ]);

  res.json({
    totalStudents,
    studentsWithLateRecords,
    studentsInGracePeriod,
    studentsBeingFined,
    totalFinesCollected: totalFinesCollected[0]?.total || 0,
    yearDistribution
  });
}

// Promote semester
async function handlePromoteSemester(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const studentCount = await Student.countDocuments();
  
  if (studentCount === 0) {
    return res.status(404).json({ 
      error: "No students found to promote",
      studentsPromoted: 0 
    });
  }

  const result = await Student.updateMany(
    {},
    {
      $inc: { semester: 1 },
      $set: { 
        lateDays: 0,
        fines: 0,
        limitExceeded: false,
        gracePeriodUsed: 0,
        isInGracePeriod: false,
        status: 'normal',
        lateLogs: []
      }
    }
  );

  res.json({
    message: `Successfully promoted ${result.modifiedCount} students to next semester!`,
    studentsPromoted: result.modifiedCount,
    totalStudents: studentCount
  });
}

// Reset all data
async function handleResetAllData(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const studentCount = await Student.countDocuments();
  
  if (studentCount === 0) {
    return res.status(404).json({ 
      error: "No students found to reset",
      studentsReset: 0 
    });
  }

  const result = await Student.updateMany(
    {},
    {
      $set: {
        lateDays: 0,
        fines: 0,
        limitExceeded: false,
        gracePeriodUsed: 0,
        isInGracePeriod: false,
        status: 'normal',
        lateLogs: []
      }
    }
  );

  res.json({
    message: `Successfully reset data for ${result.modifiedCount} students!`,
    studentsReset: result.modifiedCount,
    totalStudents: studentCount
  });
}

// Delete all students
async function handleDeleteAllStudents(req, res) {
  if (req.method !== 'DELETE') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const result = await Student.deleteMany({});

  res.json({
    message: `Successfully deleted ${result.deletedCount} students from database!`,
    studentsDeleted: result.deletedCount
  });
}

// Remove late record
async function handleRemoveLateRecord(req, res) {
  if (req.method !== 'DELETE') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { rollNo, date, reason, authorizedBy } = req.body;

  if (!rollNo || !date || !reason || !authorizedBy) {
    return res.status(400).json({ 
      error: "Missing required fields",
      required: ["rollNo", "date", "reason", "authorizedBy"]
    });
  }

  const student = await Student.findOne({ rollNo });
  if (!student) {
    return res.status(404).json({ 
      error: "Student not found",
      rollNo: rollNo 
    });
  }

  const targetDate = new Date(date);
  const startOfDay = new Date(targetDate);
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(targetDate);
  endOfDay.setHours(23, 59, 59, 999);

  const matchingLogs = student.lateLogs.filter(log => {
    const logDate = new Date(log.date);
    return logDate >= startOfDay && logDate <= endOfDay;
  });

  if (matchingLogs.length === 0) {
    return res.status(404).json({ 
      error: "No late record found for the specified date",
      rollNo: rollNo,
      date: targetDate.toDateString()
    });
  }

  const originalLateDays = student.lateDays;
  const originalFines = student.fines;
  const originalStatus = student.status;

  // Remove the late logs for that date
  student.lateLogs = student.lateLogs.filter(log => {
    const logDate = new Date(log.date);
    return !(logDate >= startOfDay && logDate <= endOfDay);
  });

  // Recalculate student stats
  const newLateDays = student.lateLogs.length;
  student.lateDays = newLateDays;

  const LATE_LIMIT = 10;
  const GRACE_PERIOD_DAYS = 4;
  const FINE_PER_DAY = 5;

  student.fines = 0;
  student.gracePeriodUsed = 0;
  student.limitExceeded = false;
  student.isInGracePeriod = false;

  if (newLateDays <= LATE_LIMIT) {
    if (newLateDays >= 8) {
      student.status = 'approaching_limit';
    } else {
      student.status = 'normal';
    }
  } else if (newLateDays > LATE_LIMIT && newLateDays <= LATE_LIMIT + GRACE_PERIOD_DAYS) {
    student.limitExceeded = true;
    student.isInGracePeriod = true;
    student.gracePeriodUsed = newLateDays - LATE_LIMIT;
    student.status = 'grace_period';
  } else {
    student.limitExceeded = true;
    student.status = 'fined';
    student.gracePeriodUsed = GRACE_PERIOD_DAYS;
    const excessDays = newLateDays - LATE_LIMIT - GRACE_PERIOD_DAYS;
    student.fines = excessDays * FINE_PER_DAY;
  }

  await student.save();

  res.json({
    message: `Successfully removed ${matchingLogs.length} late record(s) for ${student.name} on ${targetDate.toDateString()}`,
    student: {
      rollNo: student.rollNo,
      name: student.name,
      lateDays: student.lateDays,
      status: student.status,
      fines: student.fines
    },
    removedRecords: {
      count: matchingLogs.length,
      date: targetDate.toDateString()
    },
    changes: {
      lateDaysChange: originalLateDays - newLateDays,
      finesChange: originalFines - student.fines,
      statusChange: originalStatus !== student.status
    },
    auditInfo: {
      reason: reason,
      authorizedBy: authorizedBy,
      timestamp: new Date().toISOString()
    }
  });
}