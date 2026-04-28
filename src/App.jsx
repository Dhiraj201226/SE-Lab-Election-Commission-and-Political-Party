import React, { useState, useEffect, useContext, useReducer, createContext } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Link, useNavigate, useLocation } from 'react-router-dom';
import { 
  Building2, ShieldAlert, FileText, User, LogOut, Bell, 
  CreditCard, Search, Activity, DollarSign, PieChart as PieChartIcon, 
  CheckCircle, XCircle, AlertTriangle, Download, FileCheck, Eye, Upload,
  Home, Menu, X, Check, ArrowRight, Loader2
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer, 
  LineChart, Line, PieChart, Pie, Cell 
} from 'recharts';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import { useAccount } from 'wagmi';

const API_URL = 'http://localhost:3000/api';

// --- STATE MANAGEMENT ---
const AppContext = createContext();

const initialState = {
  currentUser: null,
  users: [],
  parties: [],
  donations: [],
  expenditures: [],
  reports: [],
  complaints: [],
  alerts: [],
  notifications: [],
  receipts: [],
  isLoading: true
};

function appReducer(state, action) {
  switch (action.type) {
    case 'SET_DATA':
      return { ...state, ...action.payload, isLoading: false };
    case 'LOGIN':
      return { ...state, currentUser: action.payload };
    case 'LOGOUT':
      return { ...state, currentUser: null };
    case 'REGISTER_USER':
      return { ...state, users: [...state.users, action.payload] };
    case 'ADD_PARTY':
      return { ...state, parties: [...state.parties, action.payload] };
    case 'ADD_DONATION':
      return { ...state, donations: [...state.donations, action.payload] };
    case 'ADD_RECEIPT':
      return { ...state, receipts: [...state.receipts, action.payload] };
    case 'ADD_EXPENDITURE':
      return { ...state, expenditures: [...state.expenditures, action.payload] };
    case 'ADD_REPORT':
      return { ...state, reports: [...state.reports, action.payload] };
    case 'UPDATE_REPORT_STATUS':
      return {
        ...state,
        reports: state.reports.map(r => r.reportID === action.payload.reportID ? { ...r, status: action.payload.status, ecOfficerID: action.payload.ecOfficerID } : r)
      };
    case 'ADD_COMPLAINT':
      return { ...state, complaints: [...state.complaints, action.payload] };
    case 'UPDATE_COMPLAINT_STATUS':
      return {
        ...state,
        complaints: state.complaints.map(c => c.complaintID === action.payload.complaintID ? { ...c, status: action.payload.status } : c)
      };
    case 'ADD_ALERT':
      return { ...state, alerts: [...state.alerts, action.payload] };
    case 'UPDATE_ALERT_STATUS':
      return {
        ...state,
        alerts: state.alerts.map(a => a.alertID === action.payload.alertID ? { ...a, resolutionStatus: action.payload.status } : a)
      };
    case 'ADD_NOTIFICATION':
      return { ...state, notifications: [action.payload, ...state.notifications] };
    case 'MARK_NOTIFICATION_READ':
      return {
        ...state,
        notifications: state.notifications.map(n => n.notificationID === action.payload ? { ...n, read: true } : n)
      };
    default:
      return state;
  }
}

// --- UTILS ---
const formatCurrency = (amount) => {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
};

const formatDate = (dateString) => {
  return new Date(dateString).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute:'2-digit' });
};

// Fraud Detection Engine (Rule-based)
const runFraudDetection = (donation, history) => {
  let isFraud = false;
  let alert = null;
  
  // Rule 1: Single donation > 10,00,000
  if (donation.amount > 1000000) {
    alert = {
      alertID: `a${Date.now()}`,
      donationID: donation.donationID,
      severity: 'High',
      reason: 'Single donation > ₹10,00,000',
      detectedAt: new Date().toISOString(),
      resolutionStatus: 'Open'
    };
    isFraud = true;
  }
  // Rule 3: Round number donation
  else if (donation.amount >= 100000 && donation.amount % 100000 === 0) {
    alert = {
      alertID: `a${Date.now() + 1}`,
      donationID: donation.donationID,
      severity: 'Low',
      reason: 'Round number donation (multiple of ₹1L)',
      detectedAt: new Date().toISOString(),
      resolutionStatus: 'Open'
    };
    isFraud = true;
  }
  // Rule 4: No prior history & amount > 5,00,000
  else {
    const priorDonations = history.filter(d => d.donorID === donation.donorID && d.donationID !== donation.donationID);
    if (priorDonations.length === 0 && donation.amount > 500000) {
      alert = {
        alertID: `a${Date.now() + 2}`,
        donationID: donation.donationID,
        severity: 'Medium',
        reason: 'No prior history & donation > ₹5,00,000',
        detectedAt: new Date().toISOString(),
        resolutionStatus: 'Open'
      };
      isFraud = true;
    }
  }
  
  return alert;
};

// --- COMPONENTS ---
const Badge = ({ children, color }) => {
  const colorClasses = {
    green: 'bg-green-100 text-green-800',
    red: 'bg-red-100 text-red-800',
    blue: 'bg-blue-100 text-blue-800',
    yellow: 'bg-yellow-100 text-yellow-800',
    gray: 'bg-gray-100 text-gray-800',
    teal: 'bg-teal-100 text-teal-800',
    orange: 'bg-orange-100 text-orange-800',
  };
  return (
    <span className={`px-2 py-1 rounded-full text-xs font-medium ${colorClasses[color] || colorClasses.gray}`}>
      {children}
    </span>
  );
};

const Toast = ({ message, type, onClose }) => {
  useEffect(() => {
    const timer = setTimeout(onClose, 4000);
    return () => clearTimeout(timer);
  }, [onClose]);

  const bg = type === 'success' ? 'bg-green-500' : type === 'error' ? 'bg-red-500' : 'bg-blue-500';

  return (
    <div className={`fixed bottom-4 right-4 ${bg} text-white px-4 py-3 rounded shadow-lg flex items-center gap-2 z-50 animate-bounce`}>
      {type === 'success' && <CheckCircle size={18} />}
      {type === 'error' && <XCircle size={18} />}
      <span>{message}</span>
      <button onClick={onClose} className="ml-2 hover:opacity-80"><X size={16} /></button>
    </div>
  );
};

const Navbar = () => {
  const { state, dispatch } = useContext(AppContext);
  const navigate = useNavigate();
  const [showNotifications, setShowNotifications] = useState(false);

  const handleLogout = () => {
    dispatch({ type: 'LOGOUT' });
    navigate('/');
  };

  const markAllRead = async () => {
    const unread = userNotifications.filter(n => !n.read);
    for (const n of unread) {
      await fetch(`${API_URL}/notifications/${n.notificationID}/read`, { method: 'PUT' });
      dispatch({ type: 'MARK_NOTIFICATION_READ', payload: n.notificationID });
    }
  };

  const markRead = async (id) => {
    await fetch(`${API_URL}/notifications/${id}/read`, { method: 'PUT' });
    dispatch({ type: 'MARK_NOTIFICATION_READ', payload: id });
  };

  const userNotifications = state.currentUser ? state.notifications.filter(n => n.recipientUserID === state.currentUser.id).sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt)) : [];
  const unreadCount = userNotifications.filter(n => !n.read).length;

  return (
    <nav className="bg-slate-900 text-white shadow-md sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <Building2 className="h-8 w-8 text-blue-500 mr-2" />
            <Link to="/" className="text-xl font-bold tracking-tight">PPATS</Link>
          </div>
          <div className="flex items-center space-x-4">
            {state.currentUser ? (
              <>
                <div className="relative">
                  <button onClick={() => setShowNotifications(!showNotifications)} className="p-2 rounded-full hover:bg-slate-800 relative">
                    <Bell size={20} />
                    {unreadCount > 0 && (
                      <span className="absolute top-1 right-1 bg-red-500 text-xs rounded-full h-4 w-4 flex items-center justify-center">
                        {unreadCount}
                      </span>
                    )}
                  </button>
                  {showNotifications && (
                    <div className="absolute right-0 mt-2 w-80 bg-white text-black shadow-lg rounded-md border py-2 overflow-hidden z-50">
                      <div className="px-4 py-2 border-b font-semibold flex justify-between items-center">
                        Notifications
                        <span className="text-xs text-blue-500 cursor-pointer hover:underline" onClick={markAllRead}>Mark all read</span>
                      </div>
                      <div className="max-h-64 overflow-y-auto">
                        {userNotifications.length === 0 ? (
                          <div className="px-4 py-3 text-sm text-gray-500 text-center">No notifications</div>
                        ) : (
                          userNotifications.map(n => (
                            <div key={n.notificationID} className={`px-4 py-3 hover:bg-gray-50 cursor-pointer border-b text-sm ${n.read ? 'opacity-60' : 'bg-blue-50'}`} onClick={() => markRead(n.notificationID)}>
                              <div className="font-medium">{n.message}</div>
                              <div className="text-xs text-gray-500 mt-1">{formatDate(n.createdAt)}</div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <User size={18} className="text-gray-400" />
                  <span className="text-sm font-medium">{state.currentUser.name}</span>
                  <Badge color={state.currentUser.role === 'donor' ? 'green' : state.currentUser.role === 'party' ? 'orange' : 'blue'}>
                    {state.currentUser.role.toUpperCase()}
                  </Badge>
                </div>
                <button onClick={handleLogout} className="ml-4 flex items-center gap-1 text-sm text-gray-300 hover:text-white">
                  <LogOut size={16} /> Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/public" className="text-gray-300 hover:text-white px-3 py-2 text-sm font-medium">Public Portal</Link>
                <Link to="/login" className="text-gray-300 hover:text-white px-3 py-2 text-sm font-medium">Login</Link>
                <Link to="/register" className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors">Register</Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

// --- PAGES ---

// 1. PUBLIC PAGES
const PublicHome = () => {
  const { state, dispatch } = useContext(AppContext);
  const [partySearch, setPartySearch] = useState('');
  const [toast, setToast] = useState(null);

  const publishedReports = state.reports.filter(r => r.status === 'Published');
  const partiesWithReports = state.parties.map(p => {
    const pReports = publishedReports.filter(r => r.partyID === p.partyID);
    const totalDonations = state.donations.filter(d => d.partyID === p.partyID && d.status === 'Completed').reduce((sum, d) => sum + d.amount, 0);
    return { ...p, publishedCount: pReports.length, totalDonations };
  }).filter(p => p.partyName.toLowerCase().includes(partySearch.toLowerCase()));

  const handleComplaint = async (e) => {
    e.preventDefault();
    const partyID = e.target.party.value;
    const description = e.target.description.value;
    const submittedBy = e.target.name.value || 'Anonymous';
    
    const newComplaint = {
      complaintID: `c${Date.now()}`,
      submittedBy,
      partyID,
      description,
      status: 'Open',
      submittedAt: new Date().toISOString()
    };

    try {
      await fetch(`${API_URL}/complaints`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newComplaint)
      });
      dispatch({ type: 'ADD_COMPLAINT', payload: newComplaint });
      setToast({ message: 'Complaint submitted successfully!', type: 'success' });
      e.target.reset();
    } catch (err) {
      setToast({ message: 'Error submitting complaint', type: 'error' });
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      <div className="bg-slate-900 text-white py-20 px-4 text-center">
        <h1 className="text-4xl md:text-5xl font-extrabold mb-4">Political Party Auditing & Transparency System</h1>
        <p className="text-lg md:text-xl text-blue-200 max-w-3xl mx-auto">Promoting transparent democracy through open financial records, independent auditing, and public accountability.</p>
        <div className="mt-8 flex justify-center gap-4">
          <Link to="/register" className="bg-blue-600 hover:bg-blue-500 px-6 py-3 rounded-lg font-semibold transition-colors">Make a Donation</Link>
          <a href="#parties" className="bg-slate-700 hover:bg-slate-600 px-6 py-3 rounded-lg font-semibold transition-colors">View Records</a>
        </div>
      </div>

      <div id="parties" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-slate-800">Published Party Financials</h2>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
            <input type="text" placeholder="Search parties..." className="pl-10 pr-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" value={partySearch} onChange={e => setPartySearch(e.target.value)} />
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {partiesWithReports.map(party => (
            <div key={party.partyID} className="bg-white rounded-lg shadow-sm border p-6 hover:shadow-md transition-shadow">
              <h3 className="text-xl font-bold text-slate-800 mb-2">{party.partyName}</h3>
              <p className="text-sm text-gray-500 mb-4">Reg ID: {party.registrationID}</p>
              <div className="bg-slate-50 p-4 rounded-md mb-4">
                <div className="text-sm text-gray-500 uppercase tracking-wide">Total Disclosed Donations</div>
                <div className="text-2xl font-bold text-slate-900">{formatCurrency(party.totalDonations)}</div>
              </div>
              <div className="flex justify-between items-center">
                <Badge color={party.publishedCount > 0 ? 'green' : 'gray'}>{party.publishedCount} Published Reports</Badge>
                <button className="text-blue-600 hover:text-blue-800 text-sm font-medium flex items-center gap-1" onClick={() => alert('Downloading report...')}>
                  <Download size={16} /> Reports
                </button>
              </div>
            </div>
          ))}
          {partiesWithReports.length === 0 && <div className="col-span-3 text-center text-gray-500 py-8">No parties found.</div>}
        </div>

        <div className="mt-16 bg-white p-8 rounded-xl shadow-sm border max-w-3xl mx-auto">
          <h2 className="text-2xl font-bold text-slate-800 mb-2">File a Public Complaint</h2>
          <p className="text-gray-600 mb-6">Notice any discrepancies or unauthorized spending? Report it directly to the Election Commission.</p>
          <form onSubmit={handleComplaint} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Select Party</label>
              <select name="party" className="w-full border rounded-md p-2 focus:ring-2 focus:ring-blue-500 focus:outline-none" required>
                <option value="">-- Choose Party --</option>
                {state.parties.map(p => <option key={p.partyID} value={p.partyID}>{p.partyName}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea name="description" rows={4} className="w-full border rounded-md p-2 focus:ring-2 focus:ring-blue-500 focus:outline-none" required placeholder="Describe the issue..."></textarea>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Your Name (Optional)</label>
              <input name="name" type="text" className="w-full border rounded-md p-2 focus:ring-2 focus:ring-blue-500 focus:outline-none" placeholder="Leave blank to remain anonymous" />
            </div>
            <button type="submit" className="w-full bg-slate-900 hover:bg-slate-800 text-white py-2 rounded-md font-medium transition-colors">Submit Complaint to EC</button>
          </form>
        </div>
      </div>
    </div>
  );
};

const AuthForm = ({ type }) => {
  const { state, dispatch } = useContext(AppContext);
  const navigate = useNavigate();
  const [role, setRole] = useState('donor');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  
  const [partyName, setPartyName] = useState('');
  const [regId, setRegId] = useState('');
  const [dept, setDept] = useState('');
  
  const [showOtp, setShowOtp] = useState(false);
  const [otp, setOtp] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);

    if (type === 'login') {
      const user = state.users.find(u => u.email === email && u.password === password);
      if (user) {
        if (user.role === 'ec') {
          setShowOtp(true);
        } else {
          loginUser(user);
        }
      } else {
        setError('Invalid email or password');
      }
      setIsSubmitting(false);
    } else {
      if (state.users.some(u => u.email === email)) {
        setError('Email already exists');
        setIsSubmitting(false);
        return;
      }
      
      const newUser = {
        id: `u${Date.now()}`,
        name: role === 'party' ? `${partyName} Admin` : name,
        email,
        password,
        role,
        status: 'Active',
        partyID: role === 'party' ? `party${Date.now()}` : null,
        officerID: role === 'ec' ? `ECO-${Math.floor(Math.random() * 1000)}` : null,
        department: role === 'ec' ? dept : null,
        partyName: role === 'party' ? partyName : null,
        registrationID: role === 'party' ? regId : null
      };

      try {
        await fetch(`${API_URL}/auth/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newUser)
        });
        
        dispatch({ type: 'REGISTER_USER', payload: newUser });
        if (role === 'party') {
          dispatch({ type: 'ADD_PARTY', payload: { partyID: newUser.partyID, partyName, registrationID: regId, financeOfficerUserID: newUser.id }});
        }
        
        loginUser(newUser);
      } catch (err) {
        setError('Registration failed. Please try again.');
      }
      setIsSubmitting(false);
    }
  };

  const loginUser = (user) => {
    dispatch({ type: 'LOGIN', payload: user });
    if (user.role === 'donor') navigate('/donor');
    else if (user.role === 'party') navigate('/party');
    else if (user.role === 'ec') navigate('/ec');
  };

  const verifyOtp = () => {
    if (otp === '123456') {
      const user = state.users.find(u => u.email === email);
      loginUser(user);
    } else {
      setError('Invalid OTP. Use 123456');
    }
  };

  if (showOtp) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="bg-white p-8 rounded-xl shadow-sm border w-full max-w-md text-center">
          <ShieldAlert className="mx-auto h-12 w-12 text-blue-600 mb-4" />
          <h2 className="text-2xl font-bold mb-2">Two-Factor Authentication</h2>
          <p className="text-gray-500 mb-6">Enter the 6-digit code sent to your registered device. (Hint: 123456)</p>
          {error && <div className="bg-red-50 text-red-600 p-3 rounded mb-4 text-sm">{error}</div>}
          <input type="text" maxLength={6} className="text-center tracking-widest text-2xl w-full border rounded-md p-3 mb-4 focus:ring-2 focus:ring-blue-500" value={otp} onChange={e => setOtp(e.target.value)} />
          <button onClick={verifyOtp} className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-md font-medium">Verify & Login</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
      <div className="bg-white p-8 rounded-xl shadow-sm border w-full max-w-md">
        <div className="text-center mb-8">
          <Building2 className="mx-auto h-12 w-12 text-blue-600 mb-2" />
          <h2 className="text-3xl font-bold text-slate-900">{type === 'login' ? 'Sign In' : 'Create Account'}</h2>
          <p className="text-gray-500 mt-2">PPATS Secure Access Portal</p>
        </div>

        {error && <div className="bg-red-50 text-red-600 p-3 rounded mb-4 text-sm">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          {type === 'register' && (
            <div className="flex gap-2 mb-4 bg-slate-100 p-1 rounded-lg">
              {['donor', 'party', 'ec'].map(r => (
                <button key={r} type="button" onClick={() => setRole(r)} className={`flex-1 py-1.5 text-sm font-medium rounded-md capitalize transition-colors ${role === r ? 'bg-white shadow-sm text-blue-600' : 'text-gray-500 hover:text-gray-700'}`}>
                  {r === 'ec' ? 'EC Officer' : r}
                </button>
              ))}
            </div>
          )}

          {type === 'register' && role === 'donor' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
              <input type="text" required className="w-full border rounded-md p-2 focus:ring-2 focus:ring-blue-500 focus:outline-none" value={name} onChange={e => setName(e.target.value)} />
            </div>
          )}

          {type === 'register' && role === 'party' && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Party Name</label>
                <input type="text" required className="w-full border rounded-md p-2 focus:ring-2 focus:ring-blue-500 focus:outline-none" value={partyName} onChange={e => setPartyName(e.target.value)} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Registration ID</label>
                <input type="text" required className="w-full border rounded-md p-2 focus:ring-2 focus:ring-blue-500 focus:outline-none" value={regId} onChange={e => setRegId(e.target.value)} />
              </div>
            </>
          )}

          {type === 'register' && role === 'ec' && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Officer Name</label>
                <input type="text" required className="w-full border rounded-md p-2 focus:ring-2 focus:ring-blue-500 focus:outline-none" value={name} onChange={e => setName(e.target.value)} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Department</label>
                <input type="text" required className="w-full border rounded-md p-2 focus:ring-2 focus:ring-blue-500 focus:outline-none" value={dept} onChange={e => setDept(e.target.value)} />
              </div>
            </>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
            <input type="email" required className="w-full border rounded-md p-2 focus:ring-2 focus:ring-blue-500 focus:outline-none" value={email} onChange={e => setEmail(e.target.value)} />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
            <input type="password" required className="w-full border rounded-md p-2 focus:ring-2 focus:ring-blue-500 focus:outline-none" value={password} onChange={e => setPassword(e.target.value)} />
          </div>

          <button type="submit" disabled={isSubmitting} className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white py-2 rounded-md font-medium transition-colors mt-6 flex justify-center items-center gap-2">
            {isSubmitting ? <><Loader2 className="animate-spin" size={16}/> Processing...</> : (type === 'login' ? 'Sign In' : 'Create Account')}
          </button>
        </form>

        <div className="mt-6 text-center text-sm text-gray-500">
          {type === 'login' ? (
            <>Don't have an account? <Link to="/register" className="text-blue-600 hover:underline">Register</Link></>
          ) : (
            <>Already have an account? <Link to="/login" className="text-blue-600 hover:underline">Sign In</Link></>
          )}
        </div>
        
        {type === 'login' && (
           <div className="mt-6 text-xs text-gray-400 text-center bg-gray-50 p-2 rounded border border-dashed">
             <strong>Demo Accounts (pwd: password)</strong><br/>
             donor1@test.com<br/>finance@npp.org<br/>ec1@gov.in
           </div>
        )}
      </div>
    </div>
  );
};

// 2. DONOR DASHBOARD
const DonorDashboard = () => {
  const { state, dispatch } = useContext(AppContext);
  const [activeTab, setActiveTab] = useState('donate');
  const [partyId, setPartyId] = useState('');
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [isProcessing, setIsProcessing] = useState(false);
  const [toast, setToast] = useState(null);
  
  const { isConnected } = useAccount();
 
  const myDonations = state.donations.filter(d => d.donorID === state.currentUser.id).sort((a,b) => new Date(b.date) - new Date(a.date));

  const handleDonate = async (e) => {
    e.preventDefault();
    if (!partyId || !amount || amount <= 0) return;
    
    setIsProcessing(true);
    const partyName = state.parties.find(p => p.partyID === partyId).partyName;
    
    const newDonation = {
      donationID: `d${Date.now()}`,
      donorID: state.currentUser.id,
      partyID: partyId,
      amount: Number(amount),
      paymentMethod,
      transactionReferenceID: `TXN${Math.floor(Math.random() * 10000000)}`,
      date: new Date().toISOString(),
      status: 'Completed'
    };
    
    const newReceipt = {
      receiptID: `REC-${newDonation.donationID}`,
      donationID: newDonation.donationID,
      issuedAt: new Date().toISOString(),
      donorName: state.currentUser.name,
      partyName: partyName,
      amount: newDonation.amount
    };

    const alert = runFraudDetection(newDonation, state.donations);

    const notification = {
      notificationID: `n${Date.now()}`,
      recipientUserID: state.currentUser.id,
      channel: 'InAppChannel',
      message: `Your donation of ₹${amount} to ${partyName} was successful. Receipt generated.`,
      type: 'Success',
      createdAt: new Date().toISOString(),
      read: false
    };

    try {
      await fetch(`${API_URL}/donations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ donation: newDonation, receipt: newReceipt, alert, notification })
      });

      dispatch({ type: 'ADD_DONATION', payload: newDonation });
      dispatch({ type: 'ADD_RECEIPT', payload: newReceipt });
      if(alert) dispatch({ type: 'ADD_ALERT', payload: alert });
      dispatch({ type: 'ADD_NOTIFICATION', payload: notification });

      setToast({ message: 'Donation Successful!', type: 'success' });
      setAmount('');
      setActiveTab('history');
    } catch (err) {
      setToast({ message: 'Transaction Failed.', type: 'error' });
    }
    setIsProcessing(false);
  };

  const downloadReceipt = (donationID) => {
    const r = state.receipts.find(x => x.donationID === donationID);
    if(r) alert(`Downloading PDF receipt: \nReceipt ID: ${r.receiptID}\nAmount: ${r.amount}\nParty: ${r.partyName}`);
  };

  return (
    <div className="flex h-[calc(100vh-64px)] bg-slate-50">
      {/* Sidebar */}
      <div className="w-64 bg-white border-r shadow-sm">
        <div className="p-4 border-b">
          <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wider">Donor Menu</h3>
        </div>
        <div className="p-2 space-y-1">
          <button onClick={() => setActiveTab('donate')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-md text-sm font-medium transition-colors ${activeTab === 'donate' ? 'bg-emerald-50 text-emerald-700' : 'text-gray-600 hover:bg-gray-50'}`}>
            <DollarSign size={18} /> Make Donation
          </button>
          <button onClick={() => setActiveTab('history')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-md text-sm font-medium transition-colors ${activeTab === 'history' ? 'bg-emerald-50 text-emerald-700' : 'text-gray-600 hover:bg-gray-50'}`}>
            <Activity size={18} /> Donation History
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto p-8">
        {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
        
        {activeTab === 'donate' && (
          <div className="max-w-2xl mx-auto bg-white rounded-xl shadow-sm border overflow-hidden">
            <div className="bg-emerald-600 text-white p-6">
              <h2 className="text-2xl font-bold flex items-center gap-2"><CreditCard /> Contribute to Democracy</h2>
              <p className="text-emerald-100 mt-1">Make a secure, tracked donation to a registered political party.</p>
            </div>
            <form onSubmit={handleDonate} className="p-6 space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Select Political Party</label>
                <select className="w-full border rounded-md p-3 focus:ring-2 focus:ring-emerald-500 focus:outline-none" required value={partyId} onChange={e => setPartyId(e.target.value)}>
                  <option value="">-- Choose Party --</option>
                  {state.parties.map(p => <option key={p.partyID} value={p.partyID}>{p.partyName}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Amount (INR)</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">₹</span>
                  <input type="number" min="100" required className="w-full border rounded-md pl-8 p-3 focus:ring-2 focus:ring-emerald-500 focus:outline-none" value={amount} onChange={e => setAmount(e.target.value)} />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Payment Method</label>
                <div className="flex gap-4 flex-wrap">
                  {['UPI', 'NetBanking', 'Card', 'Crypto Wallet'].map(m => (
                    <label key={m} className={`flex-1 min-w-[100px] border rounded-md p-3 flex items-center justify-center cursor-pointer transition-colors text-center ${paymentMethod === m ? 'border-emerald-500 bg-emerald-50 text-emerald-700 font-medium' : 'hover:bg-gray-50'}`}>
                      <input type="radio" name="payment" value={m} checked={paymentMethod === m} onChange={() => setPaymentMethod(m)} className="hidden" />
                      {m}
                    </label>
                  ))}
                </div>
              </div>

              {paymentMethod === 'Crypto Wallet' && (
                <div className="flex justify-center my-4">
                  <ConnectButton />
                </div>
              )}

              {paymentMethod === 'Crypto Wallet' && !isConnected ? null : (
                <button type="submit" disabled={isProcessing} className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-300 text-white py-3 rounded-md font-bold transition-colors flex justify-center items-center gap-2 mt-4">
                  {isProcessing ? <><Loader2 className="animate-spin" size={18}/> Processing...</> : 'Confirm Payment'}
                </button>
              )}
            </form>
          </div>
        )}

        {activeTab === 'history' && (
          <div className="bg-white rounded-xl shadow-sm border p-6">
            <h2 className="text-xl font-bold text-slate-800 mb-6">Your Donation History</h2>
            {myDonations.length === 0 ? (
              <div className="text-center py-12 text-gray-500">No donations found. Make your first contribution!</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-gray-600 text-sm border-b">
                      <th className="p-4 font-medium">Date</th>
                      <th className="p-4 font-medium">Txn Ref</th>
                      <th className="p-4 font-medium">Party</th>
                      <th className="p-4 font-medium">Method</th>
                      <th className="p-4 font-medium">Amount</th>
                      <th className="p-4 font-medium">Status</th>
                      <th className="p-4 font-medium">Receipt</th>
                    </tr>
                  </thead>
                  <tbody>
                    {myDonations.map(d => {
                      const party = state.parties.find(p => p.partyID === d.partyID);
                      return (
                        <tr key={d.donationID} className="border-b hover:bg-slate-50 transition-colors text-sm">
                          <td className="p-4 whitespace-nowrap">{formatDate(d.date)}</td>
                          <td className="p-4 text-gray-500 font-mono">{d.transactionReferenceID}</td>
                          <td className="p-4 font-medium text-slate-900">{party?.partyName}</td>
                          <td className="p-4">{d.paymentMethod}</td>
                          <td className="p-4 font-bold">{formatCurrency(d.amount)}</td>
                          <td className="p-4"><Badge color="green">{d.status}</Badge></td>
                          <td className="p-4">
                            <button onClick={() => downloadReceipt(d.donationID)} className="text-blue-600 hover:text-blue-800 p-1 rounded-full hover:bg-blue-50 transition-colors">
                              <Download size={18} />
                            </button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

// 3. PARTY DASHBOARD
const PartyDashboard = () => {
  const { state, dispatch } = useContext(AppContext);
  const [activeTab, setActiveTab] = useState('overview');
  const [toast, setToast] = useState(null);

  const party = state.parties.find(p => p.financeOfficerUserID === state.currentUser.id);
  const pDonations = state.donations.filter(d => d.partyID === party?.partyID);
  const pExpenditures = state.expenditures.filter(e => e.partyID === party?.partyID);
  const pReports = state.reports.filter(r => r.partyID === party?.partyID);

  const totalIncome = pDonations.reduce((sum, d) => sum + d.amount, 0);
  const totalExpense = pExpenditures.reduce((sum, e) => sum + e.amount, 0);
  const netBalance = totalIncome - totalExpense;

  const [expAmount, setExpAmount] = useState('');
  const [expDesc, setExpDesc] = useState('');
  
  const [repPeriod, setRepPeriod] = useState('Q2-2023');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!party) return <div className="p-8 text-center text-red-500">Party context not found for user.</div>;

  const handleAddExpenditure = async (e) => {
    e.preventDefault();
    if(!expAmount || !expDesc) return;
    
    const newExp = {
      expenditureID: `ex${Date.now()}`,
      partyID: party.partyID,
      amount: Number(expAmount),
      description: expDesc,
      supportingDocumentURL: 'uploaded_doc.pdf',
      entryDate: new Date().toISOString()
    };

    try {
      await fetch(`${API_URL}/expenditures`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newExp)
      });
      dispatch({ type: 'ADD_EXPENDITURE', payload: newExp });
      setToast({ message: 'Expenditure recorded successfully', type: 'success' });
      setExpAmount('');
      setExpDesc('');
    } catch (err) {
      setToast({ message: 'Failed to record expense', type: 'error' });
    }
  };

  const handleGenerateReport = async () => {
    setIsSubmitting(true);
    
    const newReport = {
      reportID: `rep-${Date.now()}`,
      partyID: party.partyID,
      reportingPeriod: repPeriod,
      submissionDate: new Date().toISOString(),
      status: 'Submitted',
      ecOfficerID: null
    };

    const notifications = state.users.filter(u => u.role === 'ec').map(ec => ({
      notificationID: `n${Date.now()}-${ec.id}`,
      recipientUserID: ec.id,
      channel: 'InAppChannel',
      message: `New funding report submitted by ${party.partyName}.`,
      type: 'Action',
      createdAt: new Date().toISOString(),
      read: false
    }));

    try {
      await fetch(`${API_URL}/reports`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ report: newReport, notifications })
      });
      
      dispatch({ type: 'ADD_REPORT', payload: newReport });
      notifications.forEach(n => dispatch({ type: 'ADD_NOTIFICATION', payload: n }));

      setToast({ message: 'Report Generated & Submitted to EC!', type: 'success' });
      setActiveTab('reports');
    } catch (err) {
      setToast({ message: 'Failed to submit report', type: 'error' });
    }
    setIsSubmitting(false);
  };

  return (
    <div className="flex h-[calc(100vh-64px)] bg-slate-50">
      <div className="w-64 bg-slate-900 text-white border-r shadow-sm">
        <div className="p-6 border-b border-slate-700">
          <h2 className="text-lg font-bold">{party.partyName}</h2>
          <p className="text-xs text-slate-400 mt-1">Finance Portal</p>
        </div>
        <div className="p-2 space-y-1 mt-2">
          {[
            { id: 'overview', icon: <PieChartIcon size={18} />, label: 'Overview' },
            { id: 'ledger', icon: <DollarSign size={18} />, label: 'Donation Ledger' },
            { id: 'expenditure', icon: <CreditCard size={18} />, label: 'Expenditures' },
            { id: 'reports', icon: <FileText size={18} />, label: 'Funding Reports' }
          ].map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`w-full flex items-center gap-3 px-4 py-3 rounded-md text-sm font-medium transition-colors ${activeTab === tab.id ? 'bg-violet-600 text-white' : 'text-slate-300 hover:bg-slate-800'}`}>
              {tab.icon} {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-auto p-8">
        {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
        
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-slate-800">Financial Overview</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white p-6 rounded-xl shadow-sm border border-l-4 border-l-green-500">
                <div className="text-sm text-gray-500 font-medium mb-1">Total Donations Received</div>
                <div className="text-3xl font-bold text-slate-900">{formatCurrency(totalIncome)}</div>
              </div>
              <div className="bg-white p-6 rounded-xl shadow-sm border border-l-4 border-l-red-500">
                <div className="text-sm text-gray-500 font-medium mb-1">Total Expenditures</div>
                <div className="text-3xl font-bold text-slate-900">{formatCurrency(totalExpense)}</div>
              </div>
              <div className="bg-white p-6 rounded-xl shadow-sm border border-l-4 border-l-blue-500">
                <div className="text-sm text-gray-500 font-medium mb-1">Net Balance</div>
                <div className="text-3xl font-bold text-slate-900">{formatCurrency(netBalance)}</div>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border p-6">
              <h3 className="text-lg font-bold mb-4">Recent Activity</h3>
              <div className="space-y-4">
                {pDonations.slice(-3).reverse().map(d => (
                  <div key={d.donationID} className="flex justify-between items-center p-3 hover:bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="bg-green-100 p-2 rounded-full text-green-600"><DollarSign size={16} /></div>
                      <div>
                        <div className="text-sm font-medium">Donation Received</div>
                        <div className="text-xs text-gray-500">{formatDate(d.date)}</div>
                      </div>
                    </div>
                    <div className="font-bold text-green-600">+{formatCurrency(d.amount)}</div>
                  </div>
                ))}
                {pExpenditures.slice(-2).reverse().map(e => (
                  <div key={e.expenditureID} className="flex justify-between items-center p-3 hover:bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="bg-red-100 p-2 rounded-full text-red-600"><CreditCard size={16} /></div>
                      <div>
                        <div className="text-sm font-medium">Expenditure: {e.description}</div>
                        <div className="text-xs text-gray-500">{formatDate(e.entryDate)}</div>
                      </div>
                    </div>
                    <div className="font-bold text-red-600">-{formatCurrency(e.amount)}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'ledger' && (
          <div className="bg-white rounded-xl shadow-sm border p-6">
            <h2 className="text-xl font-bold text-slate-800 mb-6">Donation Ledger</h2>
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-gray-600 text-sm border-b">
                  <th className="p-4 font-medium">Date</th>
                  <th className="p-4 font-medium">Txn Ref</th>
                  <th className="p-4 font-medium">Donor Name</th>
                  <th className="p-4 font-medium">Amount</th>
                  <th className="p-4 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {pDonations.sort((a,b)=>new Date(b.date)-new Date(a.date)).map(d => {
                  const donor = state.users.find(u => u.id === d.donorID);
                  return (
                    <tr key={d.donationID} className="border-b hover:bg-slate-50 text-sm">
                      <td className="p-4">{formatDate(d.date)}</td>
                      <td className="p-4 font-mono text-gray-500">{d.transactionReferenceID}</td>
                      <td className="p-4 font-medium">{donor?.name}</td>
                      <td className="p-4 font-bold text-green-600">{formatCurrency(d.amount)}</td>
                      <td className="p-4"><Badge color="green">{d.status}</Badge></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'expenditure' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-1">
              <div className="bg-white rounded-xl shadow-sm border p-6 sticky top-6">
                <h3 className="text-lg font-bold mb-4">Record Expense</h3>
                <form onSubmit={handleAddExpenditure} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Amount</label>
                    <input type="number" required className="w-full border rounded-md p-2" value={expAmount} onChange={e => setExpAmount(e.target.value)} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                    <textarea required className="w-full border rounded-md p-2" rows={3} value={expDesc} onChange={e => setExpDesc(e.target.value)}></textarea>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Invoice/Receipt</label>
                    <input type="file" className="w-full border rounded-md p-2 text-sm" />
                  </div>
                  <button type="submit" className="w-full bg-violet-600 hover:bg-violet-700 text-white py-2 rounded-md font-medium">Save Record</button>
                </form>
              </div>
            </div>
            <div className="md:col-span-2 bg-white rounded-xl shadow-sm border p-6">
              <h3 className="text-lg font-bold mb-4">Expenditure History</h3>
              <div className="space-y-4">
                {pExpenditures.map(e => (
                  <div key={e.expenditureID} className="border rounded-lg p-4 flex justify-between items-start">
                    <div>
                      <div className="font-bold text-lg">{e.description}</div>
                      <div className="text-sm text-gray-500 mt-1">Date: {formatDate(e.entryDate)}</div>
                      <a href="#" className="text-xs text-blue-600 flex items-center gap-1 mt-2 hover:underline"><FileText size={14}/> {e.supportingDocumentURL}</a>
                    </div>
                    <div className="text-xl font-bold text-red-600">{formatCurrency(e.amount)}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'reports' && (
          <div className="space-y-6">
            <div className="bg-violet-50 rounded-xl border border-violet-200 p-6 flex justify-between items-center">
              <div>
                <h2 className="text-xl font-bold text-violet-900 mb-1">Submission Due</h2>
                <p className="text-violet-700">Generate and submit your financial report for Q2-2023.</p>
              </div>
              <div className="flex items-center gap-4">
                <select className="border-violet-300 rounded-md p-2 bg-white" value={repPeriod} onChange={e => setRepPeriod(e.target.value)}>
                  <option>Q1-2023</option>
                  <option>Q2-2023</option>
                </select>
                <button onClick={handleGenerateReport} disabled={isSubmitting} className="bg-violet-600 hover:bg-violet-700 text-white px-4 py-2 rounded-md font-medium flex items-center gap-2">
                  {isSubmitting ? <Loader2 className="animate-spin" size={16}/> : <Upload size={16}/>} Generate & Submit
                </button>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border p-6">
              <h3 className="text-lg font-bold mb-4">Report Status</h3>
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-gray-600 text-sm border-b">
                    <th className="p-4 font-medium">Report ID</th>
                    <th className="p-4 font-medium">Period</th>
                    <th className="p-4 font-medium">Submission Date</th>
                    <th className="p-4 font-medium">Status</th>
                    <th className="p-4 font-medium">EC Officer</th>
                  </tr>
                </thead>
                <tbody>
                  {pReports.map(r => {
                    const officer = state.users.find(u => u.id === r.ecOfficerID);
                    return (
                      <tr key={r.reportID} className="border-b hover:bg-slate-50 text-sm">
                        <td className="p-4 font-mono text-gray-600">{r.reportID}</td>
                        <td className="p-4 font-medium">{r.reportingPeriod}</td>
                        <td className="p-4">{formatDate(r.submissionDate)}</td>
                        <td className="p-4">
                          <Badge color={r.status === 'Verified' ? 'green' : r.status === 'Published' ? 'teal' : r.status === 'Flagged' ? 'red' : 'blue'}>{r.status}</Badge>
                        </td>
                        <td className="p-4">{officer ? officer.name : 'Unassigned'}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// 4. EC OFFICER DASHBOARD
const ECDashboard = () => {
  const { state, dispatch } = useContext(AppContext);
  const [activeTab, setActiveTab] = useState('review');
  const [toast, setToast] = useState(null);

  const getPartyName = (id) => state.parties.find(p => p.partyID === id)?.partyName || 'Unknown';

  const handleUpdateReport = async (reportID, newStatus) => {
    const report = state.reports.find(r => r.reportID === reportID);
    const party = state.parties.find(p => p.partyID === report.partyID);
    
    let notification = null;
    if(party) {
      notification = {
        notificationID: `n${Date.now()}`,
        recipientUserID: party.financeOfficerUserID,
        channel: 'InAppChannel',
        message: `Your report (${report.reportingPeriod}) was marked as ${newStatus} by EC.`,
        type: 'Info',
        createdAt: new Date().toISOString(),
        read: false
      };
    }

    try {
      await fetch(`${API_URL}/reports/${reportID}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus, ecOfficerID: state.currentUser.id, notification })
      });

      dispatch({ type: 'UPDATE_REPORT_STATUS', payload: { reportID, status: newStatus, ecOfficerID: state.currentUser.id } });
      if(notification) dispatch({ type: 'ADD_NOTIFICATION', payload: notification });
      
      setToast({ message: `Report marked as ${newStatus}`, type: 'success' });
    } catch(err) {
      setToast({ message: 'Error updating report', type: 'error' });
    }
  };

  const updateAlertStatus = async (alertID, status) => {
    try {
      await fetch(`${API_URL}/alerts/${alertID}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      dispatch({ type: 'UPDATE_ALERT_STATUS', payload: { alertID, status } });
      if(status === 'Dismissed') setToast({ message: 'Alert dismissed.', type: 'success' });
      else setToast({ message: 'Alert escalated! Audit initiated.', type: 'error' });
    } catch(err) {
      setToast({ message: 'Error updating alert', type: 'error' });
    }
  };

  const updateComplaintStatus = async (complaintID, status) => {
    try {
      await fetch(`${API_URL}/complaints/${complaintID}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      dispatch({ type: 'UPDATE_COMPLAINT_STATUS', payload: { complaintID, status } });
      setToast({ message: 'Complaint status updated.', type: 'success' });
    } catch(err) {
      setToast({ message: 'Error updating complaint', type: 'error' });
    }
  };

  // Analytics Data Prep
  const partyDonations = state.parties.map(p => {
    const total = state.donations.filter(d => d.partyID === p.partyID).reduce((s,d) => s+d.amount, 0);
    return { name: p.partyName.split(' ')[0], total };
  });

  const methodCounts = state.donations.reduce((acc, d) => {
    acc[d.paymentMethod] = (acc[d.paymentMethod] || 0) + 1;
    return acc;
  }, {});
  const pieData = Object.keys(methodCounts).map(k => ({ name: k, value: methodCounts[k] }));
  const COLORS = ['#0088FE', '#00C49F', '#FFBB28'];

  return (
    <div className="flex h-[calc(100vh-64px)] bg-slate-50">
      <div className="w-64 bg-slate-800 text-white border-r shadow-sm">
        <div className="p-6 border-b border-slate-700 bg-slate-900">
          <h2 className="text-lg font-bold flex items-center gap-2"><ShieldAlert className="text-orange-400"/> EC Portal</h2>
          <p className="text-xs text-slate-400 mt-1">Audit & Compliance</p>
        </div>
        <div className="p-2 space-y-1 mt-2">
          {[
            { id: 'review', icon: <FileCheck size={18} />, label: 'Review Queue' },
            { id: 'fraud', icon: <AlertTriangle size={18} />, label: 'Fraud Detection' },
            { id: 'analytics', icon: <BarChart size={18} />, label: 'Analytics' },
            { id: 'complaints', icon: <Activity size={18} />, label: 'Public Complaints' }
          ].map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`w-full flex items-center gap-3 px-4 py-3 rounded-md text-sm font-medium transition-colors ${activeTab === tab.id ? 'bg-orange-600 text-white' : 'text-slate-300 hover:bg-slate-700'}`}>
              {tab.icon} {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-auto p-8">
        {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

        {activeTab === 'review' && (
          <div className="bg-white rounded-xl shadow-sm border p-6">
            <h2 className="text-2xl font-bold text-slate-800 mb-6">Funding Reports Review Queue</h2>
            <div className="space-y-4">
              {state.reports.map(r => (
                <div key={r.reportID} className="border rounded-lg p-5 hover:shadow-sm transition-shadow">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="text-lg font-bold">{getPartyName(r.partyID)}</h3>
                        <Badge color={r.status === 'Submitted' ? 'blue' : r.status === 'UnderReview' ? 'orange' : r.status === 'Verified' ? 'green' : r.status === 'Published' ? 'teal' : 'red'}>{r.status}</Badge>
                      </div>
                      <p className="text-sm text-gray-500">Period: {r.reportingPeriod} | Submitted: {formatDate(r.submissionDate)}</p>
                    </div>
                    <div className="text-right text-sm">
                      <div className="font-medium">Total Income Declared</div>
                      <div className="font-bold text-lg text-slate-800">{formatCurrency(state.donations.filter(d=>d.partyID===r.partyID).reduce((s,d)=>s+d.amount,0))}</div>
                    </div>
                  </div>
                  
                  <div className="bg-slate-50 p-4 rounded-md border flex justify-between items-center">
                    <span className="text-sm font-medium text-gray-600">Actions:</span>
                    <div className="flex gap-2">
                      {r.status === 'Submitted' && <button onClick={() => handleUpdateReport(r.reportID, 'UnderReview')} className="px-3 py-1.5 bg-orange-100 text-orange-700 hover:bg-orange-200 rounded text-sm font-medium">Start Review</button>}
                      {r.status === 'UnderReview' && (
                        <>
                          <button onClick={() => handleUpdateReport(r.reportID, 'Verified')} className="px-3 py-1.5 bg-green-100 text-green-700 hover:bg-green-200 rounded text-sm font-medium">Verify</button>
                          <button onClick={() => handleUpdateReport(r.reportID, 'Flagged')} className="px-3 py-1.5 bg-red-100 text-red-700 hover:bg-red-200 rounded text-sm font-medium">Flag for Audit</button>
                        </>
                      )}
                      {r.status === 'Verified' && <button onClick={() => handleUpdateReport(r.reportID, 'Published')} className="px-3 py-1.5 bg-teal-600 text-white hover:bg-teal-700 rounded text-sm font-medium">Publish to Public</button>}
                      <button className="px-3 py-1.5 bg-gray-100 text-gray-700 hover:bg-gray-200 rounded text-sm font-medium flex items-center gap-1"><Eye size={14}/> View Full</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'fraud' && (
          <div className="space-y-6">
            <div className="bg-red-50 text-red-800 p-4 rounded-xl border border-red-200 flex items-start gap-3">
              <AlertTriangle className="mt-0.5" />
              <div>
                <h3 className="font-bold text-lg">Automated Fraud Detection Active</h3>
                <p className="text-sm mt-1">The system continuously scans incoming donations against 4 strict compliance rules. Anomalies are flagged below for EC review.</p>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
              <div className="p-4 border-b bg-slate-50">
                <h3 className="font-bold text-slate-800">Suspicious Alerts Queue</h3>
              </div>
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-gray-600 text-sm border-b">
                    <th className="p-4 font-medium">Detected</th>
                    <th className="p-4 font-medium">Severity</th>
                    <th className="p-4 font-medium">Reason</th>
                    <th className="p-4 font-medium">Party</th>
                    <th className="p-4 font-medium">Amount</th>
                    <th className="p-4 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {state.alerts.filter(a => a.resolutionStatus === 'Open').map(a => {
                    const d = state.donations.find(don => don.donationID === a.donationID);
                    return (
                      <tr key={a.alertID} className="border-b text-sm bg-white hover:bg-slate-50">
                        <td className="p-4 whitespace-nowrap">{formatDate(a.detectedAt)}</td>
                        <td className="p-4"><Badge color={a.severity === 'High' ? 'red' : a.severity === 'Medium' ? 'orange' : 'yellow'}>{a.severity}</Badge></td>
                        <td className="p-4 text-red-600 font-medium">{a.reason}</td>
                        <td className="p-4 font-medium">{getPartyName(d?.partyID)}</td>
                        <td className="p-4 font-bold">{d ? formatCurrency(d.amount) : '-'}</td>
                        <td className="p-4 flex gap-2">
                          <button onClick={() => updateAlertStatus(a.alertID, 'Dismissed')} className="p-1.5 text-gray-500 hover:bg-gray-100 rounded" title="Dismiss"><Check size={16}/></button>
                          <button onClick={() => updateAlertStatus(a.alertID, 'Escalated')} className="p-1.5 text-red-600 hover:bg-red-50 rounded" title="Escalate & Audit"><ArrowRight size={16}/></button>
                        </td>
                      </tr>
                    )
                  })}
                  {state.alerts.filter(a => a.resolutionStatus === 'Open').length === 0 && (
                    <tr><td colSpan={6} className="p-8 text-center text-gray-500">No open alerts. System is clean.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'analytics' && (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-slate-800">System Analytics</h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white p-6 rounded-xl shadow-sm border">
                <h3 className="font-bold text-slate-700 mb-4 text-center">Total Donations per Party</h3>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={partyDonations}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis tickFormatter={(value) => `₹${value/100000}L`} />
                      <RechartsTooltip formatter={(value) => formatCurrency(value)} />
                      <Bar dataKey="total" fill="#3b82f6" radius={[4,4,0,0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <div className="bg-white p-6 rounded-xl shadow-sm border">
                <h3 className="font-bold text-slate-700 mb-4 text-center">Payment Methods Distribution</h3>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={pieData} cx="50%" cy="50%" outerRadius={100} fill="#8884d8" dataKey="value" label={({name, percent}) => `${name} ${(percent * 100).toFixed(0)}%`}>
                        {pieData.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                      </Pie>
                      <RechartsTooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'complaints' && (
          <div className="bg-white rounded-xl shadow-sm border p-6">
            <h2 className="text-xl font-bold text-slate-800 mb-6">Public Complaints Inbox</h2>
            <div className="space-y-4">
              {state.complaints.map(c => (
                <div key={c.complaintID} className="border rounded-lg p-4 bg-slate-50">
                  <div className="flex justify-between items-start mb-2">
                    <div className="font-bold text-slate-800">Against: {getPartyName(c.partyID)}</div>
                    <Badge color={c.status === 'Open' ? 'red' : 'blue'}>{c.status}</Badge>
                  </div>
                  <p className="text-gray-700 mb-3">{c.description}</p>
                  <div className="flex justify-between items-center text-xs text-gray-500">
                    <span>Submitted By: {c.submittedBy} | {formatDate(c.submittedAt)}</span>
                    {c.status === 'Open' && (
                      <button onClick={() => updateComplaintStatus(c.complaintID, 'UnderReview')} className="text-blue-600 hover:underline font-medium">Mark Under Review</button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// --- ROUTING WRAPPERS ---
const ProtectedRoute = ({ role, children }) => {
  const { state } = useContext(AppContext);
  if (!state.currentUser) return <Navigate to="/login" replace />;
  if (state.currentUser.role !== role) return <Navigate to="/" replace />;
  return children;
};

// --- MAIN APP COMPONENT ---
export default function App() {
  const [state, dispatch] = useReducer(appReducer, initialState);

  useEffect(() => {
    // Fetch initial data from Express backend
    fetch(`${API_URL}/data`)
      .then(res => res.json())
      .then(data => {
        dispatch({ type: 'SET_DATA', payload: data });
      })
      .catch(err => console.error("Error fetching data:", err));
  }, []);

  if (state.isLoading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-slate-50 text-slate-500 flex-col gap-4">
        <Loader2 className="animate-spin h-10 w-10 text-blue-500" />
        <p className="font-medium text-lg">Connecting to Secure Database...</p>
      </div>
    );
  }

  return (
    <AppContext.Provider value={{ state, dispatch }}>
      <BrowserRouter>
        <div className="flex flex-col min-h-screen">
          <Navbar />
          <div className="flex-1">
            <Routes>
              <Route path="/" element={<Navigate to="/public" />} />
              <Route path="/public" element={<PublicHome />} />
              <Route path="/login" element={<AuthForm type="login" />} />
              <Route path="/register" element={<AuthForm type="register" />} />
              
              <Route path="/donor/*" element={<ProtectedRoute role="donor"><DonorDashboard /></ProtectedRoute>} />
              <Route path="/party/*" element={<ProtectedRoute role="party"><PartyDashboard /></ProtectedRoute>} />
              <Route path="/ec/*" element={<ProtectedRoute role="ec"><ECDashboard /></ProtectedRoute>} />
              
              <Route path="*" element={<div className="p-20 text-center text-2xl">404 - Page Not Found</div>} />
            </Routes>
          </div>
        </div>
      </BrowserRouter>
    </AppContext.Provider>
  );
}
