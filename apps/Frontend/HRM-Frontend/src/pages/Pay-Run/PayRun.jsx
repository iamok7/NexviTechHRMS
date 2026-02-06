// src/components/PayRun/PayRun.js
import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  FiPlus,
  FiSearch,
  FiFilter,
  FiHome,
  FiRefreshCw,
} from "react-icons/fi";
import Api from "../../Api";
import PayRunCard from "./PayRunCard";
import CreatePayRun from "./CreatePayRun";
import PayRunDetails from "./PayRunDetails";

const PayRun = () => {
  const [payRuns, setPayRuns] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCompany, setSelectedCompany] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedPayRun, setSelectedPayRun] = useState(null);

  useEffect(() => {
    fetchCompanies();
  }, []);

  useEffect(() => {
    if (companies.length > 0) {
      fetchPayRuns();
    }
  }, [selectedCompany, companies]);

  const fetchCompanies = async () => {
    try {
      const response = await Api.get(
        "/api/v1/master/companies?page=1&limit=20"
      );
      if (response.data.success) {
        setCompanies(response.data.data || []);
      }
    } catch (error) {
      console.error("Error fetching companies:", error);
      setCompanies([]);
    }
  };

  const fetchPayRuns = async () => {
    try {
      setLoading(true);
      let url = "/api/v1/pay-runs";

      const params = [];
      if (selectedCompany !== "all") {
        params.push(`company_id=${selectedCompany}`);
      }
      if (selectedStatus !== "all") {
        params.push(`status=${selectedStatus}`);
      }

      if (params.length > 0) {
        url += `?${params.join("&")}`;
      }

      const response = await Api.get(url);
      console.log(response);

      if (response.data.success) {
        setPayRuns(response.data.data || []);
      } else {
        setPayRuns([]);
      }
    } catch (error) {
      console.error("Error fetching pay runs:", error);
      setPayRuns([]);
    } finally {
      setLoading(false);
    }
  };

  //   const filteredPayRuns = [
  //     {
  //       approved_at: null,
  //       calculated_at: null,
  //       company_id: 1,
  //       created_at: "2025-11-04T13:22:55.713202",
  //       id: 1,
  //       locked_at: null,
  //       note: null,
  //       pay_cycle_id: 2,
  //       pay_cycle_name: null,
  //       period_end: "2025-08-31",
  //       period_start: "2025-08-01",
  //       status: "approved",
  //       totals: null,
  //     },
  //   ];

  const filteredPayRuns = payRuns.filter((run) => {
    const matchesSearch =
      run.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      run.id?.toString().includes(searchTerm);

    const matchesCompany =
      selectedCompany === "all"
        ? true
        : run.company_id === parseInt(selectedCompany);

    const matchesStatus =
      selectedStatus === "all" ? true : run.status === selectedStatus;

    return matchesSearch && matchesCompany && matchesStatus;
  });

  const handleCreateSuccess = () => {
    fetchPayRuns();
    setShowCreateModal(false);
  };

  const handleActionComplete = () => {
    fetchPayRuns(); // Refresh the list
    if (selectedPayRun) {
      // Refresh the selected pay run details
      Api.get(`/api/v1/pay-runs/${selectedPayRun.id}`)
        .then((response) => {
          if (response.data.success) {
            setSelectedPayRun(response.data.data);
          }
        })
        .catch((error) => {
          console.error("Error refreshing pay run:", error);
        });
    }
  };

  const openDetailsModal = (payRun) => {
    setSelectedPayRun(payRun);
    setShowDetailsModal(true);
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Pay Run Management
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Manage payroll runs, calculations, and approvals
          </p>
        </div>

        {/* Controls */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-6 mb-6">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
            {/* Search and Filters */}
            <div className="flex flex-col lg:flex-row gap-4 w-full lg:w-auto">
              {/* Search */}
              <div className="relative w-full lg:w-64">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <FiSearch className="text-gray-400" />
                </div>
                <input
                  type="text"
                  placeholder="Search pay runs..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 pr-4 py-2 w-full bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-2xl text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              {/* Company Filter */}
              <div className="flex items-center space-x-2">
                <FiHome className="text-gray-400" />
                <select
                  value={selectedCompany}
                  onChange={(e) => setSelectedCompany(e.target.value)}
                  className="px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-2xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="all">All Companies</option>
                  {companies.map((company) => (
                    <option key={company.id} value={company.id}>
                      {company.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Status Filter */}
              <div className="flex items-center space-x-2">
                <FiFilter className="text-gray-400" />
                <select
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  className="px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-2xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="all">All Status</option>
                  <option value="draft">Draft</option>
                  <option value="calculated">Calculated</option>
                  <option value="approved">Approved</option>
                  <option value="locked">Locked</option>
                </select>
              </div>

              {/* Refresh Button */}
              <button
                onClick={fetchPayRuns}
                className="flex items-center space-x-2 px-3 py-2 bg-gray-500 hover:bg-gray-600 text-white rounded-2xl transition-colors"
              >
                <FiRefreshCw className="w-4 h-4" />
                <span>Refresh</span>
              </button>
            </div>

            {/* Create Button */}
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setShowCreateModal(true)}
              className="flex items-center space-x-2 bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-2xl transition-colors w-full lg:w-auto justify-center"
            >
              <FiPlus className="w-4 h-4" />
              <span>Create Pay Run</span>
            </motion.button>
          </div>
        </div>

        {/* Pay Runs Grid */}
        {loading ? (
          <div className="text-center py-12">
            <div className="text-gray-400 dark:text-gray-500 text-lg">
              Loading pay runs...
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredPayRuns.map((payRun, index) => (
              <PayRunCard
                key={payRun.id}
                payRun={payRun}
                companies={companies}
                onEdit={() => openDetailsModal(payRun)}
                onViewDetails={() => openDetailsModal(payRun)}
              />
            ))}
          </div>
        )}

        {/* Empty State */}
        {!loading && filteredPayRuns.length === 0 && (
          <div className="text-center py-12">
            <div className="text-gray-400 dark:text-gray-500 text-lg mb-4">
              {searchTerm ||
              selectedCompany !== "all" ||
              selectedStatus !== "all"
                ? "No pay runs match your search criteria"
                : "No pay runs found"}
            </div>
            {searchTerm ||
            selectedCompany !== "all" ||
            selectedStatus !== "all" ? (
              <button
                onClick={() => {
                  setSearchTerm("");
                  setSelectedCompany("all");
                  setSelectedStatus("all");
                }}
                className="bg-gray-500 hover:bg-gray-600 text-white px-6 py-3 rounded-2xl transition-colors"
              >
                Clear Filters
              </button>
            ) : (
              <button
                onClick={() => setShowCreateModal(true)}
                className="bg-blue-500 hover:bg-blue-600 text-white px-6 py-3 rounded-2xl transition-colors"
              >
                Create Your First Pay Run
              </button>
            )}
          </div>
        )}
      </div>

      {/* Modals */}
      <CreatePayRun
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSave={handleCreateSuccess}
        companies={companies}
      />

      <PayRunDetails
        open={showDetailsModal}
        onClose={() => {
          setShowDetailsModal(false);
          setSelectedPayRun(null);
        }}
        payRun={selectedPayRun}
        companies={companies}
        onActionComplete={handleActionComplete}
      />
    </div>
  );
};

export default PayRun;
