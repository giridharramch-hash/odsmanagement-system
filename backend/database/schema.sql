CREATE TABLE IF NOT EXISTS students (
  id INTEGER PRIMARY KEY, registrationNumber TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name TEXT NOT NULL, course TEXT NOT NULL, department TEXT NOT NULL,
  academicYear TEXT NOT NULL CHECK (academicYear IN ('2nd Year','3rd Year','4th Year')),
  passwordHash TEXT NOT NULL, qrId TEXT NOT NULL UNIQUE,
  shareProfile INTEGER NOT NULL DEFAULT 0 CHECK (shareProfile IN (0,1)),
  priorOdsHours INTEGER NOT NULL DEFAULT 0 CHECK (priorOdsHours BETWEEN 0 AND 41),
  createdAt TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS admins (
  id INTEGER PRIMARY KEY, username TEXT NOT NULL UNIQUE COLLATE NOCASE,
  passwordHash TEXT NOT NULL, createdAt TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  tokenHash TEXT PRIMARY KEY, role TEXT NOT NULL CHECK (role IN ('student','admin')),
  accountId INTEGER NOT NULL, expiresAt INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expiresAt);
CREATE TABLE IF NOT EXISTS applications (
  _id TEXT PRIMARY KEY, applicationId TEXT NOT NULL UNIQUE, requestHash TEXT NOT NULL UNIQUE,
  studentId INTEGER NOT NULL REFERENCES students(id),
  registrationNumber TEXT NOT NULL, academicYear TEXT NOT NULL, firstName TEXT NOT NULL,
  odsUsed INTEGER NOT NULL CHECK(odsUsed BETWEEN 0 AND 41),
  attendancePercentage REAL NOT NULL CHECK(attendancePercentage > 80 AND attendancePercentage <= 100),
  certificate BLOB NOT NULL, certificateFormat TEXT NOT NULL CHECK(certificateFormat IN ('png','jpg')),
  reason TEXT NOT NULL, odsRequired INTEGER NOT NULL CHECK(odsRequired BETWEEN 1 AND 41),
  fromDate TEXT NOT NULL, toDate TEXT NOT NULL CHECK(toDate >= fromDate),
  applicationStatus TEXT NOT NULL DEFAULT 'PENDING' CHECK(applicationStatus IN ('PENDING','APPROVED','REJECTED')),
  rejectionReason TEXT NOT NULL DEFAULT '', submittedAt TEXT NOT NULL, reviewedAt TEXT, reviewedBy TEXT
);
CREATE INDEX IF NOT EXISTS applications_student ON applications(studentId,applicationStatus);
CREATE INDEX IF NOT EXISTS applications_status ON applications(applicationStatus,submittedAt);
CREATE INDEX IF NOT EXISTS applications_submitted ON applications(submittedAt);
PRAGMA user_version = 1;
