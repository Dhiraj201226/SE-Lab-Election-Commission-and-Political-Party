const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, 'database.db');
const db = new sqlite3.Database(dbPath);

// Seed Data
const initialUsers = [
  { id: 'u1', name: 'Rahul Sharma', email: 'donor1@test.com', password: 'password', role: 'donor', status: 'Active', partyID: null, officerID: null, department: null },
  { id: 'u2', name: 'Priya Patel', email: 'donor2@test.com', password: 'password', role: 'donor', status: 'Active', partyID: null, officerID: null, department: null },
  { id: 'u3', name: 'Amit Singh', email: 'donor3@test.com', password: 'password', role: 'donor', status: 'Active', partyID: null, officerID: null, department: null },
  { id: 'p1', name: 'NPP Finance Officer', email: 'finance@npp.org', password: 'password', role: 'party', status: 'Active', partyID: 'party1', officerID: null, department: null },
  { id: 'p2', name: 'PDF Finance Officer', email: 'finance@pdf.org', password: 'password', role: 'party', status: 'Active', partyID: 'party2', officerID: null, department: null },
  { id: 'p3', name: 'BVS Finance Officer', email: 'finance@bvs.org', password: 'password', role: 'party', status: 'Active', partyID: 'party3', officerID: null, department: null },
  { id: 'e1', name: 'Officer Gupta', email: 'ec1@gov.in', password: 'password', role: 'ec', status: 'Active', partyID: null, officerID: 'ECO-001', department: 'Audit' },
  { id: 'e2', name: 'Officer Reddy', email: 'ec2@gov.in', password: 'password', role: 'ec', status: 'Active', partyID: null, officerID: 'ECO-002', department: 'Compliance' }
];

const initialParties = [
  { partyID: 'party1', partyName: 'National Progress Party', registrationID: 'REG-1001', financeOfficerUserID: 'p1' },
  { partyID: 'party2', partyName: "People's Democratic Front", registrationID: 'REG-1002', financeOfficerUserID: 'p2' },
  { partyID: 'party3', partyName: 'Bharatiya Vikas Sangh', registrationID: 'REG-1003', financeOfficerUserID: 'p3' }
];

const initialDonations = [
  { donationID: 'd1', donorID: 'u1', partyID: 'party1', amount: 50000, paymentMethod: 'UPI', transactionReferenceID: 'TXN12345', date: '2023-01-15T10:00:00Z', status: 'Completed' },
  { donationID: 'd2', donorID: 'u2', partyID: 'party2', amount: 1500000, paymentMethod: 'NetBanking', transactionReferenceID: 'TXN12346', date: '2023-02-20T11:30:00Z', status: 'Completed' },
  { donationID: 'd3', donorID: 'u3', partyID: 'party1', amount: 100000, paymentMethod: 'Card', transactionReferenceID: 'TXN12347', date: '2023-03-05T14:15:00Z', status: 'Completed' },
  { donationID: 'd4', donorID: 'u1', partyID: 'party3', amount: 600000, paymentMethod: 'UPI', transactionReferenceID: 'TXN12348', date: '2023-04-10T09:45:00Z', status: 'Completed' }
];

const initialExpenditures = [
  { expenditureID: 'ex1', partyID: 'party1', amount: 200000, description: 'Rally setup in Delhi', supportingDocumentURL: 'receipt_delhi.pdf', entryDate: '2023-01-20T00:00:00Z' },
  { expenditureID: 'ex2', partyID: 'party2', amount: 500000, description: 'Advertising campaign', supportingDocumentURL: 'ads.pdf', entryDate: '2023-02-25T00:00:00Z' }
];

const initialReports = [
  { reportID: 'r1', partyID: 'party1', reportingPeriod: 'Q1-2023', submissionDate: '2023-04-01T00:00:00Z', status: 'Submitted', ecOfficerID: null },
  { reportID: 'r2', partyID: 'party2', reportingPeriod: 'Q1-2023', submissionDate: '2023-04-05T00:00:00Z', status: 'Verified', ecOfficerID: 'e1' },
  { reportID: 'r3', partyID: 'party3', reportingPeriod: 'Q1-2023', submissionDate: '2023-04-10T00:00:00Z', status: 'Published', ecOfficerID: 'e2' }
];

const initialComplaints = [
  { complaintID: 'c1', submittedBy: 'Anonymous', partyID: 'party1', description: 'Suspected cash distribution in ward 4', status: 'Open', submittedAt: '2023-05-01T10:00:00Z' },
  { complaintID: 'c2', submittedBy: 'Rahul Sharma', partyID: 'party2', description: 'Unaccounted campaign spending', status: 'UnderReview', submittedAt: '2023-05-02T10:00:00Z' }
];

const initialAlerts = [
  { alertID: 'a1', donationID: 'd2', severity: 'High', reason: 'Single donation > ₹10,00,000', detectedAt: '2023-02-20T11:30:05Z', resolutionStatus: 'Open' },
  { alertID: 'a2', donationID: 'd3', severity: 'Low', reason: 'Round number donation', detectedAt: '2023-03-05T14:15:05Z', resolutionStatus: 'Open' }
];

const initialNotifications = [
  { notificationID: 'n1', recipientUserID: 'u1', channel: 'InAppChannel', message: 'Your donation of ₹50,000 to National Progress Party was successful.', type: 'Info', createdAt: '2023-01-15T10:05:00Z', read: 0 },
  { notificationID: 'n2', recipientUserID: 'e1', channel: 'InAppChannel', message: 'New funding report submitted by National Progress Party.', type: 'Action', createdAt: '2023-04-01T00:05:00Z', read: 0 }
];

function initDB() {
  db.serialize(() => {
    // 1. Users Table
    db.run(`CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT,
      email TEXT UNIQUE,
      password TEXT,
      role TEXT,
      status TEXT,
      partyID TEXT,
      officerID TEXT,
      department TEXT
    )`);

    // 2. Parties Table
    db.run(`CREATE TABLE IF NOT EXISTS parties (
      partyID TEXT PRIMARY KEY,
      partyName TEXT,
      registrationID TEXT,
      financeOfficerUserID TEXT
    )`);

    // 3. Donations Table
    db.run(`CREATE TABLE IF NOT EXISTS donations (
      donationID TEXT PRIMARY KEY,
      donorID TEXT,
      partyID TEXT,
      amount REAL,
      paymentMethod TEXT,
      transactionReferenceID TEXT,
      date TEXT,
      status TEXT
    )`);

    // 4. Expenditures Table
    db.run(`CREATE TABLE IF NOT EXISTS expenditures (
      expenditureID TEXT PRIMARY KEY,
      partyID TEXT,
      amount REAL,
      description TEXT,
      supportingDocumentURL TEXT,
      entryDate TEXT
    )`);

    // 5. Reports Table
    db.run(`CREATE TABLE IF NOT EXISTS reports (
      reportID TEXT PRIMARY KEY,
      partyID TEXT,
      reportingPeriod TEXT,
      submissionDate TEXT,
      status TEXT,
      ecOfficerID TEXT
    )`);

    // 6. Complaints Table
    db.run(`CREATE TABLE IF NOT EXISTS complaints (
      complaintID TEXT PRIMARY KEY,
      submittedBy TEXT,
      partyID TEXT,
      description TEXT,
      status TEXT,
      submittedAt TEXT
    )`);

    // 7. Alerts Table
    db.run(`CREATE TABLE IF NOT EXISTS alerts (
      alertID TEXT PRIMARY KEY,
      donationID TEXT,
      severity TEXT,
      reason TEXT,
      detectedAt TEXT,
      resolutionStatus TEXT
    )`);

    // 8. Notifications Table
    db.run(`CREATE TABLE IF NOT EXISTS notifications (
      notificationID TEXT PRIMARY KEY,
      recipientUserID TEXT,
      channel TEXT,
      message TEXT,
      type TEXT,
      createdAt TEXT,
      read INTEGER
    )`);
    
    // 9. Receipts Table
    db.run(`CREATE TABLE IF NOT EXISTS receipts (
      receiptID TEXT PRIMARY KEY,
      donationID TEXT,
      issuedAt TEXT,
      donorName TEXT,
      partyName TEXT,
      amount REAL
    )`);

    // --- Seed Logic ---
    db.get('SELECT COUNT(*) AS count FROM users', (err, row) => {
      if (row && row.count === 0) {
        console.log("Seeding Database...");
        
        const insertUser = db.prepare('INSERT INTO users VALUES (?,?,?,?,?,?,?,?,?)');
        initialUsers.forEach(u => insertUser.run(u.id, u.name, u.email, u.password, u.role, u.status, u.partyID, u.officerID, u.department));
        insertUser.finalize();

        const insertParty = db.prepare('INSERT INTO parties VALUES (?,?,?,?)');
        initialParties.forEach(p => insertParty.run(p.partyID, p.partyName, p.registrationID, p.financeOfficerUserID));
        insertParty.finalize();

        const insertDonation = db.prepare('INSERT INTO donations VALUES (?,?,?,?,?,?,?,?)');
        initialDonations.forEach(d => insertDonation.run(d.donationID, d.donorID, d.partyID, d.amount, d.paymentMethod, d.transactionReferenceID, d.date, d.status));
        insertDonation.finalize();

        const insertExp = db.prepare('INSERT INTO expenditures VALUES (?,?,?,?,?,?)');
        initialExpenditures.forEach(e => insertExp.run(e.expenditureID, e.partyID, e.amount, e.description, e.supportingDocumentURL, e.entryDate));
        insertExp.finalize();

        const insertRep = db.prepare('INSERT INTO reports VALUES (?,?,?,?,?,?)');
        initialReports.forEach(r => insertRep.run(r.reportID, r.partyID, r.reportingPeriod, r.submissionDate, r.status, r.ecOfficerID));
        insertRep.finalize();

        const insertComp = db.prepare('INSERT INTO complaints VALUES (?,?,?,?,?,?)');
        initialComplaints.forEach(c => insertComp.run(c.complaintID, c.submittedBy, c.partyID, c.description, c.status, c.submittedAt));
        insertComp.finalize();

        const insertAlert = db.prepare('INSERT INTO alerts VALUES (?,?,?,?,?,?)');
        initialAlerts.forEach(a => insertAlert.run(a.alertID, a.donationID, a.severity, a.reason, a.detectedAt, a.resolutionStatus));
        insertAlert.finalize();

        const insertNotif = db.prepare('INSERT INTO notifications VALUES (?,?,?,?,?,?,?)');
        initialNotifications.forEach(n => insertNotif.run(n.notificationID, n.recipientUserID, n.channel, n.message, n.type, n.createdAt, n.read));
        insertNotif.finalize();
        
        console.log("Database seeded successfully.");
      } else {
        console.log("Database already exists. Skipping seed.");
      }
    });
  });
}

module.exports = {
  db,
  initDB
};
