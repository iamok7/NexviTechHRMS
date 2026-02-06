// src/pages/Company/CompanyList.jsx
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  FiEdit,
  FiTrash2,
  FiPlus,
  FiSearch,
  FiChevronLeft,
  FiChevronRight,
  FiCalendar,
  FiBriefcase,
  FiLayers,
} from "react-icons/fi";
import CompanyForm from "./CompanyForm";
import Api from "../../Api";
import Swal from "sweetalert2";

// Dummy data fallback
const dummyCompanies = [
  { id: 1, code: "DEMO", name: "Demo Co", is_active: true, created_at: "2025-09-20" },
  { id: 2, code: "ACME", name: "ACME Corp", is_active: true, created_at: "2025-09-20" },
  { id: 3, code: "TECH", name: "Tech Solutions", is_active: false, created_at: "2025-09-21" },
];

const CompanyList = () => {
  const [companies, setCompanies] = useState([]);
  const [filteredCompanies, setFilteredCompanies] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [openForm, setOpenForm] = useState(false);
  const [editingCompany, setEditingCompany] = useState(null);
  const [deleteDialog, setDeleteDialog] = useState(false);
  const [companyToDelete, setCompanyToDelete] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 9;
  const [totalPages, setTotalPages] = useState(1);

  // --- API & Logic ---
  useEffect(() => {
    const fetchCompanies = async () => {
      try {
        setLoading(true);
        const res = await Api.get(`/api/v1/master/companies?page=${currentPage}&limit=${itemsPerPage}`);
        if (res.data.success) {
          setCompanies(res.data.data || []);
          setTotalPages(Math.ceil((res.data.pagination?.total_items || res.data.data.length) / itemsPerPage) || 1);
        }
      } catch (err) {
        console.error("Fetch error", err);
        setError("Could not load data");
      } finally {
        setLoading(false);
      }
    };
    fetchCompanies();
  }, [currentPage, itemsPerPage]);

  useEffect(() => {
    let result = companies.filter(
      (c) =>
        c?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c?.code?.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredCompanies(result);
  }, [searchTerm, companies]);

  // Pagination Logic
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredCompanies.slice(indexOfFirstItem, indexOfLastItem);

  const handleDelete = async () => {
    setCompanies((prev) => prev.filter((c) => c.id !== companyToDelete));
    setDeleteDialog(false);
    Swal.fire({
      title: "Deleted!",
      text: "Company removed.",
      icon: "success",
      confirmButtonColor: "#6366f1",
      background: "#fff",
      color: "#1e293b",
      customClass: { popup: 'rounded-3xl shadow-xl border border-white/50 backdrop-blur-xl' }
    });
  };

  const handleSave = (newCompany) => {
    if (editingCompany) {
      setCompanies((prev) => prev.map((c) => (c.id === newCompany.id ? newCompany : c)));
    } else {
      setCompanies((prev) => [...prev, { ...newCompany, id: Date.now(), created_at: new Date().toISOString() }]);
    }
    setOpenForm(false);
    setEditingCompany(null);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  };

  return (
    // LIQUID GLASS THEME: Indigo/Violet with Soft White
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans selection:bg-indigo-500 selection:text-white overflow-hidden relative p-4 md:p-8">

      {/* Ambient Background Glows */}
      <div className="fixed top-[-10%] left-[-10%] w-[500px] h-[500px] bg-indigo-300/20 rounded-full blur-[120px] pointer-events-none" />
      <div className="fixed bottom-[10%] right-[-5%] w-[600px] h-[600px] bg-violet-300/20 rounded-full blur-[120px] pointer-events-none" />

      {/* Main Container */}
      <div className="max-w-7xl mx-auto relative z-10">

        {/* Header Section */}
        <div className="flex flex-col md:flex-row justify-between items-end md:items-center gap-6 mb-10">
          <div className="animate-fade-in-up">
            <h1 className="text-4xl md:text-5xl font-black tracking-tight mb-2 text-slate-900 leading-tight">
              Company Analytics
            </h1>
            <p className="text-slate-500 text-sm md:text-base font-bold flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 shadow-[0_0_12px_rgba(99,102,241,0.6)]"></span>
              Overview of your business units
            </p>
          </div>

          <div className="flex items-center gap-4 w-full md:w-auto animate-fade-in-up animation-delay-100">
            {/* Search Pill - Liquid Glass */}
            <div className="relative group w-full md:w-72">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <FiSearch className="text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
              </div>
              <input
                type="text"
                placeholder="Search companies..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-3.5 bg-white/40 backdrop-blur-xl border border-white/50 rounded-2xl text-sm font-semibold text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-300 focus:bg-white/60 transition-all shadow-sm hover:shadow-md hover:shadow-indigo-500/10"
              />
            </div>

            {/* Add Button - Indigo Gradient */}
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setOpenForm(true)}
              className="hidden md:flex items-center gap-2 bg-gradient-to-r from-indigo-500 to-violet-600 text-white px-6 py-3.5 rounded-2xl font-bold text-sm shadow-[0_4px_20px_rgba(99,102,241,0.3)] hover:shadow-[0_8px_25px_rgba(99,102,241,0.4)] transition-all"
            >
              <FiPlus className="text-lg" />
              <span>New Company</span>
            </motion.button>

            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={() => setOpenForm(true)}
              className="md:hidden p-3 bg-gradient-to-r from-indigo-500 to-violet-600 text-white rounded-full shadow-lg"
            >
              <FiPlus className="text-xl" />
            </motion.button>
          </div>
        </div>

        {/* Content Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <AnimatePresence>
            {currentItems.map((company, index) => (
              <motion.div
                key={company.id}
                layout
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                transition={{ duration: 0.3, delay: index * 0.05 }}
                className="group relative"
              >
                {/* Card Container - Liquid Glass */}
                <div className="h-full bg-white/60 backdrop-blur-2xl border border-white/40 p-6 rounded-[32px] hover:bg-white/80 transition-all duration-300 relative overflow-hidden shadow-[0_8px_32px_0_rgba(31,38,135,0.05)] hover:shadow-[0_12px_40px_0_rgba(99,102,241,0.15)] ring-1 ring-white/20">

                  {/* Internal Glow on Hover */}
                  <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-400/10 rounded-full blur-2xl translate-x-10 -translate-y-10 group-hover:bg-indigo-400/20 transition-all duration-500" />

                  {/* Card Header */}
                  <div className="flex justify-between items-start mb-6 relative z-10">
                    <div className="p-3 bg-white/60 backdrop-blur-md rounded-2xl border border-white/60 shadow-sm group-hover:scale-110 transition-transform duration-300">
                      <FiBriefcase className="w-6 h-6 text-indigo-500" />
                    </div>

                    {/* Action Menu (Hover only) */}
                    <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity translate-y-2 group-hover:translate-y-0 duration-300">
                      <button
                        onClick={() => { setEditingCompany(company); setOpenForm(true); }}
                        className="p-2 rounded-xl bg-white/50 hover:bg-indigo-50 text-slate-500 hover:text-indigo-600 border border-transparent hover:border-indigo-100 transition-all"
                      >
                        <FiEdit size={16} />
                      </button>
                      <button
                        onClick={() => { setCompanyToDelete(company.id); setDeleteDialog(true); }}
                        className="p-2 rounded-xl bg-rose-50/50 hover:bg-rose-100/80 text-rose-500 hover:text-rose-600 border border-transparent hover:border-rose-200 transition-all"
                      >
                        <FiTrash2 size={16} />
                      </button>
                    </div>
                  </div>

                  {/* Card Content */}
                  <div className="relative z-10">
                    <div className="mb-2">
                      <h3 className="text-xl font-black text-slate-800 group-hover:text-indigo-600 transition-colors cursor-pointer truncate">
                        {company.name}
                      </h3>
                    </div>

                    <div className="flex items-center gap-2 mb-6">
                      <span className="text-[10px] font-bold tracking-wider text-slate-500 bg-slate-100/80 px-2 py-1 rounded-lg border border-slate-200">
                        {company.code}
                      </span>
                      <span className={`flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border ${company.is_active
                        ? "bg-emerald-50 text-emerald-600 border-emerald-100"
                        : "bg-rose-50 text-rose-500 border-rose-100"
                        }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${company.is_active ? "bg-emerald-500" : "bg-rose-500"}`}></span>
                        {company.is_active ? "Active" : "Inactive"}
                      </span>
                    </div>

                    {/* Chart Element - Themed */}
                    <div className="h-16 w-full mt-4 mb-4 relative opacity-60 group-hover:opacity-100 transition-opacity duration-300">
                      <svg viewBox="0 0 100 25" className="w-full h-full overflow-visible">
                        <defs>
                          <linearGradient id={`grad-${company.id}`} x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stopColor="#818CF8" stopOpacity="0.2" />
                            <stop offset="100%" stopColor="#6366F1" stopOpacity="0.8" />
                          </linearGradient>
                        </defs>
                        <path
                          d="M0 20 C 20 20, 30 5, 50 15 S 80 25, 100 5"
                          fill="none"
                          stroke={company.is_active ? "url(#grad-" + company.id + ")" : "#e2e8f0"}
                          strokeWidth="3"
                          strokeLinecap="round"
                          className={company.is_active ? "drop-shadow-[0_4px_8px_rgba(99,102,241,0.3)]" : ""}
                        />
                      </svg>
                    </div>

                    {/* Footer / Details */}
                    <div className="pt-4 border-t border-slate-100/50 flex items-center justify-between text-sm text-slate-500">
                      <div className="flex items-center gap-2 text-xs font-semibold">
                        <FiCalendar className="text-indigo-300" />
                        <span>{formatDate(company.created_at)}</span>
                      </div>

                      <Link
                        to={`/companies/${company.id}`}
                        className="flex items-center gap-1 text-indigo-600 text-xs font-black uppercase tracking-wider hover:translate-x-1 transition-transform"
                      >
                        View <FiChevronRight />
                      </Link>
                    </div>
                  </div>

                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* Empty State */}
        {currentItems.length === 0 && (
          <div className="flex flex-col items-center justify-center py-24 bg-white/40 backdrop-blur-xl border border-white/60 rounded-[32px] mt-6 shadow-sm">
            <div className="w-24 h-24 bg-white rounded-full flex items-center justify-center mb-6 text-indigo-300 shadow-md">
              <FiLayers className="text-4xl" />
            </div>
            <h3 className="text-xl font-bold text-slate-700">No Companies Found</h3>
            <p className="text-slate-500 mt-2 font-medium">Adjust your search or add a new one.</p>
          </div>
        )}

        {/* Pagination */}
        {filteredCompanies.length > 0 && (
          <div className="flex items-center justify-between mt-10 p-2 relative">
            <div className="text-xs font-bold text-slate-400 uppercase tracking-widest pl-2">
              Page {currentPage} of {totalPages}
            </div>
            <div className="flex gap-2 bg-white/40 backdrop-blur-md p-1.5 rounded-2xl border border-white/50 shadow-sm">
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="p-3 rounded-xl bg-white hover:bg-indigo-50 disabled:opacity-50 disabled:bg-transparent text-slate-600 hover:text-indigo-600 transition-colors shadow-sm disabled:shadow-none"
              >
                <FiChevronLeft />
              </button>
              <button
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="p-3 rounded-xl bg-white hover:bg-indigo-50 disabled:opacity-50 disabled:bg-transparent text-slate-600 hover:text-indigo-600 transition-colors shadow-sm disabled:shadow-none"
              >
                <FiChevronRight />
              </button>
            </div>
          </div>
        )}

      </div>

      {/* --- Modals (Styled to match Light Theme) --- */}

      <CompanyForm
        open={openForm}
        onClose={() => { setOpenForm(false); setEditingCompany(null); }}
        company={editingCompany}
        onSave={handleSave}
      />

      {/* Delete Dialog */}
      <AnimatePresence>
        {deleteDialog && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="absolute inset-0 bg-indigo-900/20 backdrop-blur-sm"
              onClick={() => setDeleteDialog(false)}
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative bg-white/90 backdrop-blur-2xl border border-white/50 p-8 rounded-[32px] shadow-[0_20px_60px_-15px_rgba(0,0,0,0.2)] max-w-sm w-full text-center overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-rose-400 to-rose-600"></div>

              <div className="w-16 h-16 mx-auto bg-rose-50 rounded-2xl flex items-center justify-center mb-6 text-rose-500 shadow-inner">
                <FiTrash2 className="text-3xl" />
              </div>
              <h3 className="text-2xl font-black text-slate-800 mb-2">Delete Company?</h3>
              <p className="text-slate-500 font-medium mb-8">This action cannot be undone. All associated data will be removed permanently.</p>

              <div className="flex gap-4">
                <button
                  onClick={() => setDeleteDialog(false)}
                  className="flex-1 py-3.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDelete}
                  className="flex-1 py-3.5 px-4 rounded-xl bg-rose-500 hover:bg-rose-600 text-white font-bold shadow-lg shadow-rose-500/30 transition-all transform hover:scale-105"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default CompanyList;