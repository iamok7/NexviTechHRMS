import { useState, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FiCheck, FiX } from "react-icons/fi";
import Api from "../../Api"; // Adjust path as needed
import Swal from "sweetalert2";

// Import Components
import PayRunList from "./components/PayRunList";
import PayRunDetail from "./components/PayRunDetail";
import EmployeePayslipView from "./components/EmployeePayslipView";

const PayrollSheet = () => {
    // ================= STATE =================
    const [view, setView] = useState("list"); // "list", "detail", "employee"
    const [loading, setLoading] = useState(true);
    const [processing, setProcessing] = useState(false);

    // List Data
    const [payRuns, setPayRuns] = useState([]);
    const today = new Date();
    const [filterYear, setFilterYear] = useState(today.getFullYear());
    const [filterMonth, setFilterMonth] = useState("");

    // Detail Data
    const [selectedPayRun, setSelectedPayRun] = useState(null);
    const [payrollData, setPayrollData] = useState([]);
    const [searchTerm, setSearchTerm] = useState("");

    // Employee Data
    const [selectedEmployeeItem, setSelectedEmployeeItem] = useState(null);
    const [employeePunches, setEmployeePunches] = useState([]);
    const [loadingPunches, setLoadingPunches] = useState(false);

    // Process Form Data
    const [showProcessModal, setShowProcessModal] = useState(false);
    const [companies, setCompanies] = useState([]);
    const [clients, setClients] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [designations, setDesignations] = useState([]);
    const [payCycles, setPayCycles] = useState([]);

    const [processForm, setProcessForm] = useState({
        company_id: "",
        client_id: "",
        department_id: "",
        designation_id: "",
        year: today.getFullYear(),
        month: today.getMonth() + 1,
    });

    // Constants
    const months = [
        "January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December"
    ];
    const years = Array.from({ length: 5 }, (_, i) => today.getFullYear() - 2 + i);

    // ================= EFFECTS =================
    useEffect(() => {
        fetchPayRuns();
        fetchCompanies();
    }, []);

    useEffect(() => {
        fetchPayRuns();
    }, [filterYear, filterMonth]);

    useEffect(() => {
        if (processForm.company_id) {
            fetchClients(processForm.company_id);
            fetchPayCycles(processForm.company_id);
            fetchDepartmentsAndDesignations();
        } else {
            setClients([]);
            setDepartments([]);
            setDesignations([]);
            setPayCycles([]);
        }
    }, [processForm.company_id]);

    // ================= API CALLS =================
    const fetchPayRuns = async () => {
        setLoading(true);
        try {
            let url = `/api/v1/pay-runs?size=4`;
            if (filterYear) url += `&year=${filterYear}`;
            if (filterMonth) url += `&month=${filterMonth}`;
            const res = await Api.get(url);
            if (res.data.success) {
                const data = res.data.data || [];
                setPayRuns(data.slice(0, 4));
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const fetchCompanies = async () => {
        try {
            const res = await Api.get("/api/v1/master/companies?limit=100");
            if (res.data.success) setCompanies(res.data.data || []);
        } catch (err) { console.error(err); }
    };

    const fetchClients = async (companyId) => {
        try {
            const res = await Api.get(`/api/v1/clients?companyId=${companyId}&limit=100`);
            if (res.data.success) setClients(res.data.data || []);
        } catch (err) { console.error(err); }
    };

    const fetchDepartmentsAndDesignations = async () => {
        try {
            let url = `/api/v1/employees?company_id=${processForm.company_id}&limit=500`;
            if (processForm.client_id) url += `&client_id=${processForm.client_id}`;
            const res = await Api.get(url);
            if (res.data.success) {
                const employees = res.data.data || [];
                // Extract Unique Depts
                const deptMap = new Map();
                employees.forEach(emp => {
                    if (emp.department_id && emp.department_name) deptMap.set(emp.department_id, { id: emp.department_id, name: emp.department_name });
                });
                setDepartments(Array.from(deptMap.values()));
                // Extract Unique Designations
                const desigMap = new Map();
                employees.forEach(emp => {
                    if (emp.designation_id && emp.designation_name) desigMap.set(emp.designation_id, { id: emp.designation_id, name: emp.designation_name });
                });
                setDesignations(Array.from(desigMap.values()));
            }
        } catch (err) { console.error(err); }
    };

    const fetchPayCycles = async (companyId) => {
        try {
            const res = await Api.get(`/api/v1/pay-cycles?company_id=${companyId}&active=true`);
            if (res.data.success) setPayCycles(res.data.data || []);
        } catch (err) { console.error(err); }
    };

    const fetchPayRunItems = async (payRunId) => {
        try {
            const res = await Api.get(`/api/v1/pay-runs/${payRunId}/items`);
            if (res.data.success) setPayrollData(res.data.data || []);
        } catch (err) { console.error(err); }
    };

    // ================= HANDLERS =================
    const handleViewDetail = (payRun) => {
        setSelectedPayRun(payRun);
        fetchPayRunItems(payRun.id);
        setView("detail");
    };

    const handleBackToList = () => {
        setView("list");
        setSelectedPayRun(null);
        setPayrollData([]);
        setSearchTerm("");
    };

    const openProcessModal = () => {
        setProcessForm({
            company_id: "", client_id: "", department_id: "", designation_id: "",
            year: today.getFullYear(), month: today.getMonth() + 1,
        });
        setShowProcessModal(true);
    };

    const handleProcessNew = async () => {
        if (!processForm.company_id) return Swal.fire("Required", "Please select a company", "warning");
        if (payCycles.length === 0) return Swal.fire("No Pay Cycle", "Please create a Pay Cycle first", "warning");

        setProcessing(true);
        try {
            // Create
            const createRes = await Api.post("/api/v1/pay-runs", {
                company_id: parseInt(processForm.company_id),
                pay_cycle_id: payCycles[0].id,
                year: processForm.year,
                month: processForm.month,
                run_name: `${months[processForm.month - 1]} ${processForm.year} Payroll`
            });
            if (!createRes.data.success) throw new Error(createRes.data.error);

            // Calculate
            const runId = createRes.data.data.id;
            await Api.post(`/api/v1/pay-runs/${runId}/calculate`, { force: true });

            Swal.fire({
                icon: "success", title: "Payroll Processed!",
                text: "Payslips calculated successfully",
                timer: 2000, showConfirmButton: false,
                background: "#ffffffcc", backdrop: `rgba(0,0,123,0.4)`
            });
            setShowProcessModal(false);
            fetchPayRuns();
        } catch (err) {
            Swal.fire("Error", err.message || "Failed to process", "error");
        } finally {
            setProcessing(false);
        }
    };

    const handleAutoGenerate = async () => {
        // Custom Swal with Glass theme
        const { value: formValues } = await Swal.fire({
            title: '<h3 class="text-xl font-bold text-slate-700">Auto-Generate Payroll</h3>',
            html: `
                <div class="flex flex-col gap-4 text-left">
                    <label class="text-xs font-bold text-slate-500 uppercase">Year</label>
                    <input id="swal-year" class="w-full p-3 rounded-lg border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500" type="number" value="${new Date().getFullYear()}">
                    <label class="text-xs font-bold text-slate-500 uppercase">Month</label>
                    <select id="swal-month" class="w-full p-3 rounded-lg border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500">
                        ${months.map((m, i) => `<option value="${i + 1}" ${i + 1 === new Date().getMonth() + 1 ? 'selected' : ''}>${m}</option>`).join('')}
                    </select>
                </div>
            `,
            showCancelButton: true,
            confirmButtonText: 'Generate',
            confirmButtonColor: '#6366f1',
            cancelButtonColor: '#94a3b8',
            customClass: { popup: 'rounded-2xl border border-white/50 backdrop-blur-xl bg-white/90 shadow-2xl' },
            preConfirm: () => [document.getElementById('swal-year').value, document.getElementById('swal-month').value]
        });

        if (formValues) {
            setProcessing(true);
            try {
                const res = await Api.post("/api/v1/pay-runs/auto-generate", { year: parseInt(formValues[0]), month: parseInt(formValues[1]) });
                if (res.data.success) {
                    Swal.fire({ icon: 'success', title: 'Complete', text: 'Auto-generation finished successfully.' });
                    fetchPayRuns();
                }
            } catch (err) {
                Swal.fire("Error", "Failed to generate", "error");
            } finally { setProcessing(false); }
        }
    };

    const handleDeletePayRun = async () => {
        if (!selectedPayRun) return;
        const result = await Swal.fire({
            title: "Delete Payroll?", text: "This action is irreversible.", icon: "warning",
            showCancelButton: true, confirmButtonColor: "#ef4444", confirmButtonText: "Delete",
            customClass: { popup: 'rounded-2xl border border-white/50 backdrop-blur-xl bg-white/90 shadow-2xl' }
        });
        if (result.isConfirmed) {
            try {
                await Api.delete(`/api/v1/pay-runs/${selectedPayRun.id}`);
                Swal.fire("Deleted", "Payroll sheet deleted.", "success");
                handleBackToList();
                fetchPayRuns();
            } catch (e) { Swal.fire("Error", "Could not delete", "error"); }
        }
    };

    const handleRecalculate = async () => {
        if (!selectedPayRun) return;
        setProcessing(true);
        try {
            await Api.post(`/api/v1/pay-runs/${selectedPayRun.id}/calculate`, { force: true });
            Swal.fire({ icon: "success", title: "Recalculated", timer: 1500, showConfirmButton: false });
            fetchPayRunItems(selectedPayRun.id);
        } catch (e) { Swal.fire("Error", "Failed to recalculate", "error"); }
        finally { setProcessing(false); }
    };

    const handleExportCSV = () => {
        if (payrollData.length === 0) return;
        const headers = ["Sr.No", "Emp Code", "Name", "Paid Days", "Gross", "PF", "ESI", "PT", "Deductions", "Net Salary"];
        const rows = payrollData.map((item, idx) => {
            const c = item.components || {};
            return [idx + 1, item.employee_code, item.employee_name, item.paid_days, item.gross, c.pf || 0, c.esi || 0, c.pt || 0, item.deductions, item.net].join(",");
        });
        const blob = new Blob([[headers.join(","), ...rows].join("\n")], { type: "text/csv" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `Payroll_${selectedPayRun?.run_name}.csv`;
        a.click();
    };

    const handleViewEmployee = async (item) => {
        setSelectedEmployeeItem(item);
        setView("employee");
        setLoadingPunches(true);
        setEmployeePunches([]);
        try {
            // Simple logic: just fetch the month of the payrun
            const res = await Api.get(`/api/v1/attendance/calendar`, {
                params: { employee_id: item.employee_id, year: selectedPayRun.year, month: selectedPayRun.month, include_punches: 1 }
            });
            if (res.data.success) {
                setEmployeePunches(res.data.data.days || []);
            }
        } catch (e) { console.error(e); }
        finally { setLoadingPunches(false); }
    };

    // ================= HELPERS =================
    const getStatusBadge = (status) => {
        const styles = {
            draft: "bg-slate-100/80 text-slate-500 border-slate-200",
            calculated: "bg-indigo-50/80 text-indigo-600 border-indigo-200",
            approved: "bg-emerald-50/80 text-emerald-600 border-emerald-200",
            locked: "bg-slate-800 text-white border-slate-900 shadow-lg shadow-slate-300",
        };
        return <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest border backdrop-blur-sm ${styles[status] || styles.draft}`}>{status || "DRAFT"}</span>;
    };

    const formatCurrency = (amount) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount || 0);

    const totals = payrollData.reduce((acc, item) => ({
        gross: acc.gross + (parseFloat(item.gross) || 0),
        deductions: acc.deductions + (parseFloat(item.deductions) || 0),
        net: acc.net + (parseFloat(item.net) || 0),
    }), { gross: 0, deductions: 0, net: 0 });

    return (
        <div className="min-h-screen relative bg-slate-50 font-sans text-slate-800 overflow-hidden">
            {/* Background Decor */}
            <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-indigo-200/30 blur-[100px]" />
            <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-rose-200/30 blur-[100px]" />
            <div className="absolute top-[20%] right-[20%] w-[20%] h-[20%] rounded-full bg-emerald-100/30 blur-[80px]" />

            <div className="relative z-10 max-w-[1600px] mx-auto p-4 md:p-8 space-y-8">
                <AnimatePresence mode="wait">
                    {/* LIST VIEW */}
                    {view === "list" && (
                        <PayRunList
                            key="list"
                            payRuns={payRuns}
                            loading={loading}
                            filterYear={filterYear}
                            setFilterYear={setFilterYear}
                            filterMonth={filterMonth}
                            setFilterMonth={setFilterMonth}
                            years={years}
                            months={months}
                            fetchPayRuns={fetchPayRuns}
                            handleAutoGenerate={handleAutoGenerate}
                            openProcessModal={openProcessModal}
                            getStatusBadge={getStatusBadge}
                            handleViewDetail={handleViewDetail}
                        />
                    )}

                    {/* DETAIL VIEW */}
                    {view === "detail" && selectedPayRun && (
                        <PayRunDetail
                            key="detail"
                            selectedPayRun={selectedPayRun}
                            payrollData={payrollData}
                            loading={loading}
                            processing={processing}
                            searchTerm={searchTerm}
                            setSearchTerm={setSearchTerm}
                            handleBackToList={handleBackToList}
                            handleRecalculate={handleRecalculate}
                            handleDeletePayRun={handleDeletePayRun}
                            handleExportCSV={handleExportCSV}
                            handleViewEmployee={handleViewEmployee}
                            getStatusBadge={getStatusBadge}
                            formatCurrency={formatCurrency}
                            totals={totals}
                        />
                    )}

                    {/* EMPLOYEE VIEW */}
                    {view === "employee" && selectedEmployeeItem && (
                        <EmployeePayslipView
                            key="employee"
                            selectedEmployeeItem={selectedEmployeeItem}
                            view={view}
                            setView={setView}
                            employeePunches={employeePunches}
                            loadingPunches={loadingPunches}
                            formatCurrency={formatCurrency}
                        />
                    )}
                </AnimatePresence>
            </div>

            {/* MODAL: Process New */}
            <AnimatePresence>
                {showProcessModal && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
                        <motion.div
                            initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }}
                            className="bg-white rounded-[32px] shadow-2xl w-full max-w-lg overflow-hidden border border-white/50"
                        >
                            <div className="p-8 bg-gradient-to-br from-indigo-600 to-violet-700 text-white relative overflow-hidden">
                                <div className="absolute top-[-50%] right-[-10%] w-64 h-64 bg-white/10 rounded-full blur-3xl"></div>
                                <h2 className="text-2xl font-black relative z-10">Start Pay Run</h2>
                                <p className="text-indigo-100 text-sm relative z-10">Calculate payroll for a specific period</p>
                                <button onClick={() => setShowProcessModal(false)} className="absolute top-6 right-6 p-2 bg-white/20 hover:bg-white/30 rounded-full backdrop-blur-md transition-all">
                                    <FiX />
                                </button>
                            </div>

                            <div className="p-8 space-y-6">
                                <div>
                                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Company</label>
                                    <select value={processForm.company_id} onChange={(e) => setProcessForm({ ...processForm, company_id: e.target.value })} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none transition-all">
                                        <option value="">Select Company</option>
                                        {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                    </select>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Month</label>
                                        <select value={processForm.month} onChange={(e) => setProcessForm({ ...processForm, month: parseInt(e.target.value) })} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none">
                                            {months.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Year</label>
                                        <select value={processForm.year} onChange={(e) => setProcessForm({ ...processForm, year: parseInt(e.target.value) })} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none">
                                            {years.map(y => <option key={y} value={y}>{y}</option>)}
                                        </select>
                                    </div>
                                </div>

                                {/* Advanced Filters Accordion (Optional details) */}
                                <div className="pt-4 border-t border-slate-100 grid grid-cols-2 gap-4">
                                    <select value={processForm.client_id} onChange={e => setProcessForm({ ...processForm, client_id: e.target.value })} className="w-full p-3 text-xs font-bold bg-white border border-slate-200 rounded-lg text-slate-500">
                                        <option value="">All Clients</option>
                                        {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                    </select>
                                    <select value={processForm.department_id} onChange={e => setProcessForm({ ...processForm, department_id: e.target.value })} className="w-full p-3 text-xs font-bold bg-white border border-slate-200 rounded-lg text-slate-500">
                                        <option value="">All Depts</option>
                                        {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                                    </select>
                                </div>

                                <button onClick={handleProcessNew} disabled={processing} className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-black text-lg shadow-xl shadow-indigo-200 transition-all flex justify-center items-center gap-3 mt-4">
                                    {processing ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div> : <FiCheck size={24} />}
                                    {processing ? "Calculating..." : "Process Payroll"}
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default PayrollSheet;