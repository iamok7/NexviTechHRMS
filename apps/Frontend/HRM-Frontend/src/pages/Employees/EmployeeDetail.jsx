// src/pages/Employees/EmployeeDetail.jsx
import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useSelector } from "react-redux";
import {
  FiArrowLeft, FiEdit, FiMail, FiPhone, FiCalendar, FiMapPin,
  FiBriefcase, FiUsers, FiCreditCard, FiHome, FiCheckCircle,
  FiHash, FiAward, FiClock, FiFileText, FiArrowRight, FiActivity,
  FiBarChart2, FiUser, FiAlertCircle, FiDownload
} from "react-icons/fi";

import AttendanceCalendar from "../../Components/profile/AttendanceCalendar";
import Api from "../../Api";
import EmployeeForm from "./EmployeeForm";

const EmployeeDetail = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const user = useSelector((state) => state.user);
  const userRoles = user?.roles || [];

  const [employee, setEmployee] = useState(null);
  const [loading, setLoading] = useState(true);
  const [openForm, setOpenForm] = useState(false);

  const [activeTab, setActiveTab] = useState("overview");

  useEffect(() => {
    fetchEmployeeDetails();
  }, [id]);

  const fetchEmployeeDetails = async () => {
    try {
      setLoading(true);
      const response = await Api.get(`/api/v1/employees/${id}`);
      if (response.data.success) {
        setEmployee(response.data.data);
      }
    } catch (error) {
      console.error("Error fetching details:", error);
    } finally {
      setLoading(false);
    }
  };

  // --- Calculations ---
  const getTenure = (dateString) => {
    if (!dateString) return "N/A";
    const start = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now - start);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    const years = Math.floor(diffDays / 365);
    const months = Math.floor((diffDays % 365) / 30);
    if (years > 0) return `${years} Yr ${months} Mo`;
    return `${months} Mo ${diffDays % 30} Days`;
  };

  if (loading) return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center">
      <div className="relative">
        <div className="w-16 h-16 border-4 border-indigo-100 border-t-indigo-500 rounded-full animate-spin"></div>
        <div className="absolute inset-0 flex items-center justify-center font-bold text-indigo-500 text-xs">HR</div>
      </div>
    </div>
  );

  if (!employee) return null;

  const isActive = employee.status === "active";

  // --- TABS CONFIG ---
  const tabs = [
    { id: "overview", label: "Overview", icon: FiActivity },
    { id: "personal", label: "Personal Info", icon: FiUser },
    { id: "biometric", label: "Biometric Details", icon: FiUser }, // Reusing FiUser or FiSmile
    { id: "work", label: "Work Profile", icon: FiBriefcase },
    { id: "documents", label: "Documents", icon: FiFileText },
  ];

  // --- TAB RENDERERS ---

  const renderOverview = () => (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-in fade-in zoom-in duration-300">

      {/* 1. Manager Card */}
      <div className="col-span-1 bg-white/60 backdrop-blur-2xl border border-white/60 p-6 rounded-[32px] shadow-sm flex flex-col justify-between group hover:shadow-indigo-100/50 transition-all">
        <div className="flex justify-between items-start mb-4">
          <div className="p-3 bg-violet-50 text-violet-600 rounded-2xl">
            <FiUsers size={24} />
          </div>
          <span className="px-3 py-1 bg-violet-100/50 text-violet-600 text-[10px] font-bold uppercase tracking-wider rounded-full">Reporting To</span>
        </div>
        <div>
          <h4 className="text-xl font-black text-slate-800 truncate" title={employee.manager_name}>{employee.manager_name || "Admin"}</h4>
          <p className="text-slate-400 font-bold text-sm">Direct Supervisor</p>
        </div>
      </div>

      {/* 2. Key Details (Location & Bank) */}
      <div className="col-span-1 md:col-span-2 bg-white/60 backdrop-blur-2xl border border-white/60 p-6 rounded-[32px] shadow-sm flex flex-col md:flex-row gap-6">
        <div className="flex-1 flex gap-4 items-start">
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl flex-shrink-0"><FiMapPin size={24} /></div>
          <div className="min-w-0">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Current Location</p>
            <p className="font-bold text-slate-700 leading-tight break-words">{employee.address || "No address provided"}</p>
          </div>
        </div>
        <div className="w-px bg-white/50 hidden md:block"></div>
        <div className="flex-1 flex gap-4 items-start">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl flex-shrink-0"><FiCreditCard size={24} /></div>
          <div className="min-w-0">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Salary Account</p>
            <p className="font-bold text-slate-700 leading-tight truncate">
              {employee.bank_name ? `${employee.bank_name}` : "Bank Not Linked"}
            </p>
            <p className="text-xs text-slate-500 font-mono mt-1">
              {employee.bank_account_no ? `****${employee.bank_account_no.slice(-4)}` : ""}
            </p>
          </div>
        </div>
      </div>

      {/* 3. Attendance Calendar (Spans Full Width) */}
      <div className="col-span-1 md:col-span-3 bg-white/60 backdrop-blur-2xl border border-white/60 p-6 rounded-[32px] shadow-sm min-h-[500px]">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl"><FiCalendar /></div>
          <h3 className="font-black text-slate-700">Attendance Overview</h3>
        </div>
        <div className="rounded-2xl overflow-hidden bg-white/40 border border-white/50">
          <AttendanceCalendar employeeId={employee.id} />
        </div>
      </div>
    </div>
  );

  const renderPersonal = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in slide-in-from-bottom-4 duration-500">
      {/* Identity */}
      <div className="bg-white/60 backdrop-blur-2xl border border-white/60 p-8 rounded-[32px] shadow-sm space-y-6">
        <div className="flex items-center gap-3 border-b border-white/50 pb-4">
          <FiUser className="text-indigo-500" size={20} />
          <h3 className="font-black text-slate-800 text-lg">Identity Details</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-6 gap-x-4">
          <DetailItem label="Date of Birth" value={new Date(employee.date_of_birth).toLocaleDateString()} />
          <DetailItem label="Gender" value={employee.gender} />
          <DetailItem label="Blood Group" value={employee.blood_group} />
          <DetailItem label="Marital Status" value={employee.marital_status} />
        </div>
      </div>

      {/* Contact */}
      <div className="bg-white/60 backdrop-blur-2xl border border-white/60 p-8 rounded-[32px] shadow-sm space-y-6">
        <div className="flex items-center gap-3 border-b border-white/50 pb-4">
          <FiPhone className="text-emerald-500" size={20} />
          <h3 className="font-black text-slate-800 text-lg">Contact Info</h3>
        </div>
        <div className="space-y-5">
          <DetailItem label="Personal Email" value={employee.email} />
          <DetailItem label="Phone Number" value={employee.phone} />
          <DetailItem label="Emergency Contact" value={employee.emergency_contact} />
          <div className="p-4 bg-slate-50/50 rounded-2xl border border-slate-100">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Permanent Address</p>
            <p className="text-sm font-semibold text-slate-700">{employee.permanent_address || employee.address}</p>
          </div>
        </div>
      </div>

      {/* Financials Full Width */}
      <div className="col-span-1 md:col-span-2 bg-white/60 backdrop-blur-2xl border border-white/60 p-8 rounded-[32px] shadow-sm">
        <div className="flex items-center gap-3 mb-6">
          <FiCreditCard className="text-amber-500" size={20} />
          <h3 className="font-black text-slate-800 text-lg">Financial & Statutory</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <DetailItem label="Bank Name" value={employee.bank_name} />
          <DetailItem label="Account No" value={employee.bank_account_no} />
          <DetailItem label="IFSC Code" value={employee.ifsc_code} />
          <DetailItem label="PAN Number" value={employee.pan_number || employee.pan} />
          <DetailItem label="Aadhar Number" value={employee.aadhar_number} />
          <DetailItem label="UAN" value={employee.uan} />
          <DetailItem label="ESIC Number" value={employee.esi_number} />
          <DetailItem label="PF Number" value={employee.pf_number} />
        </div>
      </div>
    </div>
  );

  const renderWork = () => (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-in slide-in-from-bottom-4 duration-500">

      {/* Main Designation Card */}
      <div className="col-span-1 md:col-span-3 bg-gradient-to-r from-indigo-500 to-violet-600 p-8 rounded-[32px] shadow-xl shadow-indigo-200 text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none"></div>
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div>
            <p className="text-indigo-100 font-bold uppercase tracking-widest text-xs mb-2">Current Designation</p>
            <h2 className="text-3xl font-black mb-1">{employee.designation_name}</h2>
            <div className="flex flex-wrap gap-2 mt-2">
              <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-md px-3 py-1 rounded-lg text-sm font-bold">
                <FiBriefcase size={14} /> {employee.department_name}
              </div>
              <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-md px-3 py-1 rounded-lg text-sm font-bold">
                <FiHome size={14} /> {employee.company_name}
              </div>
              {employee.client_name && (
                <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-md px-3 py-1 rounded-lg text-sm font-bold">
                  <FiMapPin size={14} /> {employee.client_name}
                </div>
              )}
            </div>
          </div>
          <div className="text-right">
            <p className="text-4xl font-black text-white/90">{employee.grade_name || "L1"}</p>
            <p className="text-indigo-200 text-sm font-bold">Grade Level</p>
          </div>
        </div>
      </div>

      {/* Dates & Status */}
      <div className="col-span-1 bg-white/60 backdrop-blur-2xl border border-white/60 p-8 rounded-[32px] shadow-sm space-y-6">
        <h3 className="font-black text-slate-800 flex items-center gap-2"><FiClock className="text-blue-500" /> Timeline</h3>
        <DetailItem label="Date Joined" value={new Date(employee.date_of_joining).toLocaleDateString()} />
        <DetailItem label="Confirmation" value={employee.confirmation_date || "Probation"} />
        <DetailItem label="Notice Period" value={`${employee.notice_period || 0} Days`} />
      </div>

      {/* Structure */}
      <div className="col-span-1 md:col-span-2 bg-white/60 backdrop-blur-2xl border border-white/60 p-8 rounded-[32px] shadow-sm">
        <h3 className="font-black text-slate-800 flex items-center gap-2 mb-6"><FiActivity className="text-rose-500" /> Employment Details</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Employment Type</p>
            <p className="text-lg font-black text-slate-800 capitalize">{employee.employment_type}</p>
          </div>
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Work Email</p>
            <p className="text-lg font-bold text-slate-800 break-all">{employee.email}</p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 relative overflow-x-hidden p-4 md:p-6 font-sans">

      {/* --- Ambient Background --- */}
      <div className="fixed top-[-10%] left-[-10%] w-[500px] h-[500px] bg-indigo-200/40 rounded-full blur-[120px] pointer-events-none" />
      <div className="fixed bottom-[-10%] right-[-10%] w-[500px] h-[500px] bg-violet-200/40 rounded-full blur-[120px] pointer-events-none" />

      <div className="relative z-10 max-w-7xl mx-auto space-y-6">

        {/* --- Header --- */}
        <div className="flex justify-between items-center">
          <button onClick={() => navigate(-1)} className="group flex items-center gap-2 px-4 py-2 bg-white/60 hover:bg-white border border-white/60 rounded-xl shadow-sm transition-all">
            <FiArrowLeft className="text-slate-400 group-hover:text-indigo-600 transition-colors" />
            <span className="font-bold text-slate-600 group-hover:text-slate-900 text-sm">Back</span>
          </button>

          {(userRoles.includes("admin") || userRoles.includes("hr")) && (
            <button
              onClick={() => setOpenForm(true)}
              className="flex items-center gap-2 px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-sm shadow-lg shadow-indigo-200 transition-all transform hover:scale-105"
            >
              <FiEdit /> Edit Profile
            </button>
          )}
        </div>

        {/* --- HERO BENTO CARD --- */}
        <div className="bg-white/70 backdrop-blur-3xl border border-white/60 rounded-[40px] p-6 md:p-10 shadow-xl shadow-indigo-100/30 relative overflow-hidden">
          {/* Decorative sheen */}
          <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-gradient-to-b from-indigo-50/50 to-transparent rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none"></div>

          <div className="relative z-10 flex flex-col md:flex-row items-center md:items-start gap-8">
            {/* Avatar */}
            <div className="flex-shrink-0 relative group">
              <div className="absolute -inset-1 bg-gradient-to-br from-indigo-400 to-violet-400 rounded-[34px] blur opacity-30 group-hover:opacity-50 transition-opacity duration-500"></div>
              <div className="w-32 h-32 md:w-40 md:h-40 bg-white rounded-[32px] flex items-center justify-center text-6xl font-black text-indigo-600 shadow-2xl relative z-10 border-[3px] border-white">
                {employee.first_name?.[0]}{employee.last_name?.[0]}
              </div>
              <div className={`absolute -bottom-3 -right-3 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border-4 border-white shadow-lg z-20 flex items-center gap-1.5 ${isActive ? "bg-emerald-500 text-white" : "bg-slate-400 text-white"}`}>
                <div className={`w-1.5 h-1.5 rounded-full bg-white ${isActive ? "animate-pulse" : ""}`}></div>
                {employee.status}
              </div>

            </div>

            {/* Main Info */}
            <div className="flex-1 text-center md:text-left pt-2">
              <h1 className="text-3xl md:text-5xl font-black text-slate-800 tracking-tight mb-2">
                {employee.first_name} <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-violet-600">{employee.last_name}</span>
              </h1>
              <div className="flex flex-wrap justify-center md:justify-start items-center gap-3 mb-6">
                <span className="px-3 py-1 bg-indigo-50 border border-indigo-100 text-indigo-600 rounded-lg text-xs font-bold uppercase tracking-wide flex items-center gap-1">
                  <FiHash size={12} /> {employee.employee_code}
                </span>
                <span className="px-3 py-1 bg-slate-100 border border-slate-200 text-slate-500 rounded-lg text-xs font-bold uppercase tracking-wide flex items-center gap-1">
                  <FiBriefcase size={12} /> {employee.designation_name}
                </span>
              </div>

              {/* Quick Actions Bar */}
              <div className="flex flex-wrap justify-center md:justify-start gap-3">
                <ContactPill icon={FiMail} value={employee.email} type="mail" />
                <ContactPill icon={FiPhone} value={employee.phone} type="tel" />
              </div>
            </div>

            {/* Tenure Stat (Desktop) */}
            <div className="hidden xl:block bg-white/50 p-6 rounded-3xl border border-white shadow-sm text-center min-w-[160px]">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Tenure</p>
              <p className="text-2xl font-black text-indigo-600">{getTenure(employee.date_of_joining).split(" ")[0]} <span className="text-sm text-indigo-400">Yrs</span></p>
            </div>
          </div>
        </div>

        {/* --- NAVIGATION & CONTENT --- */}
        <div className="flex flex-col lg:flex-row gap-8 items-start">

          {/* Liquid Tabs (Left Side or Top on mobile) */}
          <div className="w-full lg:w-64 flex-shrink-0 flex flex-row lg:flex-col gap-2 overflow-x-auto lg:overflow-visible pb-2 lg:pb-0 sticky top-4 z-20">
            {tabs.map((tab) => {
              const isTabActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative flex items-center gap-3 px-5 py-4 rounded-2xl transition-all duration-300 w-full text-left outline-none group flex-shrink-0 lg:flex-shrink ${isTabActive ? "text-indigo-600" : "text-slate-500 hover:text-slate-700 hover:bg-white/40"}`}
                >
                  {isTabActive && (
                    <motion.div
                      layoutId="activeSideTab"
                      className="absolute inset-0 bg-white shadow-lg shadow-indigo-100/50 rounded-2xl border border-white/60"
                      initial={false}
                      transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    />
                  )}
                  <span className="relative z-10 text-lg"><tab.icon /></span>
                  <span className={`relative z-10 font-bold text-sm ${isTabActive ? "text-indigo-700" : ""}`}>{tab.label}</span>
                  {isTabActive && <div className="absolute right-4 w-1.5 h-1.5 rounded-full bg-indigo-500 z-10 hidden lg:block"></div>}
                </button>
              )
            })}
          </div>

          {/* Tab Content Area */}
          <div className="flex-1 w-full min-w-0">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3 }}
              >
                {activeTab === 'overview' && renderOverview()}
                {activeTab === 'personal' && renderPersonal()}
                {activeTab === 'biometric' && <BiometricTab employeeId={employee.id} companyId={employee.company_id} />}
                {activeTab === 'work' && renderWork()}
                {activeTab === 'documents' && <DocumentsTab employeeId={employee.id} />}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* --- FORM MODAL --- */}
      {openForm && (
        <EmployeeForm
          open={true}
          initialData={employee}
          employee={employee}
          onClose={() => setOpenForm(false)}
          onSave={(data) => {
            setEmployee(prev => ({ ...prev, ...data }));
            setOpenForm(false);
          }}
        />
      )}



    </div>
  );
};

// --- Sub-components for cleaner code ---
const BiometricTab = ({ employeeId, companyId }) => {
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const BACKEND_URL = "http://localhost:5000";

  useEffect(() => {
    if (employeeId) fetchFaces();
  }, [employeeId]);

  const fetchFaces = async () => {
    try {
      setLoading(true);
      const res = await Api.get(`/api/v1/attendance/face/enrollments?employee_id=${employeeId}&company_id=${companyId}`);
      if (res.data.success) {
        setImages(res.data.data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return (
    <div className="flex flex-col items-center justify-center py-20 bg-white/60 backdrop-blur-2xl border border-white/60 rounded-[32px] shadow-sm">
      <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mb-4"></div>
      <p className="text-slate-500 font-bold">Loading biometric data...</p>
    </div>
  );

  if (images.length === 0) return (
    <div className="bg-white/60 backdrop-blur-2xl border border-white/60 rounded-[32px] p-12 text-center shadow-sm flex flex-col items-center justify-center min-h-[400px]">
      <div className="w-20 h-20 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mb-6">
        <FiUser size={32} />
      </div>
      <h3 className="text-2xl font-black text-slate-800 mb-2">No Face Registered</h3>
      <p className="text-slate-500 max-w-sm mx-auto mb-8">This employee has not been enrolled for face attendance yet.</p>
    </div>
  );

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-in slide-in-from-bottom-4 duration-500">
      {images.map((img, idx) => (
        <div key={idx} className="group relative bg-white rounded-3xl p-4 shadow-sm hover:shadow-xl transition-all border border-slate-100">
          <div className="aspect-square rounded-2xl overflow-hidden bg-slate-100 relative">
            <img
              src={img.image_url.startsWith("http") ? img.image_url : `${BACKEND_URL}/${img.image_url}`}
              alt={`Face ${idx + 1}`}
              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors"></div>
          </div>
          <div className="mt-4 flex justify-between items-center">
            <span className="px-3 py-1 bg-emerald-50 text-emerald-600 text-xs font-bold uppercase tracking-wider rounded-lg">Active Profile</span>
            <span className="text-xs text-slate-400 font-mono">{new Date(img.created_at).toLocaleDateString()}</span>
          </div>
        </div>
      ))}
    </div>
  );
};

const DocumentsTab = ({ employeeId }) => {
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const BACKEND_URL = "http://localhost:5000";

  useEffect(() => {
    fetchDocs();
  }, [employeeId]);

  const fetchDocs = async () => {
    try {
      setLoading(true);
      const res = await Api.get(`/api/v1/employees/${employeeId}/documents`);
      if (res.data.success) {
        setDocs(res.data.data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return (
    <div className="flex flex-col items-center justify-center py-20 bg-white/60 backdrop-blur-2xl border border-white/60 rounded-[32px] shadow-sm">
      <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mb-4"></div>
      <p className="text-slate-500 font-bold">Loading documents...</p>
    </div>
  );

  if (docs.length === 0) return (
    <div className="bg-white/60 backdrop-blur-2xl border border-white/60 rounded-[32px] p-12 text-center shadow-sm flex flex-col items-center justify-center min-h-[400px]">
      <div className="w-20 h-20 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mb-6">
        <FiFileText size={32} />
      </div>
      <h3 className="text-2xl font-black text-slate-800 mb-2">No Documents Found</h3>
      <p className="text-slate-500 max-w-sm mx-auto">No documents have been uploaded for this employee yet.</p>
    </div>
  );

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-in slide-in-from-bottom-4 duration-500">
      {docs.map((doc, idx) => (
        <a
          key={idx}
          href={`${BACKEND_URL}/${doc.file_url}`}
          target="_blank"
          rel="noreferrer"
          className="group relative bg-white rounded-3xl p-6 shadow-sm hover:shadow-xl transition-all border border-slate-100 flex items-center gap-4"
        >
          <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center text-3xl group-hover:scale-110 transition-transform">
            {doc.file_type && doc.file_type.includes('image') ? <FiUser /> : <FiFileText />}
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="font-bold text-slate-800 truncate mb-1">{doc.name}</h4>
            <p className="text-xs text-slate-400 font-mono mb-2">{new Date(doc.created_at).toLocaleDateString()}</p>
            <span className="text-xs font-bold text-indigo-500 flex items-center gap-1 group-hover:translate-x-1 transition-transform">
              View Document <FiArrowRight />
            </span>
          </div>
        </a>
      ))}
    </div>
  );
};

const ContactPill = ({ icon: Icon, value, type }) => (
  <a href={type === 'mail' ? `mailto:${value}` : type === 'tel' ? `tel:${value}` : '#'}
    className="flex items-center gap-2 px-4 py-2 bg-white/50 border border-white/60 rounded-xl hover:bg-white hover:shadow-md transition-all group">
    <Icon className="text-slate-400 group-hover:text-indigo-500 transition-colors" size={14} />
    <span className="text-xs font-bold text-slate-600 group-hover:text-slate-900 transition-colors truncate max-w-[150px]">{value}</span>
  </a>
);

const DetailItem = ({ label, value }) => (
  <div className="flex flex-col border-l-2 border-slate-100 pl-4">
    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">{label}</span>
    <span className="font-bold text-slate-700 break-words">{value || "N/A"}</span>
  </div>
);

export default EmployeeDetail;