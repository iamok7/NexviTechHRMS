// src/pages/Employees/EmployeeForm.jsx
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FiX, FiSave, FiEye, FiEyeOff, FiShield, FiCheck, FiCamera, FiUpload, FiTrash2 } from "react-icons/fi";
import Api from "../../Api";
import Cookies from "js-cookie";

const EmployeeForm = ({ open, onClose, employee, onSave, customSubmit }) => {
  const [formData, setFormData] = useState({
    code: "",
    email: "",
    first_name: "",
    last_name: "",
    phone: "",
    employment_type: "fulltime",
    status: "active",
    doj: "",
    company_id: "",
    client_id: "",
    location_id: "",
    aadhar_number: "",
    bank_name: "",
    bank_account_no: "",
    ifsc_code: "",
    uan: "",
    esi_number: "",
    pf_number: "",
    payment_mode: "bank_transfer",
    role: "employee", // NEW defaults
    manager_id: "",   // NEW defaults

    department_id: "",
    designation_id: "",
    grade_id: "",
    cost_center_id: "",
    trade_id: "",
    password: "",
    permissions: null, // NEW: direct permissions list
    face_attendance_enabled: false, // Face attendance toggle
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPermissions, setShowPermissions] = useState(false); // Toggle for permission section
  const [availablePermissions, setAvailablePermissions] = useState([]); // All logical permissions
  const [effectivePermissions, setEffectivePermissions] = useState([]); // NEW: All effective permissions (Role + Direct)
  const [loadingPermissions, setLoadingPermissions] = useState(false);
  const [hasUserAccount, setHasUserAccount] = useState(false); // New: Track if user exists
  const [companies, setCompanies] = useState([]);
  const [clients, setClients] = useState([]);
  const [locations, setLocations] = useState([]);

  const [departments, setDepartments] = useState([]);
  const [designations, setDesignations] = useState([]);
  const [trades, setTrades] = useState([]);
  const [grades, setGrades] = useState([]);
  const [costCenters, setCostCenters] = useState([]);
  const [showPassword, setShowPassword] = useState(false);
  const [managers, setManagers] = useState([]); // NEW
  const [faceImage, setFaceImage] = useState(null); // For face enrollment
  const [existingFaceProfile, setExistingFaceProfile] = useState(null);
  const [uploadingFace, setUploadingFace] = useState(false);
  const [faceEnrollmentSuccess, setFaceEnrollmentSuccess] = useState(false);

  // Toggle States for Optional Modules
  const [showStatutory, setShowStatutory] = useState(false);
  const [showBank, setShowBank] = useState(false);
  const [showFace, setShowFace] = useState(false);

  // Fetch all companies on component mount
  useEffect(() => {
    fetchCompanies();
  }, []);



  // 1. Fetch data dependent on COMPANY
  useEffect(() => {
    if (formData.company_id) {
      fetchClients();
      fetchLocations();
      fetchManagers(); // NEW
    } else {
      setClients([]);
      setLocations([]);
      setManagers([]); // NEW
      setFormData(prev => ({ ...prev, client_id: "", location_id: "", manager_id: "" }));
    }
  }, [formData.company_id]);

  // 2. Fetch data dependent on CLIENT
  useEffect(() => {
    if (formData.client_id) {
      fetchDepartments();
      fetchManagers(); // Filters might update
      // Optionally fetch locations specific to client if needed, but keeping simple for now
    } else {
      setDepartments([]);
      setFormData(prev => ({ ...prev, department_id: "" }));
    }
  }, [formData.client_id]);

  // 3. Fetch data dependent on DEPARTMENT
  useEffect(() => {
    if (formData.department_id) {
      fetchDesignations();
      fetchManagers(); // Filters might update
    } else {
      setDesignations([]);
      setFormData(prev => ({ ...prev, designation_id: "" }));
    }
  }, [formData.department_id]);

  // Set form data when employee prop changes (for edit mode)
  useEffect(() => {
    if (employee) {
      setFormData({
        code: employee.code || "",
        email: employee.email || "",
        first_name: employee.first_name || "",
        last_name: employee.last_name || "",
        phone: employee.phone || "",
        employment_type: employee.employment_type || "fulltime",
        status: employee.status || "active",
        doj: employee.doj || "",
        company_id: employee.company_id || "",
        client_id: employee.client_id || "",
        location_id: employee.location_id || "",

        department_id: employee.department_id || "",
        designation_id: employee.designation_id || "",
        grade_id: employee.grade_id || "",
        cost_center_id: employee.cost_center_id || "",
        trade_id: employee.trade_id || "",
        aadhar_number: employee.aadhar_number || "",
        bank_name: employee.bank_name || "",
        bank_account_no: employee.bank_account_no || "",
        ifsc_code: employee.ifsc_code || "",
        uan: employee.uan || "",
        esi_number: employee.esi_number || "",
        pf_number: employee.pf_number || "",
        payment_mode: employee.payment_mode || "bank_transfer",
        role: employee.role || "employee", // Backend now explicitly returns this
        manager_id: employee.manager_id || "",
        password: "", // Always reset password to empty on edit
        permissions: null, // Reset; fetch on demand
        face_attendance_enabled: employee.face_attendance_enabled || false,
      });
      setShowPermissions(false); // Reset toggle
      // Set Initial Toggles based on data existence
      setShowStatutory(!!(employee.aadhar_number || employee.uan || employee.pf_number || employee.esi_number));
      setShowBank(!!(employee.bank_account_no || employee.bank_name));
      setShowFace(!!employee.face_attendance_enabled);
      // Fetch existing face profile if editing
      if (employee.has_face_profile) {
        fetchFaceProfile(employee.id, employee.company_id);
      }
    } else {
      setFormData((prev) => ({
        ...prev,
        code: `E-${1000 + Math.floor(Math.random() * 9000)}`,
        password: "", // Reset for new form
      }));
    }
  }, [employee]);

  const fetchCompanies = async () => {
    try {
      const response = await Api.get(
        `/api/v1/master/companies?page=1&limit=20`
      );
      const payload = response.data;

      if (payload.success) {
        setCompanies(payload.data || []);
      } else {
        setCompanies([]);
      }
    } catch (error) {
      console.error("Error fetching companies:", error);
      setCompanies([]);
    }
  };

  const fetchClients = async () => {
    try {
      if (!formData.company_id) {
        setClients([]);
        return;
      }
      const response = await Api.get(`/api/v1/clients?companyId=${formData.company_id}&limit=100`);
      const payload = response.data;
      if (payload.success) {
        setClients(payload.data || []);
      } else {
        setClients([]);
      }
    } catch (error) {
      console.error("Error fetching clients:", error);
      setClients([]);
    }
  };



  const fetchLocations = async () => {
    try {
      const response = await Api.get(
        `/api/v1/master/locations?company_id=${formData.company_id}&page=1&limit=20`
      );
      const payload = response.data;

      if (payload.success) {
        setLocations(payload.data || []);
      } else {
        setLocations([]);
      }
    } catch (error) {
      console.error("Error fetching locations:", error);
      setLocations([]);
    }
  };

  const fetchDepartments = async () => {
    try {
      if (!formData.client_id) return;
      // Using clientId param as per backend spec for client filtering
      const response = await Api.get(
        `/api/v1/master/departments?client_id=${formData.client_id}&page=1&limit=100`
      );
      const payload = response.data;

      if (payload.success) {
        setDepartments(payload.data?.data || payload.data || []);
      } else {
        setDepartments([]);
      }
    } catch (error) {
      console.error("Error fetching departments:", error);
      setDepartments([]);
    }
  };

  const fetchDesignations = async () => {
    try {
      if (!formData.department_id) return;
      // Using departmentId param
      const response = await Api.get(
        `/api/v1/master/designations?department_id=${formData.department_id}&page=1&limit=100`
      );
      const payload = response.data;

      if (payload.success) {
        setDesignations(payload.data?.data || payload.data || []);
      } else {
        setDesignations([]);
      }
    } catch (error) {
      console.error("Error fetching designations:", error);
      setDesignations([]);
    }
  };

  const fetchGrades = async () => {
    try {
      const response = await Api.get(
        `/api/v1/master/grades?companyId=${formData.company_id}&page=1&limit=20`
      );
      const payload = response.data;

      if (payload.success) {
        setGrades(payload.data || []);
      } else {
        setGrades([]);
      }
    } catch (error) {
      console.error("Error fetching grades:", error);
      setGrades([]);
    }
  };


  const fetchTrades = async () => {
    try {
      const response = await Api.get("/api/v1/trades?page=1&size=100");
      const payload = response.data;
      if (payload.success) {
        setTrades(payload.data || []);
      } else {
        setTrades([]);
      }
    } catch (error) {
      console.error("Error fetching trades:", error);
      setTrades([]);
    }
  };

  const fetchCostCenters = async () => {
    try {
      // Add your cost center API call here when ready
      // const response = await Api.get(
      //   `/api/v1/master/cost-centers?companyId=${formData.company_id}&page=1&limit=20`
      // );
      // setCostCenters(response.data.data || []);
    } catch (error) {
      console.error("Error fetching cost centers:", error);
      setCostCenters([]);
    }
  };

  const fetchManagers = async () => {
    try {
      if (!formData.company_id) return;

      // Build query params
      const params = new URLSearchParams({
        companyId: formData.company_id,
        status: "active",
        page: 1,
        limit: 1000,
        role: "supervisor" // NEW: Filter by supervisor role
      });

      // Optional: Filter by Client (Strict matching per user request)
      if (formData.client_id) {
        params.append("clientId", formData.client_id);
      }

      // Optional: Filter by Department
      if (formData.department_id) {
        params.append("deptId", formData.department_id);
      }

      const response = await Api.get(`/api/v1/employees?${params.toString()}`);
      const payload = response.data;
      if (payload.success) {
        // filter out self if editing
        let list = payload.data?.data || payload.data || [];
        if (employee) {
          list = list.filter(e => e.id !== employee.id);
        }
        setManagers(list);
      } else {
        setManagers([]);
      }
    } catch (error) {
      console.error("Error fetching managers:", error);
      setManagers([]);
    }
  };

  const fetchRbacData = async () => {
    if (loadingPermissions) return;
    setLoadingPermissions(true);
    try {
      // 1. Fetch ALL available permissions
      const permsRes = await Api.get("/api/v1/rbac/perms");
      if (permsRes.data.success) {
        setAvailablePermissions(permsRes.data.data || []);
      }

      // 2. Fetch USER'S current permissions (if editing existing employee)
      if (employee && employee.email) {
        try {
          const userRes = await Api.get(`/api/v1/rbac/users/inspect?email=${employee.email}`);
          if (userRes.data.success) {
            setFormData(prev => ({
              ...prev,
              permissions: userRes.data.data.direct_perms || []
            }));
            // Populate effective permissions for display
            setEffectivePermissions(userRes.data.data.perms || []);
            setHasUserAccount(true);
          }
        } catch (inspectErr) {
          if (inspectErr.response && inspectErr.response.status === 404) {
            setHasUserAccount(false);
          } else {
            console.error("Error inspecting user:", inspectErr);
          }
        }
      } else {
        // New employee
        setHasUserAccount(false);
        setFormData(prev => ({ ...prev, permissions: [] }));
      }
    } catch (err) {
      console.error("Error loading RBAC data", err);
    } finally {
      setLoadingPermissions(false);
    }
  };

  const fetchFaceProfile = async (employeeId, companyId) => {
    try {
      const response = await Api.get(`/api/v1/attendance/face/enrollments?employee_id=${employeeId}&company_id=${companyId}`);
      if (response.data.success && response.data.data && response.data.data.length > 0) {
        setExistingFaceProfile(response.data.data[0]);
      } else {
        setExistingFaceProfile(null);
      }
    } catch (error) {
      console.error("Error fetching face profile:", error);
      setExistingFaceProfile(null);
    }
  };

  const enrollFaceProfile = async (employeeId, companyId) => {
    if (!faceImage) return;

    setUploadingFace(true);
    setFaceEnrollmentSuccess(false);
    try {
      const formData = new FormData();
      formData.append("employee_id", employeeId);
      formData.append("company_id", companyId);
      formData.append("image", faceImage);

      const response = await Api.post("/api/v1/attendance/face/enroll", formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });

      if (response.data.success) {
        setFaceImage(null);
        setFaceEnrollmentSuccess(true);
        // Set existing profile from response or refetch
        if (response.data.data && response.data.data.profile) {
          setExistingFaceProfile(response.data.data.profile);
        } else {
          // Refetch to get the enrolled profile
          await fetchFaceProfile(employeeId, companyId);
        }
        console.log("Face enrolled successfully");
      } else {
        console.error("Face enrollment failed:", response.data.error);
      }
    } catch (error) {
      console.error("Error enrolling face:", error);
    } finally {
      setUploadingFace(false);
    }
  };

  const togglePermission = (code) => {
    console.log("Toggling permission:", code);
    setFormData(prev => {
      const current = prev.permissions || [];
      let newPerms;
      if (current.includes(code)) {
        newPerms = current.filter(c => c !== code);
      } else {
        newPerms = [...current, code];
      }
      console.log("New permissions:", newPerms);
      return { ...prev, permissions: newPerms };
    });
  };

  // Helper to group permissions
  const getPermissionCategory = (code) => {
    if (code.includes("attendance")) return "Attendance";
    if (code.includes("employee")) return "Employee";
    if (code.includes("leave")) return "Leave";
    if (code.includes("rbac")) return "RBAC";
    if (code.includes("payroll")) return "Payroll";
    return "Other";
  };

  const groupedPermissions = availablePermissions.reduce((acc, p) => {
    const cat = getPermissionCategory(p.code);
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(p);
    return acc;
  }, {});

  // const handleSubmit = async (e) => {
  //   e.preventDefault();
  //   setLoading(true);
  //   setError("");

  //   try {
  //     // Validation
  //     if (!formData.first_name || !formData.last_name || !formData.email) {
  //       throw new Error("Please fill in all required fields");
  //     }

  //     if (!formData.company_id) {
  //       throw new Error("Please select a company");
  //     }

  //     // Check if all required fields are filled
  //     const requiredFields = [
  //       "location_id",
  //       "department_id",
  //       "designation_id",
  //       "grade_id",
  //     ];
  //     const missingFields = requiredFields.filter((field) => !formData[field]);

  //     if (missingFields.length > 0) {
  //       throw new Error(
  //         `Please fill in all required fields: ${missingFields
  //           .join(", ")
  //           .replace(/_id/g, "")}`
  //       );
  //     }

  //     // Make API call
  //     await Api.post("/api/v1/employees", formData);

  //     onSave(formData);
  //   } catch (err) {
  //     setError(err.message);
  //   } finally {
  //     setLoading(false);
  //   }
  // };

  const assignEmployeePassword = async (email, password, name, role) => {
    try {
      const payload = {
        email,
        password,
        name,
        role: role || "employee",
      };
      const res = await Api.post("/api/v1/rbac/users", payload);
      return res; // success response
    } catch (err) {
      // If user already exists (409), try setting the password instead
      if (err.response && err.response.status === 409) {
        console.log("User exists, attempting password reset...");
        try {
          // If user exists, we should ALSO update their role to match the selected one
          // But reset-password endpoint doesn't support that.
          // We can do an additional call to update role here if needed,
          // but let's first focus on the reset.
          const resetPayload = { email, password };
          // Use the security admin endpoint for reset
          const res2 = await Api.post("/api/v1/security/users/reset-password", resetPayload);

          // ADDITIONAL FIX: If we are resetting password, we should also ensure the role is correct!
          // Because they might be chanigng a user from Employee -> Supervisor
          if (role) {
            try {
              await Api.post("/api/v1/security/users/assign", { email, role });
              // And revoke others? "assign" in rbac.py just ADDS.
              // Ideally we want to REPLACE.
              // But strictly, let's just make sure they have the requested role.
              // The backend 'update_employee' might have already handled this if this was an Edit.
              // But for 'Create' flow where user existed, we need this.
            } catch (roleErr) {
              console.warn("Failed to update role for existing user", roleErr);
            }
          }

          return res2;
        } catch (resetErr) {
          console.error("Password reset failed:", resetErr);
          throw new Error("User exists, but failed to update password.");
        }
      }
      console.error("Password assignment failed:", err);
      throw new Error(err.response?.data?.error?.message || "Failed to assign password to employee");
    }
  };
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      // Validation
      if (!formData.first_name || !formData.last_name || !formData.email) {
        throw new Error("Please fill in all required fields");
      }

      if (!formData.company_id) {
        throw new Error("Please select a company");
      }

      // Hook for overriding submission (e.g. from Onboarding)
      if (onSave && onSave.length > 1) {
        // Strategy: If onSave takes 2 args, it might be (data, isCustom). 
        // Or simpler: Add a specific prop 'customSubmit'
      }


      const requiredFields = [
        "location_id",
        "department_id",
        "designation_id",
        //"grade_id", // Removed as per user request
        //"trade_id",
      ];
      const missingFields = requiredFields.filter((f) => !formData[f]);
      if (missingFields.length > 0) {
        throw new Error(
          `Please fill in all required fields: ${missingFields
            .join(", ")
            .replace(/_id/g, "")}`
        );
      }

      // 🔹 STEP 1: Create or update employee
      let employeeResponse;
      if (customSubmit) {
        // Custom handler (e.g. for Onboarding)
        employeeResponse = await customSubmit(formData);
      } else if (employee) {
        employeeResponse = await Api.put(
          `/api/v1/employees/${employee.id}`,
          { ...formData, role: formData.role }
        );
      } else {
        employeeResponse = await Api.post("/api/v1/employees", formData);
      }

      // 🔹 STEP 2: Password handling is now done by the backend in the CREATE/UPDATE call above.
      // We don't need a separate call.

      /*
      if (formData.password && formData.password.trim() !== "") {
          // ... (removed separate call to avoid double handling / failures)
      }
      */


      // 🔹 STEP 3: Assign PERMISSIONS (if touched)
      if (formData.permissions !== null) {
        try {
          await Api.post("/api/v1/rbac/users/permissions", {
            email: formData.email,
            permissions: formData.permissions
          });
          console.log("Permissions synced successfully");
        } catch (permErr) {
          console.error(permErr);
          // Don't throw, just warn
          setError(prev => (prev ? prev + " | " : "") + "Failed to sync permissions: " + (permErr.response?.data?.error?.message || permErr.message));
        }
      }

      // 🔹 STEP 4: Enroll Face Profile (if face image selected)
      const savedEmployeeId = employeeResponse.data?.data?.id || employee?.id;
      const savedCompanyId = formData.company_id;

      if (faceImage && savedEmployeeId && savedCompanyId) {
        try {
          await enrollFaceProfile(savedEmployeeId, savedCompanyId);
          console.log("Face profile enrolled successfully");
        } catch (faceErr) {
          console.error("Face enrollment error:", faceErr);
          // Don't fail the whole save, just warn
          setError(prev => (prev ? prev + " | " : "") + "Face enrollment failed - please try again from employee edit");
        }
      }

      // 🔹 STEP 5: Notify parent
      onSave(formData);
    } catch (err) {
      console.error(err);
      setError(err.message || "Failed to save employee");
    } finally {
      setLoading(false);
    }
  };

  //  const handleSubmit = async (e) => {
  //   e.preventDefault();
  //   setLoading(true);
  //   setError("");

  //   try {
  //     // Validation
  //     if (!formData.first_name || !formData.last_name || !formData.email) {
  //       throw new Error("Please fill in all required fields");
  //     }

  //     if (!formData.company_id) {
  //       throw new Error("Please select a company");
  //     }

  //     // Check if all required fields are filled
  //     const requiredFields = [
  //       "location_id",
  //       "department_id",
  //       "designation_id",
  //       "grade_id",
  //     ];
  //     const missingFields = requiredFields.filter((field) => !formData[field]);

  //     if (missingFields.length > 0) {
  //       throw new Error(
  //         `Please fill in all required fields: ${missingFields
  //           .join(", ")
  //           .replace(/_id/g, "")}`
  //       );
  //     }

  //     // Determine if we're creating or updating
  //     if (employee) {
  //       // Update existing employee - PUT request
  //       await Api.put(`/api/v1/employees/${employee.id}`, formData);
  //     } else {
  //       // Create new employee - POST request
  //       await Api.post("/api/v1/employees", formData);
  //     }

  //     onSave(formData);
  //   } catch (err) {
  //     setError(err.message);
  //   } finally {
  //     setLoading(false);
  //   }
  // };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-[100] p-4"
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 20 }}
            className="bg-white/90 backdrop-blur-2xl border border-white/60 rounded-[32px] max-w-4xl w-full max-h-[85vh] overflow-y-auto shadow-2xl shadow-indigo-500/10 relative"
          >
            <div className="sticky top-0 z-10 bg-white/80 backdrop-blur-xl border-b border-indigo-100">
              <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-indigo-500 to-violet-600" />
              <div className="flex items-center justify-between p-6">
                <div>
                  <h2 className="text-2xl font-black text-slate-800 tracking-tight">
                    {employee ? "Edit Employee" : "Add New Employee"}
                  </h2>
                  <p className="text-slate-500 text-sm font-medium">Enter the details for the employee record.</p>
                </div>
                <button
                  onClick={onClose}
                  className="p-2.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-2xl transition-all border border-transparent hover:border-rose-100"
                >
                  <FiX className="w-6 h-6" />
                </button>
              </div>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="p-8 space-y-8">
              {error && (
                <div className="p-4 bg-rose-50 border border-rose-100 text-rose-600 rounded-xl text-sm font-bold flex items-center shadow-sm animate-pulse">
                  <FiShield className="mr-2" /> {error}
                </div>
              )}

              {/* Section 1: Basic Details */}
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-2 mb-4">
                  Basic Information
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {/* Company Selection */}
                  <div>
                    <label className="block text-xs font-bold text-indigo-900/60 mb-1.5 uppercase tracking-wider">
                      Company *
                    </label>
                    <div className="relative">
                      <select
                        name="company_id"
                        value={formData.company_id}
                        onChange={handleChange}
                        required
                        className="w-full px-4 py-3 bg-white/50 border border-indigo-100 rounded-xl text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-bold appearance-none hover:bg-white"
                      >
                        <option value="">Select Company</option>
                        {companies.map((company) => (
                          <option key={company.id} value={company.id}>
                            {company.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Client Selection */}
                  <div>
                    <label className="block text-xs font-bold text-indigo-900/60 mb-1.5 uppercase tracking-wider">
                      Client / Work Site
                    </label>
                    <div className="relative">
                      <select
                        name="client_id"
                        value={formData.client_id}
                        onChange={handleChange}
                        className="w-full px-4 py-3 bg-white/50 border border-indigo-100 rounded-xl text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-bold appearance-none hover:bg-white"
                      >
                        <option value="">Select Client (Optional)</option>
                        {clients.map((client) => (
                          <option key={client.id} value={client.id}>
                            {client.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Employee Code */}
                  <div>
                    <label className="block text-xs font-bold text-indigo-900/60 mb-1.5 uppercase tracking-wider">
                      Employee Code
                    </label>
                    <input
                      type="text"
                      name="code"
                      value={formData.code}
                      onChange={handleChange}
                      required
                      className="w-full px-4 py-3 bg-white/50 border border-indigo-100 rounded-xl text-slate-700 font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-bold placeholder:text-slate-300"
                    />
                  </div>

                  {/* Email */}
                  <div>
                    <label className="block text-xs font-bold text-indigo-900/60 mb-1.5 uppercase tracking-wider">
                      Email
                    </label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      required
                      className="w-full px-4 py-3 bg-white/50 border border-indigo-100 rounded-xl text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-bold placeholder:text-slate-300"
                    />
                  </div>

                  {/* First Name */}
                  <div>
                    <label className="block text-xs font-bold text-indigo-900/60 mb-1.5 uppercase tracking-wider">
                      First Name
                    </label>
                    <input
                      type="text"
                      name="first_name"
                      value={formData.first_name}
                      onChange={handleChange}
                      required
                      className="w-full px-4 py-3 bg-white/50 border border-indigo-100 rounded-xl text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-bold placeholder:text-slate-300"
                    />
                  </div>

                  {/* Last Name */}
                  <div>
                    <label className="block text-xs font-bold text-indigo-900/60 mb-1.5 uppercase tracking-wider">
                      Last Name
                    </label>
                    <input
                      type="text"
                      name="last_name"
                      value={formData.last_name}
                      onChange={handleChange}
                      required
                      className="w-full px-4 py-3 bg-white/50 border border-indigo-100 rounded-xl text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-bold placeholder:text-slate-300"
                    />
                  </div>

                  {/* Phone */}
                  <div>
                    <label className="block text-xs font-bold text-indigo-900/60 mb-1.5 uppercase tracking-wider">
                      Phone
                    </label>
                    <input
                      type="text"
                      name="phone"
                      value={formData.phone}
                      onChange={handleChange}
                      className="w-full px-4 py-3 bg-white/50 border border-indigo-100 rounded-xl text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-bold placeholder:text-slate-300"
                    />
                  </div>

                  {/* Gender (Optional - if needed, else skip or add generic input) */}
                  {/* Skipping specific Gender dropdown based on provided slice, assuming standard inputs */}

                  {/* DOJ */}
                  <div>
                    <label className="block text-xs font-bold text-indigo-900/60 mb-1.5 uppercase tracking-wider">
                      Date of Joining
                    </label>
                    <input
                      type="date"
                      name="doj"
                      value={formData.doj}
                      onChange={handleChange}
                      required
                      className="w-full px-4 py-3 bg-white/50 border border-indigo-100 rounded-xl text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-bold"
                    />
                  </div>
                </div>
              </div>


              {/* Section 2: Work Details */}
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest border-b border-indigo-50 pb-2 mb-4 mt-2">
                  Work Assignment
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {/* Department */}
                  <div>
                    <label className="block text-xs font-bold text-indigo-900/60 mb-1.5 uppercase tracking-wider">
                      Department
                    </label>
                    <div className="relative">
                      <select
                        name="department_id"
                        value={formData.department_id}
                        onChange={handleChange}
                        required
                        className="w-full px-4 py-3 bg-white/50 border border-indigo-100 rounded-xl text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-bold appearance-none hover:bg-white"
                      >
                        <option value="">Select Department *</option>
                        {departments.map((dept) => (
                          <option key={dept.id} value={dept.id}>
                            {dept.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Designation */}
                  <div>
                    <label className="block text-xs font-bold text-indigo-900/60 mb-1.5 uppercase tracking-wider">
                      Designation
                    </label>
                    <div className="relative">
                      <select
                        name="designation_id"
                        value={formData.designation_id}
                        onChange={handleChange}
                        required
                        className="w-full px-4 py-3 bg-white/50 border border-indigo-100 rounded-xl text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-bold appearance-none hover:bg-white"
                      >
                        <option value="">Select Designation *</option>
                        {designations.map((des) => (
                          <option key={des.id} value={des.id}>
                            {des.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Reporting Manager */}
                  <div>
                    <label className="block text-xs font-bold text-indigo-900/60 mb-1.5 uppercase tracking-wider">
                      Reporting Manager
                    </label>
                    <div className="relative">
                      <select
                        name="manager_id"
                        value={formData.manager_id}
                        onChange={handleChange}
                        className="w-full px-4 py-3 bg-white/50 border border-indigo-100 rounded-xl text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-bold appearance-none hover:bg-white"
                      >
                        <option value="">Select Supervisor</option>
                        {managers.map((mgr) => (
                          <option key={mgr.id} value={mgr.id}>
                            {mgr.first_name} {mgr.last_name} ({mgr.code})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Employment Type */}
                  <div>
                    <label className="block text-xs font-bold text-indigo-900/60 mb-1.5 uppercase tracking-wider">
                      Employment Type
                    </label>
                    <div className="relative">
                      <select
                        name="employment_type"
                        value={formData.employment_type}
                        onChange={handleChange}
                        className="w-full px-4 py-3 bg-white/50 border border-indigo-100 rounded-xl text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-bold appearance-none hover:bg-white"
                      >
                        <option value="fulltime">Full Time</option>
                        <option value="parttime">Part Time</option>
                        <option value="contract">Contract</option>
                        <option value="intern">Intern</option>
                      </select>
                    </div>
                  </div>

                  {/* Location */}
                  <div>
                    <label className="block text-xs font-bold text-indigo-900/60 mb-1.5 uppercase tracking-wider">
                      Location *
                    </label>
                    <div className="relative">
                      <select
                        name="location_id"
                        value={formData.location_id}
                        onChange={handleChange}
                        required
                        className="w-full px-4 py-3 bg-white/50 border border-indigo-100 rounded-xl text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-bold appearance-none hover:bg-white"
                      >
                        <option value="">Select Location</option>
                        {locations.map((loc) => (
                          <option key={loc.id} value={loc.id}>
                            {loc.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 3: Statutory Info (Toggleable) */}
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-indigo-50 pb-2 mb-4 mt-6">
                  <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest">
                    Statutory Info
                  </h3>
                  {/* Toggle Switch */}
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" checked={showStatutory} onChange={(e) => setShowStatutory(e.target.checked)} className="sr-only peer" />
                    <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-500"></div>
                  </label>
                </div>

                <AnimatePresence>
                  {showStatutory && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 pb-4">
                        {/* Aadhar */}
                        <div>
                          <label className="block text-xs font-bold text-indigo-900/60 mb-1.5 uppercase tracking-wider">Aadhar Number</label>
                          <input type="text" name="aadhar_number" value={formData.aadhar_number} onChange={handleChange} className="w-full px-4 py-3 bg-white/50 border border-indigo-100 rounded-xl text-slate-700 font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-medium" />
                        </div>
                        {/* UAN */}
                        <div>
                          <label className="block text-xs font-bold text-indigo-900/60 mb-1.5 uppercase tracking-wider">UAN</label>
                          <input type="text" name="uan" value={formData.uan} onChange={handleChange} className="w-full px-4 py-3 bg-white/50 border border-indigo-100 rounded-xl text-slate-700 font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-medium" />
                        </div>
                        {/* ESIC */}
                        <div>
                          <label className="block text-xs font-bold text-indigo-900/60 mb-1.5 uppercase tracking-wider">ESIC Number</label>
                          <input type="text" name="esi_number" value={formData.esi_number} onChange={handleChange} className="w-full px-4 py-3 bg-white/50 border border-indigo-100 rounded-xl text-slate-700 font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-medium" />
                        </div>
                        {/* PF Number */}
                        <div>
                          <label className="block text-xs font-bold text-indigo-900/60 mb-1.5 uppercase tracking-wider">PF Number</label>
                          <input type="text" name="pf_number" value={formData.pf_number} onChange={handleChange} className="w-full px-4 py-3 bg-white/50 border border-indigo-100 rounded-xl text-slate-700 font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-medium" />
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Section 4: Bank Details (Toggleable) */}
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-indigo-50 pb-2 mb-4 mt-6">
                  <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest">
                    Bank Details
                  </h3>
                  {/* Toggle Switch */}
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" checked={showBank} onChange={(e) => setShowBank(e.target.checked)} className="sr-only peer" />
                    <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-500"></div>
                  </label>
                </div>

                <AnimatePresence>
                  {showBank && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 pb-4">
                        {/* Payment Mode */}
                        <div>
                          <label className="block text-xs font-bold text-indigo-900/60 mb-1.5 uppercase tracking-wider">Payment Mode</label>
                          <div className="relative">
                            <select name="payment_mode" value={formData.payment_mode} onChange={handleChange} className="w-full px-4 py-3 bg-white/50 border border-indigo-100 rounded-xl text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-medium appearance-none hover:bg-white">
                              <option value="bank_transfer">Bank Transfer</option>
                              <option value="cheque">Cheque</option>
                              <option value="cash">Cash</option>
                            </select>
                          </div>
                        </div>
                        {/* Bank Name */}
                        <div>
                          <label className="block text-xs font-bold text-indigo-900/60 mb-1.5 uppercase tracking-wider">Bank Name</label>
                          <input type="text" name="bank_name" value={formData.bank_name} onChange={handleChange} className="w-full px-4 py-3 bg-white/50 border border-indigo-100 rounded-xl text-slate-700 font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-medium" />
                        </div>
                        {/* Account Number */}
                        <div>
                          <label className="block text-xs font-bold text-indigo-900/60 mb-1.5 uppercase tracking-wider">Account Number</label>
                          <input type="text" name="bank_account_no" value={formData.bank_account_no} onChange={handleChange} className="w-full px-4 py-3 bg-white/50 border border-indigo-100 rounded-xl text-slate-700 font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-medium" />
                        </div>
                        {/* IFSC */}
                        <div>
                          <label className="block text-xs font-bold text-indigo-900/60 mb-1.5 uppercase tracking-wider">IFSC Code</label>
                          <input type="text" name="ifsc_code" value={formData.ifsc_code} onChange={handleChange} className="w-full px-4 py-3 bg-white/50 border border-indigo-100 rounded-xl text-slate-700 font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-medium" />
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Section 5: Face Recognition (Toggleable) */}
              <div className="space-y-4 pb-20">
                <div className="flex items-center justify-between border-b border-indigo-50 pb-2 mb-4 mt-6">
                  <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest">
                    Biometric & Face ID
                  </h3>
                  {/* Toggle Switch */}
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" checked={showFace} onChange={(e) => {
                      setShowFace(e.target.checked);
                      setFormData(prev => ({ ...prev, face_attendance_enabled: e.target.checked }));
                    }} className="sr-only peer" />
                    <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-500"></div>
                  </label>
                </div>

                <AnimatePresence>
                  {showFace && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="pb-4">
                        <div className="flex flex-col md:flex-row gap-6 items-center">
                          {/* Enrollment Preview / Current Status */}
                          <div className="w-32 h-32 rounded-2xl bg-white border-2 border-dashed border-indigo-200 flex items-center justify-center overflow-hidden relative group">
                            {faceImage ? (
                              <img src={URL.createObjectURL(faceImage)} alt="Preview" className="w-full h-full object-cover" />
                            ) : existingFaceProfile ? (
                              <div className="text-emerald-500 flex flex-col items-center">
                                <FiCheckCircle size={32} />
                                <span className="text-[10px] uppercase font-bold mt-1">Enrolled</span>
                              </div>
                            ) : (
                              <FiCamera size={32} className="text-indigo-300" />
                            )}
                          </div>

                          <div className="flex-1 space-y-3">
                            <label className="flex items-center justify-center w-full md:w-auto px-6 py-3 bg-slate-800 text-white rounded-xl font-bold cursor-pointer hover:bg-slate-700 transition-all shadow-lg shadow-slate-200">
                              <FiUpload className="mr-2" />
                              {existingFaceProfile ? "Update Face Profile" : "Upload Face Image"}
                              <input type="file" accept="image/*" className="hidden" onChange={(e) => {
                                if (e.target.files[0]) setFaceImage(e.target.files[0]);
                              }} />
                            </label>
                            <p className="text-xs text-slate-500 font-medium">
                              Upload a clear front-facing photo for facial recognition attendance. Supported formats: JPG, PNG.
                            </p>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Sticky Submit Buttons */}
              <div className="sticky bottom-0 bg-white/80 backdrop-blur-xl p-6 border-t border-indigo-100 -mx-8 -mb-8 rounded-b-[32px] flex justify-end gap-4 z-10 transition-all">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-6 py-3 rounded-xl text-slate-500 font-bold hover:bg-slate-50 border border-slate-200 hover:border-slate-300 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-8 py-3 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 text-white font-bold shadow-lg shadow-indigo-200 hover:shadow-indigo-300 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {loading ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <FiSave className="w-5 h-5" /> Save Employee
                    </>
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default EmployeeForm;
