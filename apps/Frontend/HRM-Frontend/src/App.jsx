import React, { Suspense, lazy, useEffect } from "react";
import { BrowserRouter as Router, Routes, Route, useLocation } from "react-router-dom";
import MainLayout from "./MainScreen";

// --- Components ---
// We use lazy loading to speed up the initial load time of the application
// The browser will only download the code for the page the user is actually visiting.

// 1. Public & Auth
const LandingPage = lazy(() => import("./pages/LandingPage"));
const LoginPage = lazy(() => import("./pages/LogingPage")); // Note: Consider renaming file to 'LoginPage'
const NotFound = lazy(() => import("./pages/NotFount")); // Note: Consider renaming file to 'NotFound'

// 2. Dashboard & Core
const Home = lazy(() => import("./Dasboard/Home"));
const TaskBoard = lazy(() => import("./pages/Tasks/TaskBoard"));
const Messaging = lazy(() => import("./pages/Messaging/Messaging"));
const AnalyticsDashboard = lazy(() => import("./pages/Analysis/dummyAnalysis"));
const BulkImport = lazy(() => import("./pages/BulkImport/BulkImport"));

// 3. Employee Management
const EmployeeList = lazy(() => import("./pages/Employees/EmployeeList"));
const EmployeeDetail = lazy(() => import("./pages/Employees/EmployeeDetail"));
const TeamList = lazy(() => import("./pages/Team/TeamList"));
const TeamManagement = lazy(() => import("./pages/Team/TeamManagement"));
const OnboardingRequests = lazy(() => import("./pages/Onboarding/OnboardingRequests"));

// 4. Attendance & Leaves
const Attendance = lazy(() => import("./pages/Attendance/Attendance"));
const AttendanceUpload = lazy(() => import("./pages/Attendance/AttendanceUpload"));
const WorkerAttendance = lazy(() => import("./pages/Attendance/WorkerAttendance"));
const AttendanceExceptions = lazy(() => import("./pages/Attendance/AttendanceExceptions"));
const MarkAttendance = lazy(() => import("./pages/Employees/MarkAttendance"));
const EmployeeLeave = lazy(() => import("./pages/Leaves/EmpLeaveManagment"));

// 5. Company & Clients
const CompanyList = lazy(() => import("./pages/Company/CompanyList"));
const CompanyDetail = lazy(() => import("./pages/Company/CompanyDetail"));
const ClientList = lazy(() => import("./pages/Company/ClientList"));
const ClientDetail = lazy(() => import("./pages/Company/ClientDetail"));
// const ClientEmployees = lazy(() => import("./pages/Company/ClientEmployees")); // Uncomment if used

// 6. Payroll & Finance
const PayrollSheet = lazy(() => import("./pages/Payroll/PayrollSheet"));
const PayrollSettingsRoot = lazy(() => import("./pages/Payroll/Settings/PayrollSettingsRoot"));
const Payslip = lazy(() => import("./pages/payslip/Payslip"));
const PayCycle = lazy(() => import("./pages/PayCycle/PayCycle"));
const PayRun = lazy(() => import("./pages/Pay-Run/PayRun"));
const Trade = lazy(() => import("./pages/Trades/Trade"));
const Compliance = lazy(() => import("./pages/Compliance/Compliance"));

// --- Utilities ---

// ScrollToTop: Ensures page starts at top when navigating between routes
const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
};

// LoadingFallback: A Glassmorphism spinner matching your theme
const LoadingFallback = () => (
  <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC]">
    <div className="relative flex flex-col items-center">
      {/* Spinning Ring */}
      <div className="w-16 h-16 rounded-full border-4 border-slate-200 border-t-[#FF6B4A] animate-spin shadow-lg"></div>
      {/* Pulse Effect */}
      <div className="absolute inset-0 rounded-full bg-[#FF6B4A]/10 animate-ping"></div>
      <p className="mt-4 text-slate-500 font-medium text-sm animate-pulse">Loading...</p>
    </div>
  </div>
);

function App() {
  return (
    <Router>
      <ScrollToTop />

      {/* Suspense handles the loading state while lazy components are fetched */}
      <Suspense fallback={<LoadingFallback />}>
        <Routes>
          {/* --- Public Routes --- */}
          <Route path="/" element={<LoginPage />} />
          <Route path="/landing" element={<LandingPage />} />

          {/* --- Protected App Routes (Wrapped in MainLayout) --- */}
          <Route element={<MainLayout />}>

            {/* Dashboard */}
            <Route path="/dashboard" element={<Home />} />

            {/* Core Features */}
            <Route path="/tasks" element={<TaskBoard />} />
            <Route path="/msg" element={<Messaging />} />
            <Route path="/reports" element={<AnalyticsDashboard />} />
            <Route path="/bulk-import" element={<BulkImport />} />

            <Route path="/employees" element={<EmployeeList />} />
            <Route path="/employees/:id" element={<EmployeeDetail />} />
            <Route path="/team" element={<TeamList />} />
            <Route path="/team-management" element={<TeamManagement />} />
            <Route path="/onboarding" element={<OnboardingRequests />} />

            {/* Attendance & Leaves */}
            <Route path="/attendance" element={<Attendance />} />
            <Route path="/attendance-upload" element={<AttendanceUpload />} />
            <Route path="/worker-attendance" element={<WorkerAttendance />} />
            <Route path="/attendance/exceptions" element={<AttendanceExceptions />} />
            <Route path="/mark-attendance" element={<MarkAttendance />} />
            <Route path="/emp-leave" element={<EmployeeLeave />} />

            {/* Company & Client Management */}
            <Route path="/companies" element={<CompanyList />} />
            <Route path="/companies/:id" element={<CompanyDetail />} />
            <Route path="/companies/edit/:id" element={<CompanyList />} /> {/* Reusing list component for edit? Check this logic */}
            <Route path="/clients" element={<ClientList />} />
            <Route path="/companies/:id/clients/:clientId" element={<ClientDetail />} />

            {/* Payroll & Financials */}
            <Route path="/payroll" element={<PayrollSheet />} />
            <Route path="/payroll-settings" element={<PayrollSettingsRoot />} />
            <Route path="/payslip" element={<Payslip />} />
            <Route path="/pay-runs" element={<PayRun />} />
            <Route path="/pay-cycles" element={<PayCycle />} />
            <Route path="/trades" element={<Trade />} />
            <Route path="/compliance" element={<Compliance />} />

            {/* 404 Not Found */}
            <Route path="*" element={<NotFound />} />

          </Route>
        </Routes>
      </Suspense>
    </Router>
  );
}

export default App;