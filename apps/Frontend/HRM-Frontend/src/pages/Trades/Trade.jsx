// src/components/Trade/Trade.js
import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { FiPlus, FiSearch, FiFilter } from "react-icons/fi";
import Api from "../../Api";
import TradeCard from "./TradeCard";
import CreateTrade from "./CreateTrade";
import EditTrade from "./EditTrade";
import EditTradeRates from "./EditTradeRates";
import TradeDetails from "./TradeDetails";

const Trade = () => {
  const [trades, setTrades] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showRatesModal, setShowRatesModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedTrade, setSelectedTrade] = useState(null);
  const [activeFilter, setActiveFilter] = useState("all"); // all, active, inactive

  useEffect(() => {
    fetchTrades();
  }, []);

  const fetchTrades = async () => {
    try {
      setLoading(true);
      const response = await Api.get("/api/v1/trades?page=1&size=20");

      if (response.data.success) {
        setTrades(response.data.data || []);
      } else {
        setTrades([]);
      }
    } catch (error) {
      console.error("Error fetching trades:", error);
      setTrades([]);
    } finally {
      setLoading(false);
    }
  };

  const filteredTrades = trades.filter((trade) => {
    const matchesSearch =
      trade.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      trade.code.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesFilter =
      activeFilter === "all"
        ? true
        : activeFilter === "active"
        ? trade.is_active
        : !trade.is_active;

    return matchesSearch && matchesFilter;
  });

  const handleCreateSuccess = () => {
    fetchTrades();
    setShowCreateModal(false);
  };

  const handleEditSuccess = () => {
    fetchTrades();
    setShowEditModal(false);
    setSelectedTrade(null);
  };

  const handleRatesSuccess = () => {
    fetchTrades();
    setShowRatesModal(false);
    setSelectedTrade(null);
  };

  const openEditModal = (trade) => {
    setSelectedTrade(trade);
    setShowEditModal(true);
  };

  const openRatesModal = (trade) => {
    setSelectedTrade(trade);
    setShowRatesModal(true);
  };

  const openDetailsModal = (trade) => {
    setSelectedTrade(trade);
    setShowDetailsModal(true);
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Trade Management
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Manage trade categories, rates, and wage configurations
          </p>
        </div>

        {/* Controls */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-6 mb-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            {/* Search and Filters */}
            <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
              {/* Search */}
              <div className="relative w-full sm:w-64">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <FiSearch className="text-gray-400" />
                </div>
                <input
                  type="text"
                  placeholder="Search trades..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 pr-4 py-2 w-full bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-2xl text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              {/* Filter */}
              <div className="flex items-center space-x-2">
                <FiFilter className="text-gray-400" />
                <select
                  value={activeFilter}
                  onChange={(e) => setActiveFilter(e.target.value)}
                  className="px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-2xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="all">All Trades</option>
                  <option value="active">Active Only</option>
                  <option value="inactive">Inactive Only</option>
                </select>
              </div>
            </div>

            {/* Create Button */}
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setShowCreateModal(true)}
              className="flex items-center space-x-2 bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-2xl transition-colors w-full sm:w-auto justify-center"
            >
              <FiPlus className="w-4 h-4" />
              <span>Create Trade</span>
            </motion.button>
          </div>
        </div>

        {/* Trades Grid */}
        {loading ? (
          <div className="text-center py-12">
            <div className="text-gray-400 dark:text-gray-500 text-lg">
              Loading trades...
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredTrades.map((trade, index) => (
              <TradeCard
                key={trade.id}
                trade={trade}
                onEdit={() => openEditModal(trade)}
                onEditRates={() => openRatesModal(trade)}
                onViewDetails={() => openDetailsModal(trade)}
              />
            ))}
          </div>
        )}

        {/* Empty State */}
        {!loading && filteredTrades.length === 0 && (
          <div className="text-center py-12">
            <div className="text-gray-400 dark:text-gray-500 text-lg mb-4">
              {searchTerm || activeFilter !== "all"
                ? "No trades match your search criteria"
                : "No trades found"}
            </div>
            {!searchTerm && activeFilter === "all" && (
              <button
                onClick={() => setShowCreateModal(true)}
                className="bg-blue-500 hover:bg-blue-600 text-white px-6 py-3 rounded-2xl transition-colors"
              >
                Create Your First Trade
              </button>
            )}
          </div>
        )}
      </div>

      {/* Modals */}
      <CreateTrade
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSave={handleCreateSuccess}
      />

      <EditTrade
        open={showEditModal}
        onClose={() => {
          setShowEditModal(false);
          setSelectedTrade(null);
        }}
        trade={selectedTrade}
        onSave={handleEditSuccess}
      />

      <EditTradeRates
        open={showRatesModal}
        onClose={() => {
          setShowRatesModal(false);
          setSelectedTrade(null);
        }}
        trade={selectedTrade}
        onSave={handleRatesSuccess}
      />

      <TradeDetails
        open={showDetailsModal}
        onClose={() => {
          setShowDetailsModal(false);
          setSelectedTrade(null);
        }}
        trade={selectedTrade}
      />
    </div>
  );
};

export default Trade;
