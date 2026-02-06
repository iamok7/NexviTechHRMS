// src/components/Compliance/Compliance.js
import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { FiPlus, FiSearch, FiFilter, FiHome } from "react-icons/fi";
import Api from "../../Api";
import ComplianceCard from "./ComplianceCard";
import CreateCompliance from "./CreateCompliance";
import ComplianceDetails from "./ComplianceDetails";

const Compliance = () => {
  const [complianceConfigs, setComplianceConfigs] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCompany, setSelectedCompany] = useState("all");
  const [selectedType, setSelectedType] = useState("all");
  const [selectedState, setSelectedState] = useState("all");
  const [statusFilter, setStatusFilter] = useState("active");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedCompliance, setSelectedCompliance] = useState(null);

  useEffect(() => {
    fetchCompanies();
  }, []);

  useEffect(() => {
    if (companies.length > 0) {
      fetchComplianceConfigs();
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

  const fetchComplianceConfigs = async () => {
    try {
      setLoading(true);

      let url = "/api/v1/compliance/stat-config";
      if (selectedCompany !== "all") {
        url += `?company_id=${selectedCompany}`;
      }

      const res = await Api.get(url);

      // ✅ Safely handle nested structure
      const dataList = res?.data?.data ?? [];

      if (Array.isArray(dataList)) {
        setComplianceConfigs(dataList);
      } else {
        setComplianceConfigs([]);
      }
    } catch (error) {
      console.error("Error fetching compliance configurations:", error);
      setComplianceConfigs([]);
    } finally {
      setLoading(false);
    }
  };

  const filteredConfigs = complianceConfigs.filter((config) => {
    // 🔍 Search by code instead of "type"
    const matchesSearch = config.code
      ?.toLowerCase()
      .includes(searchTerm.toLowerCase());

    // 🔍 Company filter — if your API doesn't return company_id, skip filtering
    const matchesCompany =
      selectedCompany === "all"
        ? true
        : config.company_id === parseInt(selectedCompany);

    // 🔍 Type filter — maybe infer from code prefix (PF/ESI/PT)
    const inferredType = config.code?.split("_V2_")[1]; // => 'ESI', 'PF', 'PT'
    const matchesType =
      selectedType === "all" ? true : inferredType === selectedType;

    // 🔍 State filter — only PT config has a state in value.state
    const matchesState =
      selectedState === "all"
        ? true
        : config.value?.state === selectedState ||
          (!config.value?.state && selectedState === "all");

    // 🔍 Status (active vs inactive)
    const isActive =
      !config.effective_to || new Date(config.effective_to) > new Date();

    const matchesStatus =
      statusFilter === "all"
        ? true
        : statusFilter === "active"
        ? isActive
        : !isActive;

    // ✅ Return combined filters
    return (
      matchesSearch &&
      matchesCompany &&
      matchesType &&
      matchesState &&
      matchesStatus
    );
  });

  const handleCreateSuccess = () => {
    fetchComplianceConfigs();
    setShowCreateModal(false);
  };

  const openDetailsModal = (compliance) => {
    setSelectedCompliance(compliance);
    setShowDetailsModal(true);
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Compliance Management
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Manage statutory compliance configurations (PF, ESI, PT, LWF)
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
                  placeholder="Search configurations..."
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

              {/* Type Filter */}
              <div className="flex items-center space-x-2">
                <FiFilter className="text-gray-400" />
                <select
                  value={selectedType}
                  onChange={(e) => setSelectedType(e.target.value)}
                  className="px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-2xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="all">All Types</option>
                  <option value="PF">PF</option>
                  <option value="ESI">ESI</option>
                  <option value="PT">PT</option>
                  <option value="LWF">LWF</option>
                </select>
              </div>

              {/* State Filter */}
              <div className="flex items-center space-x-2">
                <FiFilter className="text-gray-400" />
                <select
                  value={selectedState}
                  onChange={(e) => setSelectedState(e.target.value)}
                  className="px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-2xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="all">All States</option>
                  <option value="MH">Maharashtra</option>
                  <option value="DL">Delhi</option>
                  <option value="KA">Karnataka</option>
                  <option value="TN">Tamil Nadu</option>
                  <option value="UP">Uttar Pradesh</option>
                </select>
              </div>

              {/* Status Filter */}
              <div className="flex items-center space-x-2">
                <FiFilter className="text-gray-400" />
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-2xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="all">All Status</option>
                  <option value="active">Active Only</option>
                  <option value="expired">Expired Only</option>
                </select>
              </div>
            </div>

            {/* Create Button */}
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setShowCreateModal(true)}
              className="flex items-center space-x-2 bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-2xl transition-colors w-full lg:w-auto justify-center"
            >
              <FiPlus className="w-4 h-4" />
              <span>Create Configuration</span>
            </motion.button>
          </div>
        </div>

        {/* Compliance Grid */}
        {loading ? (
          <div className="text-center py-12">
            <div className="text-gray-400 dark:text-gray-500 text-lg">
              Loading compliance configurations...
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredConfigs.map((config, index) => (
              <ComplianceCard
                key={config.id}
                compliance={config}
                companies={companies}
                onEdit={() => openDetailsModal(config)}
                onViewDetails={() => openDetailsModal(config)}
              />
            ))}
          </div>
        )}

        {/* Empty State */}
        {!loading && filteredConfigs.length === 0 && (
          <div className="text-center py-12">
            <div className="text-gray-400 dark:text-gray-500 text-lg mb-4">
              {searchTerm ||
              selectedCompany !== "all" ||
              selectedType !== "all" ||
              selectedState !== "all" ||
              statusFilter !== "all"
                ? "No compliance configurations match your search criteria"
                : "No compliance configurations found"}
            </div>
            {searchTerm ||
            selectedCompany !== "all" ||
            selectedType !== "all" ||
            selectedState !== "all" ||
            statusFilter !== "all" ? (
              <button
                onClick={() => {
                  setSearchTerm("");
                  setSelectedCompany("all");
                  setSelectedType("all");
                  setSelectedState("all");
                  setStatusFilter("all");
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
                Create Your First Configuration
              </button>
            )}
          </div>
        )}
      </div>

      {/* Modals */}
      <CreateCompliance
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSave={handleCreateSuccess}
        companies={companies}
      />

      <ComplianceDetails
        open={showDetailsModal}
        onClose={() => {
          setShowDetailsModal(false);
          setSelectedCompliance(null);
        }}
        compliance={selectedCompliance}
        companies={companies}
      />
    </div>
  );
};

export default Compliance;
