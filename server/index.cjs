const express = require('express');
const cors = require('cors');
const { db, initDB } = require('./db.cjs');

const app = express();
app.use(cors());
app.use(express.json());

// Initialize Database
initDB();

// Helper to query DB as Promise
const queryAll = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
};

const runQuery = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function(err) {
      if (err) reject(err);
      else resolve(this);
    });
  });
};

// 1. Fetch All Initial Data for App Context
app.get('/api/data', async (req, res) => {
  try {
    const users = await queryAll('SELECT * FROM users');
    const parties = await queryAll('SELECT * FROM parties');
    const donations = await queryAll('SELECT * FROM donations');
    const expenditures = await queryAll('SELECT * FROM expenditures');
    const reports = await queryAll('SELECT * FROM reports');
    const complaints = await queryAll('SELECT * FROM complaints');
    const alerts = await queryAll('SELECT * FROM alerts');
    const notifications = await queryAll('SELECT * FROM notifications');
    // Convert boolean read flag for notifications
    notifications.forEach(n => n.read = n.read === 1);
    
    const receipts = await queryAll('SELECT * FROM receipts');

    res.json({ users, parties, donations, expenditures, reports, complaints, alerts, notifications, receipts });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 2. Auth - Register
app.post('/api/auth/register', async (req, res) => {
  const { id, name, email, password, role, status, partyID, officerID, department, partyName, registrationID } = req.body;
  try {
    await runQuery('INSERT INTO users VALUES (?,?,?,?,?,?,?,?,?)', [id, name, email, password, role, status, partyID, officerID, department]);
    if (role === 'party' && partyID) {
      await runQuery('INSERT INTO parties VALUES (?,?,?,?)', [partyID, partyName, registrationID, id]);
    }
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Donations
app.post('/api/donations', async (req, res) => {
  const { donation, receipt, alert, notification } = req.body;
  try {
    await runQuery('INSERT INTO donations VALUES (?,?,?,?,?,?,?,?)', 
      [donation.donationID, donation.donorID, donation.partyID, donation.amount, donation.paymentMethod, donation.transactionReferenceID, donation.date, donation.status]);
    
    await runQuery('INSERT INTO receipts VALUES (?,?,?,?,?,?)', 
      [receipt.receiptID, receipt.donationID, receipt.issuedAt, receipt.donorName, receipt.partyName, receipt.amount]);
    
    if (alert) {
      await runQuery('INSERT INTO alerts VALUES (?,?,?,?,?,?)',
        [alert.alertID, alert.donationID, alert.severity, alert.reason, alert.detectedAt, alert.resolutionStatus]);
    }

    if (notification) {
      await runQuery('INSERT INTO notifications VALUES (?,?,?,?,?,?,?)',
        [notification.notificationID, notification.recipientUserID, notification.channel, notification.message, notification.type, notification.createdAt, 0]);
    }

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4. Expenditures
app.post('/api/expenditures', async (req, res) => {
  const e = req.body;
  try {
    await runQuery('INSERT INTO expenditures VALUES (?,?,?,?,?,?)',
      [e.expenditureID, e.partyID, e.amount, e.description, e.supportingDocumentURL, e.entryDate]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 5. Reports
app.post('/api/reports', async (req, res) => {
  const { report, notifications } = req.body;
  try {
    await runQuery('INSERT INTO reports VALUES (?,?,?,?,?,?)',
      [report.reportID, report.partyID, report.reportingPeriod, report.submissionDate, report.status, report.ecOfficerID]);
    
    for (const n of notifications) {
      await runQuery('INSERT INTO notifications VALUES (?,?,?,?,?,?,?)',
        [n.notificationID, n.recipientUserID, n.channel, n.message, n.type, n.createdAt, 0]);
    }
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/reports/:id/status', async (req, res) => {
  const { status, ecOfficerID, notification } = req.body;
  try {
    await runQuery('UPDATE reports SET status = ?, ecOfficerID = ? WHERE reportID = ?', [status, ecOfficerID, req.params.id]);
    if (notification) {
      await runQuery('INSERT INTO notifications VALUES (?,?,?,?,?,?,?)',
        [notification.notificationID, notification.recipientUserID, notification.channel, notification.message, notification.type, notification.createdAt, 0]);
    }
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 6. Complaints
app.put('/api/complaints/:id/status', async (req, res) => {
  try {
    await runQuery('UPDATE complaints SET status = ? WHERE complaintID = ?', [req.body.status, req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/complaints', async (req, res) => {
  const c = req.body;
  try {
    await runQuery('INSERT INTO complaints VALUES (?,?,?,?,?,?)',
      [c.complaintID, c.submittedBy, c.partyID, c.description, c.status, c.submittedAt]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 7. Alerts
app.put('/api/alerts/:id/status', async (req, res) => {
  try {
    await runQuery('UPDATE alerts SET resolutionStatus = ? WHERE alertID = ?', [req.body.status, req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 8. Notifications
app.put('/api/notifications/:id/read', async (req, res) => {
  try {
    await runQuery('UPDATE notifications SET read = 1 WHERE notificationID = ?', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
