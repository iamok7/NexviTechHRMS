// src/pages/Employees/EmployeeBankDetails.jsx
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FiPlus,
  FiEdit,
  FiTrash2,
  FiCreditCard,
  FiCheckCircle,
  FiX
} from "react-icons/fi";
import Api from "../../Api";

const EmployeeBankDetails = ({ employeeId }) => {
  const [bankAccounts, setBankAccounts] = useState([]);
  const [openForm, setOpenForm] = useState(false);
  const [editingAccount, setEditingAccount] = useState(null);
  const [deleteDialog, setDeleteDialog] = useState(false);
  const [accountToDelete, setAccountToDelete] = useState(null);

  useEffect(() => {
    const fetchBankDetails = async () => {
      try {
        const response = await Api.get(`/api/v1/employees/${employeeId}/banks`);
        const data = await response?.data;
        if (data.success) {
          setBankAccounts(data.data);
        } else {
          setBankAccounts([]);
        }
      } catch (error) {
        console.error("Error fetching company details:", error);
        setBankAccounts([]);
      }
    };
    if (employeeId) fetchBankDetails();
  }, [employeeId]);

  const handleSave = async (bankData) => {
    try {
      if (editingAccount) {
        // ---- PUT ----
        const response = await Api.put(
          `/api/v1/employees/${employeeId}/banks/${editingAccount.id}`,
          bankData
        );

        if (response?.data?.success) {
          setBankAccounts((prev) =>
            prev.map((acc) =>
              acc.id === editingAccount.id ? response.data.data : acc
            )
          );
        }
      } else {
        // ---- POST ----
        const response = await Api.post(
          `/api/v1/employees/${employeeId}/banks`,
          bankData
        );

        if (response?.data?.success) {
          setBankAccounts((prev) => [...prev, response.data.data]);
        }
      }

      setOpenForm(false);
      setEditingAccount(null);
    } catch (error) {
      console.error("Error saving bank account:", error);
    }
  };

  const handleDelete = async () => {
    try {
      if (!accountToDelete) return;

      const response = await Api.delete(
        `/api/v1/employees/${employeeId}/banks/${accountToDelete}`
      );

      if (response?.data?.success) {
        setBankAccounts((prev) =>
          prev.filter((acc) => acc.id !== accountToDelete)
        );
      }

      setDeleteDialog(false);
      setAccountToDelete(null);
    } catch (error) {
      console.error("Error deleting bank account:", error);
    }
  };

  const setAsPrimary = async (accountId) => {
    try {
      const response = await Api.put(
        `/api/v1/employees/${employeeId}/banks/${accountId}`,
        { is_primary: true }
      );

      if (response?.data?.success) {
        setBankAccounts((prev) =>
          prev.map((acc) => ({
            ...acc,
            is_primary: acc.id === accountId,
          }))
        );
      }
    } catch (error) {
      console.error("Error setting primary bank account:", error);
    }
  };

  const BankForm = ({ open, onClose, account, onSave }) => {
    const [formData, setFormData] = useState({
      bank_name: "",
      ifsc: "",
      account_number: "",
      is_primary: false,
    });

    useEffect(() => {
      if (account) {
        setFormData({
          bank_name: account.bank_name || "",
          ifsc: account.ifsc || "",
          account_number: account.account_number || "",
          is_primary: account.is_primary || false,
        });
      } else {
        setFormData({
          bank_name: "",
          ifsc: "",
          account_number: "",
          is_primary: false,
        });
      }
    }, [account]);

    const handleSubmit = (e) => {
      e.preventDefault();
      onSave(formData);
    };

    const handleChange = (e) => {
      const { name, value, type, checked } = e.target;
      setFormData((prev) => ({
        ...prev,
        [name]: type === "checkbox" ? checked : value,
      }));
    };

    return (
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/20 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              className="bg-white/90 backdrop-blur-xl border border-white/60 rounded-3xl max-w-md w-full shadow-2xl relative"
            >
              <div className="flex items-center justify-between p-6 border-b border-slate-100">
                <h3 className="text-xl font-bold text-slate-800">
                  {account ? "Edit Bank Account" : "Add Bank Account"}
                </h3>
                <button
                  onClick={onClose}
                  className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all"
                >
                  <FiX className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-5">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                    Bank Name *
                  </label>
                  <input
                    type="text"
                    name="bank_name"
                    value={formData.bank_name}
                    onChange={handleChange}
                    required
                    className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                    IFSC Code *
                  </label>
                  <input
                    type="text"
                    name="ifsc"
                    value={formData.ifsc}
                    onChange={handleChange}
                    required
                    className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                    Account Number *
                  </label>
                  <input
                    type="text"
                    name="account_number"
                    value={formData.account_number}
                    onChange={handleChange}
                    required
                    className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium"
                  />
                </div>

                <div className="flex items-center space-x-3 p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <input
                    type="checkbox"
                    name="is_primary"
                    checked={formData.is_primary}
                    onChange={handleChange}
                    className="w-5 h-5 text-blue-500 rounded focus:ring-blue-500 border-gray-300"
                  />
                  <label className="text-sm font-bold text-slate-700">
                    Set as primary account
                  </label>
                </div>

                <div className="flex space-x-3 pt-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="flex-1 px-4 py-3 text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-xl transition-all font-bold border border-slate-200"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 px-4 py-3 bg-[#1D90D9] hover:bg-blue-600 text-white rounded-xl font-bold shadow-lg shadow-blue-200 transition-all"
                  >
                    {account ? "Update" : "Add"}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    );
  };

  return (
    <div className="h-full p-8 bg-white/40">
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-blue-50 text-blue-500 shadow-sm border border-blue-100">
            <FiCreditCard className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-black text-slate-800">Bank Details</h3>
        </div>

        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setOpenForm(true)}
          className="flex items-center space-x-2 bg-white hover:bg-slate-50 text-slate-600 border border-slate-200 px-4 py-2 rounded-xl text-sm font-bold shadow-sm transition-all"
        >
          <FiPlus className="w-4 h-4" />
          <span>Add Account</span>
        </motion.button>
      </div>

      <div className="space-y-4">
        {bankAccounts.map((account, index) => (
          <motion.div
            key={account.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="bg-white border border-slate-100 rounded-2xl p-5 hover:border-blue-200 hover:shadow-md transition-all group"
          >
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center space-x-2">
                <div className="p-1.5 rounded-lg bg-slate-50 text-slate-400 group-hover:bg-blue-50 group-hover:text-blue-500 transition-colors">
                  <FiCreditCard className="w-4 h-4" />
                </div>
                <span className="font-bold text-slate-700 text-sm">
                  {account.bank_name}
                </span>
                {account.is_primary && (
                  <span className="px-2 py-0.5 bg-emerald-50 text-emerald-600 text-[10px] uppercase font-bold tracking-wider rounded border border-emerald-100 flex items-center gap-1">
                    <FiCheckCircle className="w-3 h-3" />
                    <span>Primary</span>
                  </span>
                )}
              </div>
              <div className="flex space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                {!account.is_primary && (
                  <button
                    onClick={() => setAsPrimary(account.id)}
                    className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors text-xs font-bold"
                    title="Set Primary"
                  >
                    Set Primary
                  </button>
                )}
                <button
                  onClick={() => {
                    setEditingAccount(account);
                    setOpenForm(true);
                  }}
                  className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                >
                  <FiEdit className="w-4 h-4" />
                </button>
                <button
                  onClick={() => {
                    setAccountToDelete(account.id);
                    setDeleteDialog(true);
                  }}
                  className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                >
                  <FiTrash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="pl-9 grid grid-cols-2 gap-4">
              <div>
                <span className="text-[10px] uppercase tracking-widest text-slate-400 font-bold block mb-1">
                  Account Number
                </span>
                <span className="text-slate-700 font-mono text-sm font-bold">
                  {account.account_number}
                </span>
              </div>
              <div>
                <span className="text-[10px] uppercase tracking-widest text-slate-400 font-bold block mb-1">
                  IFSC Code
                </span>
                <span className="text-slate-700 font-mono text-sm font-bold">
                  {account.ifsc}
                </span>
              </div>
            </div>
          </motion.div>
        ))}

        {bankAccounts.length === 0 && (
          <div className="text-center py-10 border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50/50">
            <p className="text-slate-400 font-medium text-sm">No bank accounts added yet.</p>
          </div>
        )}
      </div>

      {/* Bank Form Modal */}
      <BankForm
        open={openForm}
        onClose={() => {
          setOpenForm(false);
          setEditingAccount(null);
        }}
        account={editingAccount}
        onSave={handleSave}
      />

      {/* Delete Confirmation */}
      <AnimatePresence>
        {deleteDialog && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/20 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-[24px] p-6 max-w-sm w-full border border-white/60 shadow-2xl text-center"
            >
              <div className="w-12 h-12 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4">
                <FiTrash2 className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-800 mb-2">
                Delete Account?
              </h3>
              <p className="text-slate-500 text-sm mb-6">
                Are you sure you want to delete this bank account? This action
                cannot be undone.
              </p>
              <div className="flex space-x-3 justify-center">
                <button
                  onClick={() => setDeleteDialog(false)}
                  className="px-4 py-2.5 text-slate-600 hover:bg-slate-50 rounded-xl font-bold transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDelete}
                  className="px-4 py-2.5 bg-red-500 hover:bg-red-600 text-white rounded-xl font-bold shadow-lg shadow-red-200"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default EmployeeBankDetails;
