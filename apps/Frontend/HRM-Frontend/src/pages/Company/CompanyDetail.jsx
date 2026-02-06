import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import Swal from "sweetalert2";
import {
  FiArrowLeft,
  FiPlus,
  FiSearch,
  FiMapPin,
  FiBriefcase,
  FiEdit,
  FiTrash2,
  FiExternalLink,
  FiX
} from "react-icons/fi";
import Api from "../../Api";

const CompanyDetail = () => {
  const [company, setCompany] = useState(null);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const { id } = useParams();

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [editingClient, setEditingClient] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    code: "",
    address: "",
    contact_person: "",
    contact_phone: "",
    is_active: true
  });

  const fetchCompanyDetails = async () => {
    try {
      const response = await Api.get(`/api/v1/master/companies/${id}`);
      const data = response?.data;
      if (data.success) {
        setCompany(data.data);
      }
    } catch (error) {
      console.error("Error fetching company details:", error);
    }
  };

  const fetchClients = async () => {
    try {
      const response = await Api.get(`/api/v1/clients?companyId=${id}&limit=100`);
      const data = response?.data;
      if (data.success) {
        setClients(data.data || []);
      }
    } catch (error) {
      console.error("Error fetching clients:", error);
    }
  };

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await Promise.all([fetchCompanyDetails(), fetchClients()]);
      setLoading(false);
    };
    if (id) loadData();
  }, [id]);

  const handleOpenModal = (client = null) => {
    if (client) {
      setEditingClient(client);
      setFormData({
        name: client.name,
        code: client.code || "",
        address: client.address || "",
        contact_person: client.contact_person || "",
        contact_phone: client.contact_phone || "",
        is_active: client.is_active
      });
    } else {
      setEditingClient(null);
      setFormData({
        name: "",
        code: "",
        address: "",
        contact_person: "",
        contact_phone: "",
        is_active: true
      });
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingClient(null);
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      Swal.fire("Error", "Client Name is required", "error");
      return;
    }

    try {
      const payload = { ...formData, company_id: parseInt(id) };
      let response;
      if (editingClient) {
        response = await Api.put(`/api/v1/clients/${editingClient.id}`, payload);
      } else {
        response = await Api.post("/api/v1/clients", payload);
      }

      if (response.data.success) {
        Swal.fire({
          icon: 'success',
          title: 'Success',
          text: `Client ${editingClient ? "updated" : "added"} successfully`,
          confirmButtonColor: '#6366f1',
          customClass: { popup: 'rounded-3xl shadow-xl border border-white/50 backdrop-blur-xl' }
        });
        fetchClients();
        handleCloseModal();
      }
    } catch (error) {
      console.error("Error saving client:", error);
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: error.response?.data?.error?.message || "Failed to save client",
        confirmButtonColor: '#6366f1'
      });
    }
  };

  const handleDeleteClient = async (clientId) => {
    Swal.fire({
      title: "Are you sure?",
      text: "You won't be able to revert this!",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#6366f1",
      cancelButtonColor: "#94a3b8",
      confirmButtonText: "Yes, delete it!",
      customClass: { popup: 'rounded-3xl shadow-xl border border-white/50 backdrop-blur-xl' }
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          await Api.delete(`/api/v1/clients/${clientId}`);
          Swal.fire({
            title: "Deleted!",
            text: "Client has been deleted.",
            icon: "success",
            confirmButtonColor: "#6366f1"
          });
          fetchClients();
        } catch (error) {
          Swal.fire({
            title: "Error!",
            text: "Failed to delete client",
            icon: "error",
            confirmButtonColor: "#6366f1"
          });
        }
      }
    });
  };

  const filteredClients = clients.filter(client =>
    client.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (client.code && client.code.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="min-h-screen p-4 md:p-8 font-sans text-slate-800 bg-slate-50 relative overflow-hidden">

      {/* Ambient Background Glows */}
      <div className="fixed top-[-10%] left-[-10%] w-[500px] h-[500px] bg-indigo-300/20 rounded-full blur-[120px] pointer-events-none" />
      <div className="fixed bottom-[10%] right-[-5%] w-[600px] h-[600px] bg-violet-300/20 rounded-full blur-[120px] pointer-events-none" />

      <div className="max-w-7xl mx-auto space-y-8 relative z-10">

        {/* Header Breadcrumb & Actions */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 animate-fade-in-up">
          <div className="space-y-4">
            <Link
              to="/companies"
              className="inline-flex items-center gap-2 text-slate-400 hover:text-indigo-600 transition-colors font-bold text-sm"
            >
              <FiArrowLeft /> Back to Companies
            </Link>

            <div className="flex items-center gap-4">
              <div className="p-4 rounded-2xl bg-white/60 backdrop-blur-md shadow-sm border border-white/60 hidden md:block">
                <FiBriefcase className="w-8 h-8 text-indigo-500" />
              </div>
              <div>
                <h1 className="text-4xl font-black text-slate-900 tracking-tight">
                  {company ? company.name : "Loading..."}
                </h1>
                <div className="flex items-center gap-3 mt-2">
                  {company?.code && (
                    <span className="px-2 py-0.5 rounded text-[10px] bg-indigo-50 text-indigo-500 font-bold border border-indigo-100 uppercase tracking-widest">
                      {company.code}
                    </span>
                  )}
                  <span className="text-slate-400 text-sm font-bold">Business Detail View</span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4 w-full md:w-auto">
            <div className="relative group w-full md:w-72">
              <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
              <input
                type="text"
                placeholder="Search clients..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-3.5 bg-white/40 backdrop-blur-xl border border-white/50 rounded-2xl text-slate-700 text-sm font-medium placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all shadow-sm hover:shadow-md"
              />
            </div>

            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => handleOpenModal()}
              className="flex items-center gap-2 px-6 py-3.5 bg-gradient-to-r from-indigo-500 to-violet-600 text-white rounded-2xl shadow-[0_4px_20px_rgba(99,102,241,0.3)] hover:shadow-[0_8px_25px_rgba(99,102,241,0.4)] transition-all font-bold text-sm whitespace-nowrap"
            >
              <FiPlus className="text-lg" />
              <span>Add Client</span>
            </motion.button>
          </div>
        </div>

        {/* Content */}
        {loading ? (
          <div className="flex justify-center items-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-500"></div>
          </div>
        ) : filteredClients.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 bg-white/40 backdrop-blur-xl border border-white/60 rounded-[32px] shadow-sm">
            <div className="w-24 h-24 bg-white rounded-full flex items-center justify-center mb-6 text-indigo-300 shadow-md">
              <FiBriefcase className="text-4xl" />
            </div>
            <h3 className="text-xl font-bold text-slate-800">No Clients Found</h3>
            <p className="text-slate-500 mt-2 max-w-sm text-center font-medium">
              Get started by adding a work site or client branch for this business unit.
            </p>
            <button
              onClick={() => handleOpenModal()}
              className="mt-8 px-8 py-3 bg-white text-indigo-600 border border-indigo-100 rounded-2xl font-bold text-sm hover:bg-indigo-50 transition-all shadow-sm"
            >
              Add Your First Client
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <AnimatePresence>
              {filteredClients.map((client, index) => (
                <motion.div
                  key={client.id}
                  layout
                  initial={{ opacity: 0, scale: 0.9, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9, y: 20 }}
                  transition={{ duration: 0.3, delay: index * 0.05 }}
                  className="group relative"
                >
                  <div className="h-full bg-white/60 backdrop-blur-2xl border border-white/40 p-6 rounded-[32px] hover:bg-white/80 transition-all duration-300 relative overflow-hidden shadow-[0_8px_32px_0_rgba(31,38,135,0.05)] hover:shadow-[0_12px_40px_0_rgba(99,102,241,0.15)] ring-1 ring-white/20 flex flex-col justify-between">

                    {/* Hover Gradient */}
                    <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-400/10 rounded-full blur-2xl translate-x-10 -translate-y-10 group-hover:bg-indigo-400/20 transition-all duration-500" />


                    {/* Header Actions */}
                    <div className="absolute top-6 right-6 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity z-20">
                      <button
                        onClick={(e) => { e.stopPropagation(); handleOpenModal(client); }}
                        className="p-2 rounded-xl bg-white/80 hover:bg-indigo-50 text-slate-400 hover:text-indigo-600 shadow-sm transition-all"
                      >
                        <FiEdit size={14} />
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); handleDeleteClient(client.id); }}
                        className="p-2 rounded-xl bg-white/80 hover:bg-rose-50 text-slate-400 hover:text-rose-500 shadow-sm transition-all"
                      >
                        <FiTrash2 size={14} />
                      </button>
                    </div>

                    <Link to={`/companies/${id}/clients/${client.id}`} className="block h-full relative z-10">
                      <div className="flex items-center gap-4 mb-6">
                        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-50 to-violet-50 text-indigo-500 flex items-center justify-center shadow-inner border border-white/50 group-hover:scale-110 transition-transform">
                          <FiBriefcase className="w-7 h-7" />
                        </div>
                        <div>
                          <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider mb-1 border ${client.is_active ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-rose-50 text-rose-500 border-rose-100'}`}>
                            {client.is_active ? 'Active' : 'Inactive'}
                          </span>
                          <h3 className="text-xl font-bold text-slate-800 leading-tight group-hover:text-indigo-600 transition-colors">{client.name}</h3>
                        </div>
                      </div>

                      {client.code && (
                        <div className="mb-4">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest bg-slate-100/50 px-2 py-1 rounded border border-slate-200/50">
                            {client.code}
                          </span>
                        </div>
                      )}

                      <div className="mt-auto pt-6 border-t border-slate-100/50 space-y-3">
                        <div className="flex items-start gap-2 text-slate-500 text-sm font-medium">
                          <FiMapPin className="mt-1 shrink-0 text-indigo-300" />
                          <span className="line-clamp-2">{client.address || "No address provided"}</span>
                        </div>

                        <div className="flex items-center justify-between text-xs font-bold text-indigo-600 pt-2">
                          <span className="group-hover:translate-x-1 transition-transform flex items-center gap-1">
                            VIEW DETAILS
                          </span>
                          <FiExternalLink className="opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>
                      </div>
                    </Link>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Manual Modal (Liquid Glass Style) */}
      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="absolute inset-0 bg-indigo-900/20 backdrop-blur-sm"
              onClick={handleCloseModal}
            />
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              className="relative bg-white/90 backdrop-blur-2xl border border-white/50 w-full max-w-lg p-8 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.2)] rounded-[32px] overflow-hidden"
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-black text-slate-800">
                  {editingClient ? "Edit Client" : "Add New Client"}
                </h2>
                <button
                  onClick={handleCloseModal}
                  className="p-2 bg-slate-50 hover:bg-slate-100 rounded-full text-slate-400 transition-colors"
                >
                  <FiX className="w-6 h-6" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid grid-cols-2 gap-5">
                  <div className="col-span-2">
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Client Name *</label>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-bold"
                      placeholder="e.g. Hyundai"
                      autoFocus
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Client Code</label>
                    <input
                      type="text"
                      name="code"
                      value={formData.code}
                      onChange={handleChange}
                      className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all uppercase font-mono font-bold"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Address</label>
                  <textarea
                    name="address"
                    value={formData.address}
                    onChange={handleChange}
                    rows="3"
                    className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-medium resize-none shadow-sm"
                    placeholder="Work site address"
                  />
                </div>

                <div className="grid grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Contact Person</label>
                    <input
                      type="text"
                      name="contact_person"
                      value={formData.contact_person}
                      onChange={handleChange}
                      className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Phone</label>
                    <input
                      type="text"
                      name="contact_phone"
                      value={formData.contact_phone}
                      onChange={handleChange}
                      className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-medium"
                    />
                  </div>
                </div>

                <div className="flex items-center space-x-3 pt-2 p-4 rounded-xl bg-slate-50 border border-slate-100">
                  <input
                    type="checkbox"
                    name="is_active"
                    checked={formData.is_active}
                    onChange={handleChange}
                    id="is_active"
                    className="w-5 h-5 text-indigo-500 rounded focus:ring-indigo-500 border-slate-300"
                  />
                  <label htmlFor="is_active" className="text-sm font-bold text-slate-700 cursor-pointer select-none">
                    Active Status
                  </label>
                </div>

                <div className="flex space-x-4 pt-4">
                  <button
                    type="button"
                    onClick={handleCloseModal}
                    className="flex-1 px-4 py-3.5 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-all font-bold border border-slate-200"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 px-4 py-3.5 bg-gradient-to-r from-indigo-500 to-violet-600 hover:shadow-lg hover:shadow-indigo-500/30 text-white rounded-xl transition-all font-bold tracking-wide"
                  >
                    Save Client
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default CompanyDetail;
