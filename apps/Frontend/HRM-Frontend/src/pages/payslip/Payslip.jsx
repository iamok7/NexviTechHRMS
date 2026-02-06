import { useState, useEffect } from "react";
import { useSelector } from "react-redux";
import {
  FiSearch,
  FiDownload,
  FiEye,
  FiCalendar,
  FiFilter,
  FiChevronLeft,
  FiFileText,
} from "react-icons/fi";
import Api from "../../Api";

// Import the sub-components we'll create
import PayslipList from "./PayslipList";
import PayslipDetail from "./PayslipDetail";

export default function Payslip() {
  const user = useSelector((state) => state.user);
  const [view, setView] = useState("list"); // "list" or "detail"
  const [selectedPayslip, setSelectedPayslip] = useState(null);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedCompany, setSelectedCompany] = useState(null);
  const [companies, setCompanies] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");

  const isAdminHr = (user?.roles || []).some(
    (role) => role === "admin" || role === "hr"
  );

  // Fetch companies on mount
  useEffect(() => {
    fetchCompanies();
  }, []);

  const fetchCompanies = async () => {
    try {
      const response = await Api.get(
        "/api/v1/master/companies?page=1&limit=20"
      );
      if (response.data.success) {
        const companiesList = response.data.data || [];
        setCompanies(companiesList);
        if (companiesList.length > 0 && !selectedCompany) {
          setSelectedCompany(companiesList[0]);
        }
      }
    } catch (error) {
      console.error("Error fetching companies:", error);
      setCompanies([]);
    }
  };

  const handleViewPayslip = (payslip) => {
    setSelectedPayslip(payslip);
    setView("detail");
  };

  const handleBackToList = () => {
    setView("list");
    setSelectedPayslip(null);
  };

  const handleDownloadPayslip = async (employeeId) => {
    try {
      const response = await Api.get(
        `/api/v1/payroll/payslips/${employeeId}/download?company_id=${selectedCompany?.id}&year=${selectedYear}&month=${selectedMonth}&format=html`,
        { responseType: "blob" }
      );

      // Create a blob from the response
      const blob = new Blob([response.data], { type: "text/html" });
      const url = window.URL.createObjectURL(blob);

      // Create a temporary link element
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute(
        "download",
        `payslip_${employeeId}_${selectedYear}_${selectedMonth}.html`
      );

      // Append to body, click, and remove
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Revoke the object URL
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Error downloading payslip:", error);
      alert("Failed to download payslip. Please try again.");
    }
  };

  if (!isAdminHr) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4 flex items-center justify-center">
        <div className="text-center py-12 bg-white/50 backdrop-blur-xl rounded-3xl p-10 border border-white/60 shadow-xl">
          <div className="text-gray-400 dark:text-gray-500 text-lg font-medium">
            Access denied. Admin or HR privileges required.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 relative p-6 font-sans text-slate-900 overflow-hidden">

      {/* Liquid Background */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-10%] left-[-10%] w-[600px] h-[600px] bg-blue-100/40 rounded-full blur-[100px] animate-blob"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] bg-purple-100/40 rounded-full blur-[100px] animate-blob animation-delay-2000"></div>
      </div>

      <div className="max-w-[1600px] mx-auto space-y-8 relative z-10">

        {/* Header Card */}
        <div className="bg-white/70 backdrop-blur-2xl border border-white/60 p-8 rounded-[32px] shadow-2xl shadow-indigo-100/20 relative overflow-hidden transition-all duration-300 hover:shadow-indigo-100/30">

          {/* Decorative Glow */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/40 rounded-full blur-3xl -mr-32 -mt-32 pointer-events-none"></div>

          {view === "list" ? (
            <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-8 relative z-10">
              <div>
                <h1 className="text-4xl font-black text-slate-800 tracking-tight mb-2">
                  Payslip Management
                </h1>
                <p className="text-slate-500 text-lg font-medium">
                  View and manage employee payslips across your organization
                </p>
              </div>

              {/* Filters */}
              <div className="flex flex-wrap items-end gap-4">

                {/* Company Selector */}
                <div className="w-full sm:w-72">
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 ml-1">
                    Company
                  </label>
                  <div className="relative group">
                    <select
                      value={selectedCompany?.id || ""}
                      onChange={(e) => {
                        const company = companies.find(
                          (c) => c.id === parseInt(e.target.value)
                        );
                        setSelectedCompany(company);
                      }}
                      className="w-full pl-5 pr-12 py-3.5 bg-white/50 hover:bg-white border border-slate-200 rounded-2xl text-slate-700 font-bold focus:outline-none focus:ring-4 focus:ring-indigo-100 focus:border-indigo-300 transition-all shadow-sm appearance-none cursor-pointer"
                    >
                      {companies.map((company) => (
                        <option key={company.id} value={company.id}>
                          {company.name}
                        </option>
                      ))}
                    </select>
                    <FiFilter className="absolute right-5 top-1/2 transform -translate-y-1/2 text-slate-400 group-hover:text-indigo-500 transition-colors pointer-events-none" size={18} />
                  </div>
                </div>

                {/* Year Selector */}
                <div className="w-40">
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 ml-1">
                    Year
                  </label>
                  <div className="relative group">
                    <select
                      value={selectedYear}
                      onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                      className="w-full pl-5 pr-10 py-3.5 bg-white/50 hover:bg-white border border-slate-200 rounded-2xl text-slate-700 font-bold focus:outline-none focus:ring-4 focus:ring-indigo-100 focus:border-indigo-300 transition-all shadow-sm appearance-none cursor-pointer"
                    >
                      {Array.from({ length: 5 }, (_, i) => {
                        const year = new Date().getFullYear() - 2 + i;
                        return (
                          <option key={year} value={year}>
                            {year}
                          </option>
                        );
                      })}
                    </select>
                    <FiCalendar className="absolute right-4 top-1/2 transform -translate-y-1/2 text-slate-400 group-hover:text-indigo-500 transition-colors pointer-events-none" />
                  </div>
                </div>

                {/* Month Selector */}
                <div className="w-48">
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 ml-1">
                    Month
                  </label>
                  <div className="relative group">
                    <select
                      value={selectedMonth}
                      onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
                      className="w-full pl-5 pr-10 py-3.5 bg-white/50 hover:bg-white border border-slate-200 rounded-2xl text-slate-700 font-bold focus:outline-none focus:ring-4 focus:ring-indigo-100 focus:border-indigo-300 transition-all shadow-sm appearance-none cursor-pointer"
                    >
                      {Array.from({ length: 12 }, (_, i) => {
                        const monthNum = i + 1;
                        const monthName = new Date(2000, i, 1).toLocaleString(
                          "default",
                          { month: "long" }
                        );
                        return (
                          <option key={monthNum} value={monthNum}>
                            {monthName}
                          </option>
                        );
                      })}
                    </select>
                    <FiCalendar className="absolute right-4 top-1/2 transform -translate-y-1/2 text-slate-400 group-hover:text-indigo-500 transition-colors pointer-events-none" />
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center relative z-10 animate-in fade-in slide-in-from-left-4 duration-500">
              <button
                onClick={handleBackToList}
                className="p-3.5 mr-6 bg-white hover:bg-indigo-50 text-slate-500 hover:text-indigo-600 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all group"
              >
                <FiChevronLeft className="w-6 h-6 group-hover:-translate-x-1 transition-transform" />
              </button>
              <div>
                <h1 className="text-3xl font-black text-slate-800 tracking-tight mb-1">
                  Payslip Details
                </h1>
                <div className="flex items-center gap-2 text-slate-500 font-medium">
                  <FiFileText className="w-4 h-4 text-indigo-500" />
                  Viewing payslip for{" "}
                  <span className="text-slate-800 font-bold border-b-2 border-indigo-200">
                    {selectedPayslip?.employee_name || "Employee"}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Main Content */}
        <div className="relative z-10 animate-in fade-in zoom-in duration-500">
          {view === "list" ? (
            <PayslipList
              companyId={selectedCompany?.id}
              year={selectedYear}
              month={selectedMonth}
              searchTerm={searchTerm}
              onSearchChange={setSearchTerm}
              onViewPayslip={handleViewPayslip}
              onDownloadPayslip={handleDownloadPayslip}
            />
          ) : (
            <PayslipDetail
              payslipId={selectedPayslip?.id}
              employeeId={selectedPayslip?.employee_id}
              companyId={selectedCompany?.id}
              year={selectedYear}
              month={selectedMonth}
              onDownload={() =>
                handleDownloadPayslip(selectedPayslip?.employee_id)
              }
              onBack={handleBackToList}
            />
          )}
        </div>
      </div>
    </div>
  );
}