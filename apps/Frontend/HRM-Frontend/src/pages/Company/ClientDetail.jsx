// src/pages/Companies/ClientDetail.jsx
import { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import Swal from "sweetalert2";
import {
  FiArrowLeft,
  FiEdit,
  FiTrash2,
  FiPlus,
  FiUsers,
  FiMapPin,
  FiBriefcase,
  FiAward,
  FiLayers,
  FiCalendar,
  FiClock,
  FiBox,
  FiChevronRight
} from "react-icons/fi";
import Api from "../../Api";
import EmployeeList from "../Employees/EmployeeList";

/* Simple Tab Component - Updated for Liquid Glass Theme */
const TabButton = ({ id, label, icon: Icon, active, onClick }) => (
  <button
    onClick={() => onClick(id)}
    className={`flex items-center space-x-2 px-5 py-3 rounded-2xl transition-all font-bold text-xs tracking-wide relative overflow-hidden ${active
      ? "text-white shadow-[0_8px_20px_-6px_rgba(99,102,241,0.5)] scale-105 z-10 ring-1 ring-white/20"
      : "bg-white/40 text-slate-500 hover:text-indigo-600 hover:bg-white/60 border border-white/50 hover:border-indigo-200"
      }`}
  >
    {active && (
      <div className="absolute inset-0 bg-gradient-to-r from-indigo-500 to-violet-600 z-0" />
    )}
    <div className="relative z-10 flex items-center space-x-2">
      {Icon && <Icon className={`w-4 h-4 ${active ? "text-indigo-100" : "text-slate-400 group-hover:text-indigo-500"}`} />}
      <span>{label}</span>
    </div>
  </button>
);

const ClientDetail = () => {
  const { id, clientId } = useParams(); // id=companyId
  const navigate = useNavigate();

  const [client, setClient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("employees");

  // Master Data States (for Client Context)
  const [locations, setLocations] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [designations, setDesignations] = useState([]);
  const [grades, setGrades] = useState([]);
  const [shifts, setShifts] = useState([]);
  const [holidays, setHolidays] = useState([]);
  const [weeklyOffs, setWeeklyOffs] = useState([]);

  // Fetch Logic
  const fetchClientDetails = async () => {
    try {
      if (!clientId) return;
      const response = await Api.get(`/api/v1/clients/${clientId}`);
      if (response?.data?.success) {
        setClient(response.data.data);
      }
    } catch (error) {
      console.error("Error fetching client details:", error);
      Swal.fire("Error", "Failed to load client details", "error");
      navigate(`/companies/${id}`);
    }
  };

  const fetchData = async (endpoint, setter, params = {}) => {
    try {
      // Default params: filtered by company and client, active only
      const defaultParams = {
        company_id: id,
        client_id: clientId,
        is_active: true,
        page: 1,
        limit: 100
      };

      // Merge defaults with overrides
      const merged = { ...defaultParams, ...params };

      const query = new URLSearchParams();
      Object.keys(merged).forEach(key => {
        if (merged[key] !== null && merged[key] !== undefined && merged[key] !== "") {
          query.append(key, merged[key]);
        }
      });

      const res = await Api.get(`${endpoint}?${query.toString()}`);
      if (res?.data?.success) {
        // Handle both simple array or paginated response
        const list = Array.isArray(res.data.data) ? res.data.data : (res.data.data?.data || []);
        setter(list);
      }
    } catch (err) {
      console.error(`Error fetching ${endpoint}:`, err);
      setter([]);
    }
  };

  const loadAllData = async () => {
    setLoading(true);
    await Promise.allSettled([
      fetchClientDetails(),
      fetchData("/api/v1/master/locations", setLocations),
      fetchData("/api/v1/master/departments", setDepartments),
      // Fetch Designations without client_id filter to show all company designations
      fetchData("/api/v1/master/designations", setDesignations, { client_id: "" }),
      // Also fetch Grades globally (usually generic)
      fetchData("/api/v1/master/grades", setGrades, { client_id: "" }),
      fetchData("/api/v1/attendance/masters/shifts", setShifts),
      fetchData("/api/v1/attendance/masters/holidays", setHolidays),
      fetchData("/api/v1/attendance/masters/weekly-off", setWeeklyOffs),
    ]);
    setLoading(false);
  };

  useEffect(() => {
    if (clientId) loadAllData();
  }, [clientId, id]);

  // Client Operations
  const handleEditClient = () => {
    if (!client) return;
    Swal.fire({
      title: "Edit Client",
      html: `
        <input id="swal-name" class="swal2-input" placeholder="Client Name" value="${client.name || ""}">
        <input id="swal-code" class="swal2-input" placeholder="Client Code" value="${client.code || ""}">
        <input id="swal-address" class="swal2-input" placeholder="Address" value="${client.address || ""}">
      `,
      focusConfirm: false,
      showCancelButton: true,
      confirmButtonColor: '#6366f1',
      customClass: { popup: 'rounded-[32px] border border-white/50 backdrop-blur-xl shadow-xl' },
      preConfirm: () => {
        return {
          name: document.getElementById("swal-name").value,
          code: document.getElementById("swal-code").value,
          address: document.getElementById("swal-address").value,
        };
      },
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          await Api.put(`/api/v1/clients/${clientId}`, result.value);
          Swal.fire({
            title: "Success",
            text: "Client updated",
            icon: "success",
            confirmButtonColor: '#6366f1',
            customClass: { popup: 'rounded-[32px] border border-white/50 backdrop-blur-xl shadow-xl' }
          });
          fetchClientDetails();
        } catch (error) {
          Swal.fire({
            title: "Error",
            text: error.message,
            icon: "error",
            confirmButtonColor: '#6366f1',
            customClass: { popup: 'rounded-[32px] border border-white/50 backdrop-blur-xl shadow-xl' }
          });
        }
      }
    });
  };

  // Generic Add Handler (scoped to Client)
  const handleAddMaster = (title, endpoint, fields, refreshFunc) => {
    Swal.fire({
      title: `Add ${title}`,
      html: fields,
      showCancelButton: true,
      confirmButtonColor: '#6366f1',
      customClass: { popup: 'rounded-[32px] border border-white/50 backdrop-blur-xl shadow-xl' },
      preConfirm: () => {
        const data = {
          company_id: parseInt(id),
          client_id: parseInt(clientId),
          is_active: true
        };
        // Collect values from inputs
        const inputs = document.querySelectorAll(".swal2-input, .swal2-select");
        inputs.forEach(input => {
          if (input.id.startsWith("swal-")) {
            const key = input.id.replace("swal-", "");
            data[key] = input.value;
          }
        });
        return data;
      }
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          await Api.post(endpoint, result.value);
          Swal.fire({
            title: "Success",
            text: `${title} added`,
            icon: "success",
            confirmButtonColor: '#6366f1',
            customClass: { popup: 'rounded-[32px] border border-white/50 backdrop-blur-xl shadow-xl' }
          });
          refreshFunc();
        } catch (error) {
          Swal.fire({
            title: "Error",
            text: error.response?.data?.error?.message || error.message,
            icon: "error",
            confirmButtonColor: '#6366f1',
            customClass: { popup: 'rounded-[32px] border border-white/50 backdrop-blur-xl shadow-xl' }
          });
        }
      }
    });
  };

  // Specific Add Handlers
  const triggerAddLocation = () => handleAddMaster("Location", "/api/v1/master/locations",
    `<input id="swal-name" class="swal2-input" placeholder="Location Name">`,
    () => fetchData("/api/v1/master/locations", setLocations)
  );

  const triggerAddDepartment = () => handleAddMaster("Department", "/api/v1/master/departments",
    `<input id="swal-name" class="swal2-input" placeholder="Department Name">`,
    () => fetchData("/api/v1/master/departments", setDepartments)
  );

  const triggerAddDesignation = () => handleAddMaster("Designation", "/api/v1/master/designations",
    `<input id="swal-name" class="swal2-input" placeholder="Designation Name">
     <select id="swal-department_id" class="swal2-select" style="width: 80%; margin: 10px auto; display: block;">
       <option value="">Select Department</option>
       ${departments.map(d => `<option value="${d.id}">${d.name}</option>`).join("")}
     </select>`,
    () => fetchData("/api/v1/master/designations", setDesignations, { client_id: "" })
  );

  const triggerAddGrade = () => handleAddMaster("Grade", "/api/v1/master/grades",
    `<input id="swal-name" class="swal2-input" placeholder="Grade Name">`,
    () => fetchData("/api/v1/master/grades", setGrades, { client_id: "" })
  );

  const triggerAddShift = () => handleAddMaster("Shift", "/api/v1/attendance/masters/shifts",
    `<input id="swal-name" class="swal2-input" placeholder="Shift Name">
     <input id="swal-code" class="swal2-input" placeholder="Shift Code">
     <input id="swal-start_time" class="swal2-input" type="time">
     <input id="swal-end_time" class="swal2-input" type="time">`,
    () => fetchData("/api/v1/attendance/masters/shifts", setShifts)
  );


  // Safe delete operations
  const handleDeleteItem = async (type, itemId, itemName) => {
    const endpoints = {
      locations: `/api/v1/master/locations/${itemId}`,
      departments: `/api/v1/master/departments/${itemId}`,
      designations: `/api/v1/master/designations/${itemId}`,
      grades: `/api/v1/master/grades/${itemId}`,
      shifts: `/api/v1/attendance/masters/shifts/${itemId}`,
      holidays: `/api/v1/attendance/masters/holidays/${itemId}`,
      // weeklyOffs? usually toggle active, complex delete
    };

    const endpoint = endpoints[type];
    if (!endpoint) {
      console.error("Unknown delete type:", type);
      return;
    }

    Swal.fire({
      title: "Are you sure?",
      text: `Delete ${itemName}? This cannot be undone.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#6366f1",
      cancelButtonColor: "#94a3b8",
      confirmButtonText: "Yes, delete it!",
      customClass: { popup: 'rounded-[32px] border border-white/50 backdrop-blur-xl shadow-xl' }
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          await Api.delete(endpoint);
          Swal.fire({
            title: "Deleted!",
            text: "Item has been deleted.",
            icon: "success",
            confirmButtonColor: "#6366f1",
            customClass: { popup: 'rounded-[32px] border border-white/50 backdrop-blur-xl shadow-xl' }
          });

          // Refresh data
          switch (type) {
            case "locations": fetchData("/api/v1/master/locations", setLocations); break;
            case "departments": fetchData("/api/v1/master/departments", setDepartments); break;
            case "designations": fetchData("/api/v1/master/designations", setDesignations, { client_id: "" }); break;
            case "grades": fetchData("/api/v1/master/grades", setGrades, { client_id: "" }); break;
            case "shifts": fetchData("/api/v1/attendance/masters/shifts", setShifts); break;
            case "holidays": fetchData("/api/v1/attendance/masters/holidays", setHolidays); break;
          }
        } catch (error) {
          console.error("Delete error:", error);
          Swal.fire({
            title: "Error!",
            text: error.response?.data?.error?.message || error.message,
            icon: "error",
            confirmButtonColor: "#6366f1",
            customClass: { popup: 'rounded-[32px] border border-white/50 backdrop-blur-xl shadow-xl' }
          });
        }
      }
    });
  };

  // Render Helpers (Bento Grid Style)
  const renderList = (items, icon, titleKey = "name", subtitleKey = "code", type) => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {items.length === 0 ? (
        <div className="col-span-full flex flex-col items-center justify-center py-24 bg-white/40 backdrop-blur-xl border border-white/60 rounded-[32px] text-slate-400">
          <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center mb-6 shadow-sm">
            <FiBox className="w-10 h-10 text-indigo-200" />
          </div>
          <p className="font-bold text-slate-500">No records found.</p>
        </div>
      ) : (
        items.map((item, index) => (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.3, delay: index * 0.05 }}
            key={item.id}
            className="group relative h-full"
          >
            <div className="h-full bg-white/60 backdrop-blur-2xl border border-white/40 p-6 rounded-[32px] hover:bg-white/80 hover:shadow-[0_12px_40px_0_rgba(99,102,241,0.15)] transition-all duration-300 relative overflow-hidden flex flex-col justify-between ring-1 ring-white/20">

              <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/5 rounded-full blur-2xl translate-x-8 -translate-y-8 group-hover:bg-indigo-500/10 transition-colors" />

              <div className="flex items-start justify-between relative z-10">
                <div className="flex items-start gap-4">
                  <div className="p-3.5 bg-gradient-to-br from-indigo-50 to-violet-50 text-indigo-500 rounded-2xl group-hover:scale-110 transition-transform duration-300 shadow-inner border border-white/50">
                    {icon && icon({ className: "w-6 h-6" })}
                  </div>
                  <div>
                    <h3 className="font-black text-slate-800 text-lg group-hover:text-indigo-600 transition-colors leading-tight">
                      {item[titleKey]}
                    </h3>
                    {item[subtitleKey] && (
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1 bg-slate-100/50 px-1.5 py-0.5 rounded w-fit">
                        {item[subtitleKey]}
                      </p>
                    )}
                    {/* Show Department name for Designations if available */}
                    {type === 'designations' && item.department_name && (
                      <span className="inline-block mt-2 px-2 py-0.5 bg-blue-50 text-blue-600 text-[10px] font-bold rounded-md uppercase tracking-wide border border-blue-100">
                        {item.department_name}
                      </span>
                    )}
                  </div>
                </div>

                {type && (
                  <button
                    onClick={() => handleDeleteItem(type, item.id, item[titleKey])}
                    className="p-2 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all opacity-0 group-hover:opacity-100"
                    title="Delete"
                  >
                    <FiTrash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        ))
      )}

      {/* Add New Card */}
      <motion.button
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        onClick={() => {
          if (activeTab === 'locations') triggerAddLocation();
          if (activeTab === 'departments') triggerAddDepartment();
          if (activeTab === 'designations') triggerAddDesignation();
          if (activeTab === 'grades') triggerAddGrade();
          if (activeTab === 'shifts') triggerAddShift();
        }}
        className="flex flex-col items-center justify-center p-6 rounded-[32px] border-2 border-dashed border-indigo-200/50 text-indigo-300 hover:text-indigo-500 hover:border-indigo-400/50 transition-all hover:bg-indigo-50/30 group min-h-[140px] bg-white/20 backdrop-blur-sm"
      >
        <div className="w-14 h-14 rounded-full bg-white flex items-center justify-center mb-3 group-hover:scale-110 transition-all shadow-sm group-hover:shadow-md text-indigo-400 group-hover:text-indigo-600">
          <FiPlus className="w-7 h-7" />
        </div>
        <span className="font-bold tracking-widest text-xs uppercase">Add {activeTab.slice(0, -1)}</span>
      </motion.button>
    </div>
  );

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-500"></div>
      </div>
    );
  }

  if (!client) return null;

  return (
    <div className="min-h-screen p-4 md:p-8 font-sans text-slate-800 bg-slate-50 relative overflow-hidden">

      {/* Ambient Background Glows */}
      <div className="fixed top-[-10%] left-[-10%] w-[500px] h-[500px] bg-indigo-300/20 rounded-full blur-[120px] pointer-events-none" />
      <div className="fixed bottom-[10%] right-[-5%] w-[600px] h-[600px] bg-violet-300/20 rounded-full blur-[120px] pointer-events-none" />

      <div className="max-w-7xl mx-auto space-y-8 relative z-10">
        {/* Back Button */}
        <div className="animate-fade-in-up">
          <Link
            to={`/companies/${id}`}
            className="inline-flex items-center gap-2 text-slate-400 hover:text-indigo-600 transition-colors font-bold text-sm"
          >
            <FiArrowLeft /> Back to Company
          </Link>
        </div>

        {/* Header Card */}
        <div className="bg-white/60 backdrop-blur-xl border border-white/60 rounded-[32px] p-8 md:p-10 relative overflow-hidden animate-fade-in-up animation-delay-100 shadow-[0_4px_30px_rgba(0,0,0,0.03)] ring-1 ring-white/40">
          {/* Decorative Gradient */}
          <div className="absolute top-0 right-0 w-80 h-80 bg-gradient-to-br from-indigo-100/40 via-purple-100/20 to-transparent rounded-full blur-3xl -translate-y-1/3 translate-x-1/4" />

          <div className="absolute top-8 right-8 z-10">
            <button
              onClick={handleEditClient}
              className="p-3 bg-white/80 hover:bg-white text-slate-400 hover:text-indigo-600 rounded-2xl transition-all shadow-sm hover:shadow-lg border border-white/50"
            >
              <FiEdit className="w-5 h-5" />
            </button>
          </div>

          <div className="flex flex-col md:flex-row items-center md:items-start space-y-6 md:space-y-0 md:space-x-8 relative z-0">
            <div className="p-6 bg-gradient-to-br from-white to-indigo-50 rounded-[28px] shadow-lg shadow-indigo-100 border border-white/60">
              <FiBriefcase className="w-12 h-12 text-indigo-500" />
            </div>

            <div className="text-center md:text-left">
              <h1 className="text-4xl md:text-5xl font-black text-slate-900 mb-4 tracking-tight">
                {client.name}
              </h1>

              <div className="flex flex-wrap justify-center md:justify-start gap-3">
                {client.code && (
                  <div className="flex items-center bg-white/60 backdrop-blur-sm px-3 py-1.5 rounded-lg border border-white/50 shadow-sm">
                    <FiBox className="mr-2 text-indigo-400" size={14} />
                    <span className="font-mono text-sm font-bold text-slate-600 tracking-wider whitespace-nowrap">{client.code}</span>
                  </div>
                )}
                {client.address && (
                  <div className="flex items-center text-slate-500 font-medium px-3 py-1.5">
                    <FiMapPin className="mr-2 text-indigo-300" size={16} />
                    <span className="text-sm">{client.address}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Tabs & Content */}
        <div className="space-y-6">
          <div className="flex overflow-x-auto gap-3 pb-4 pt-2 px-1 scrollbar-hide">
            <TabButton id="employees" label="Employees" icon={FiUsers} active={activeTab === "employees"} onClick={setActiveTab} />
            <TabButton id="locations" label="Locations" icon={FiMapPin} active={activeTab === "locations"} onClick={setActiveTab} />
            <TabButton id="departments" label="Departments" icon={FiLayers} active={activeTab === "departments"} onClick={setActiveTab} />
            <TabButton id="designations" label="Designations" icon={FiAward} active={activeTab === "designations"} onClick={setActiveTab} />
            <TabButton id="grades" label="Grades" icon={FiBriefcase} active={activeTab === "grades"} onClick={setActiveTab} />
            <TabButton id="shifts" label="Shifts" icon={FiClock} active={activeTab === "shifts"} onClick={setActiveTab} />
            <TabButton id="holidays" label="Holidays" icon={FiCalendar} active={activeTab === "holidays"} onClick={setActiveTab} />
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="min-h-[400px]"
            >
              {activeTab === "employees" && (
                <div className="bg-white/40 backdrop-blur-xl border border-white/50 rounded-[32px] p-1 md:p-6 shadow-sm">
                  <EmployeeList clientId={clientId} companyId={id} />
                </div>
              )}

              {activeTab === "locations" && renderList(locations, FiMapPin, "name", "code", "locations")}
              {activeTab === "departments" && renderList(departments, FiLayers, "name", "code", "departments")}
              {activeTab === "designations" && renderList(designations, FiAward, "name", "code", "designations")}
              {activeTab === "grades" && renderList(grades, FiBriefcase, "name", null, "grades")}
              {activeTab === "shifts" && renderList(shifts, FiClock, "name", "code", "shifts")}
              {activeTab === "holidays" && renderList(holidays, FiCalendar, "name", "date", "holidays")}

            </motion.div>
          </AnimatePresence>
        </div>

      </div>
    </div>
  );
};

export default ClientDetail;
