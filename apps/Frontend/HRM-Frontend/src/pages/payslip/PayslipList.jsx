import { useState, useEffect, useCallback } from "react";
import InfiniteScroll from "react-infinite-scroll-component";
import { FiSearch, FiDownload, FiEye, FiFileText } from "react-icons/fi";
import Api from "../../Api";

export default function PayslipList({
  companyId,
  year,
  month,
  searchTerm,
  onSearchChange,
  onViewPayslip,
  onDownloadPayslip,
}) {
  const [payslips, setPayslips] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [totalItems, setTotalItems] = useState(0);

  const limit = 20;

  const fetchPayslips = useCallback(
    async (pageNum = 1, isNewSearch = false) => {
      if (!companyId) return;

      try {
        setLoading(true);
        const response = await Api.get(
          `/api/v1/payroll/payslips/?company_id=${companyId}&year=${year}&month=${month}&page=${pageNum}&limit=${limit}`
        );

        if (response.data.success) {
          const items = response.data.data?.items || [];
          const total = response.data.data?.total || items.length;

          if (isNewSearch) {
            setPayslips(items);
          } else {
            setPayslips((prev) => [...prev, ...items]);
          }

          setTotalItems(total);
          setHasMore(items.length === limit);
          setPage(pageNum);
        }
      } catch (error) {
        console.error("Error fetching payslips:", error);
        setHasMore(false);
      } finally {
        setLoading(false);
      }
    },
    [companyId, year, month]
  );

  // Fetch initial data when company, year, or month changes
  useEffect(() => {
    if (companyId) {
      setPayslips([]);
      setPage(1);
      setHasMore(true);
      fetchPayslips(1, true);
    }
  }, [companyId, year, month, fetchPayslips]);

  // Filter payslips based on search term
  const filteredPayslips = payslips.filter(
    (payslip) =>
      payslip.employee_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      payslip.employee_code?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      payslip.department_name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const loadMore = () => {
    if (!loading && hasMore) {
      fetchPayslips(page + 1);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <div className="glass-card shadow-2xl shadow-slate-200/50 rounded-[32px] overflow-hidden border-slate-100">
      <div className="p-8">
        <div className="mb-8">
          <div className="relative group">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <FiSearch className="text-slate-400 group-hover:text-[#FF6B4A] transition-colors" size={20} />
            </div>
            <input
              type="text"
              placeholder="Search by name, employee code, or department..."
              value={searchTerm}
              onChange={(e) => onSearchChange(e.target.value)}
              className="pl-12 pr-4 py-4 w-full bg-slate-50 border border-slate-200 rounded-2xl text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#FF6B4A]/20 focus:border-[#FF6B4A] transition-all shadow-sm font-medium"
            />
          </div>
        </div>

        {/* Summary Stats */}
        {/* Summary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="p-6 bg-gradient-to-br from-blue-50 to-blue-100 rounded-[24px] border border-blue-200 shadow-sm relative overflow-hidden group hover:shadow-md transition-all">
            <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
              <FiFileText size={60} className="text-blue-600" />
            </div>
            <div className="text-sm font-bold text-blue-600 uppercase tracking-wider mb-2">
              Total Payslips
            </div>
            <div className="text-3xl font-black text-slate-800">
              {totalItems}
            </div>
          </div>
          <div className="p-6 bg-gradient-to-br from-emerald-50 to-emerald-100 rounded-[24px] border border-emerald-200 shadow-sm relative overflow-hidden group hover:shadow-md transition-all">
            <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
              <FiDownload size={60} className="text-emerald-600" />
            </div>
            <div className="text-sm font-bold text-emerald-600 uppercase tracking-wider mb-2">
              Total Gross Pay
            </div>
            <div className="text-3xl font-black text-slate-800">
              {formatCurrency(
                payslips.reduce((sum, p) => sum + (p.gross_pay || 0), 0)
              )}
            </div>
          </div>
          <div className="p-6 bg-gradient-to-br from-violet-50 to-violet-100 rounded-[24px] border border-violet-200 shadow-sm relative overflow-hidden group hover:shadow-md transition-all">
            <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
              <FiEye size={60} className="text-violet-600" />
            </div>
            <div className="text-sm font-bold text-violet-600 uppercase tracking-wider mb-2">
              Total Net Pay
            </div>
            <div className="text-3xl font-black text-slate-800">
              {formatCurrency(
                payslips.reduce((sum, p) => sum + (p.net_pay || 0), 0)
              )}
            </div>
          </div>
          <div className="p-6 bg-gradient-to-br from-amber-50 to-amber-100 rounded-[24px] border border-amber-200 shadow-sm relative overflow-hidden group hover:shadow-md transition-all">
            <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
              <FiSearch size={60} className="text-amber-600" />
            </div>
            <div className="text-sm font-bold text-amber-600 uppercase tracking-wider mb-2">
              Avg. Days Worked
            </div>
            <div className="text-3xl font-black text-slate-800">
              {payslips.length > 0
                ? (
                  payslips.reduce((sum, p) => sum + (p.days_worked || 0), 0) /
                  payslips.length
                ).toFixed(1)
                : 0}
            </div>
          </div>
        </div>

        {/* Payslips Table */}
        <div 
          id="scrollableDiv"
          className="overflow-auto h-[calc(100vh-380px)] min-h-[300px] rounded-2xl border border-slate-200 shadow-xl shadow-slate-200/50 bg-white/50 backdrop-blur-xl"
        >
          <InfiniteScroll
            dataLength={filteredPayslips.length}
            next={loadMore}
            hasMore={hasMore}
            loader={
              <div className="text-center py-6">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-slate-200 border-t-[#FF6B4A]"></div>
              </div>
            }
            endMessage={
              <div className="text-center py-6 border-t border-slate-100">
                <p className="text-slate-400 font-medium">
                  {filteredPayslips.length === 0
                    ? "No payslips found"
                    : "You have seen all payslips"}
                </p>
              </div>
            }
            scrollableTarget="scrollableDiv"
          >
            <table className="w-full">
              <thead className="bg-slate-50/80 sticky top-0 z-10 backdrop-blur-md border-b border-slate-200">
                <tr>
                  <th className="px-6 py-5 text-left text-[11px] font-bold text-slate-500 uppercase tracking-widest">
                    Employee Code
                  </th>
                  <th className="px-6 py-5 text-left text-[11px] font-bold text-slate-500 uppercase tracking-widest">
                    Employee Name
                  </th>
                  <th className="px-6 py-5 text-left text-[11px] font-bold text-slate-500 uppercase tracking-widest">
                    Department
                  </th>
                  <th className="px-6 py-5 text-left text-[11px] font-bold text-slate-500 uppercase tracking-widest">
                    Designation
                  </th>
                  <th className="px-6 py-5 text-center text-[11px] font-bold text-slate-500 uppercase tracking-widest">
                    Days Worked
                  </th>
                  <th className="px-6 py-5 text-right text-[11px] font-bold text-slate-500 uppercase tracking-widest">
                    Gross Pay
                  </th>
                  <th className="px-6 py-5 text-right text-[11px] font-bold text-slate-500 uppercase tracking-widest">
                    Net Pay
                  </th>
                  <th className="px-6 py-5 text-center text-[11px] font-bold text-slate-500 uppercase tracking-widest">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPayslips.map((payslip, index) => (
                  <tr
                    key={`${payslip.employee_id}-${index}`}
                    className="hover:bg-blue-50/50 transition-colors group"
                  >
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="p-2 bg-blue-50 rounded-xl mr-3 text-blue-500 group-hover:bg-blue-100 transition-colors">
                          <FiFileText className="w-4 h-4" />
                        </div>
                        <span className="font-bold text-slate-700">
                          {payslip.employee_code}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-slate-800 font-bold">
                        {payslip.employee_name}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="px-3 py-1 bg-slate-100 text-slate-600 rounded-lg text-xs font-bold border border-slate-200">
                        {payslip.department_name || '-'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-slate-500 text-sm font-medium">
                        {payslip.designation_name || '-'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <div className="inline-block">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-bold ${payslip.days_worked >= 20
                            ? "bg-emerald-50 text-emerald-600 border border-emerald-100"
                            : payslip.days_worked >= 15
                              ? "bg-amber-50 text-amber-600 border border-amber-100"
                              : "bg-rose-50 text-rose-600 border border-rose-100"
                            }`}
                        >
                          {payslip.days_worked}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <div className="text-slate-600 font-bold font-mono">
                        {formatCurrency(payslip.gross_pay)}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <div className="text-slate-800 font-black font-mono text-base">
                        {formatCurrency(payslip.net_pay)}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <div className="flex items-center justify-center space-x-2">
                        <button
                          onClick={() => onViewPayslip(payslip)}
                          className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all"
                          title="View Details"
                        >
                          <FiEye className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => onDownloadPayslip(payslip.id)}
                          className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-xl transition-all"
                          title="Download Payslip"
                        >
                          <FiDownload className="w-5 h-5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </InfiniteScroll>
        </div>

        {/* Loading State */}
        {loading && payslips.length === 0 && (
          <div className="text-center py-8">
            <div className="text-gray-500 dark:text-gray-400">
              Loading payslips...
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
