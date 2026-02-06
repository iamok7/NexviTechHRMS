import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FiPlus,
  FiX,
  FiSave,
  FiUser,
  FiShield,
  FiCheck,
  FiSearch,
} from "react-icons/fi";
import Api from "../../Api";

const PermissionManagement = ({ user, onRoleChange }) => {
  const [currentRoles, setCurrentRoles] = useState([]);
  const [currentPermissions, setCurrentPermissions] = useState([]);
  const [availableRoles, setAvailableRoles] = useState([]);
  const [availablePermissions, setAvailablePermissions] = useState([]);
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [showPermissionModal, setShowPermissionModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [searchRoleTerm, setSearchRoleTerm] = useState("");
  const [searchPermissionTerm, setSearchPermissionTerm] = useState("");

  useEffect(() => {
    if (user) {
      fetchUserPermissions();
      fetchAvailableData();
    }
  }, [user]);

  const fetchUserPermissions = async () => {
    try {
      const response = await Api.get(
        `/api/v1/rbac/users/inspect?email=${user.email}`
      );
      if (response.data.success) {
        setCurrentRoles(response.data.data.roles || []);
        setCurrentPermissions(response.data.data.perms || []);
      }
    } catch (error) {
      console.error("Error fetching user permissions:", error);
    }
  };

  const fetchAvailableData = async () => {
    try {
      const [rolesResponse, permsResponse] = await Promise.all([
        Api.get("/api/v1/rbac/roles"),
        Api.get("/api/v1/rbac/perms"),
      ]);

      if (rolesResponse.data.success) {
        setAvailableRoles(rolesResponse.data.data || []);
      }
      if (permsResponse.data.success) {
        setAvailablePermissions(permsResponse.data.data || []);
      }
    } catch (error) {
      console.error("Error fetching available data:", error);
    }
  };

  const handleAssignRole = async (roleName, roleObj) => {
    setLoading(true);
    try {
      const response = await Api.post("/api/v1/rbac/users/assign", {
        email: user.email,
        role: roleName,
      });

      if (response.data.success) {
        // ✅ 1. Update currentRoles immediately
        setCurrentRoles((prev) => [...prev, roleObj]);

        // ✅ 2. Remove from availableRoles
        setAvailableRoles((prev) => prev.filter((r) => r.name !== roleName));

        // ✅ 3. Close modal if used
        setShowRoleModal(false);
        console.log(`Role '${roleName}' assigned successfully.`);
      } else {
        throw new Error(response.data.message || "API response not successful");
      }
    } catch (error) {
      console.error("Error assigning role:", error);
      alert(
        error.response?.data?.message ||
        "Failed to assign role. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleGrantPermission = async (permissionCode) => {
    setLoading(true);
    try {
      // Dummy API call - replace with actual API when ready
      console.log(
        "Granting permission:",
        permissionCode,
        "to user:",
        user.email
      );

      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 1000));

      // For now, just update locally
      setCurrentPermissions((prev) => [...prev, permissionCode]);
      setShowPermissionModal(false);

      alert(
        `Permission ${permissionCode} granted successfully! (This is a demo - API not implemented yet)`
      );
    } catch (error) {
      console.error("Error granting permission:", error);
      alert("Failed to grant permission. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // ✅ Updated Role Removal Function (real API)
  const handleRemoveRole = async (roleName) => {
    setLoading(true);
    try {
      // Real API call
      const payload = {
        email: user.email, // assuming `user` object has the email of the target employee
        role: roleName, // passing role name instead of ID
      };

      await Api.post("/api/v1/rbac/users/unassign", payload);

      // Update UI locally (remove the role from the list)
      setCurrentRoles((prev) => prev.filter((r) => r.name !== roleName));

      // alert(`Role "${roleName}" removed successfully!`);
    } catch (error) {
      console.error("Error removing role:", error);
      alert(
        error.response?.data?.message ||
        "Failed to remove role. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRemovePermission = async (permissionCode) => {
    setLoading(true);
    try {
      // Dummy API call - replace with actual API when ready
      console.log(
        "Removing permission:",
        permissionCode,
        "from user:",
        user.email
      );

      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 1000));

      // For now, just update locally
      setCurrentPermissions((prev) =>
        prev.filter((perm) => perm !== permissionCode)
      );

      alert(
        `Permission ${permissionCode} removed successfully! (This is a demo - API not implemented yet)`
      );
    } catch (error) {
      console.error("Error removing permission:", error);
      alert("Failed to remove permission. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const filteredRoles = availableRoles.filter(
    (role) =>
      role.name.toLowerCase().includes(searchRoleTerm.toLowerCase()) ||
      role.code.toLowerCase().includes(searchRoleTerm.toLowerCase())
  );

  const filteredPermissions = availablePermissions.filter(
    (perm) =>
      perm.name.toLowerCase().includes(searchPermissionTerm.toLowerCase()) ||
      perm.code.toLowerCase().includes(searchPermissionTerm.toLowerCase())
  );

  // Update the getPermissionCategory function to handle both strings and objects
  const getPermissionCategory = (permission) => {
    // Extract the code whether it's a string or object
    const permissionCode =
      typeof permission === "string" ? permission : permission.code;

    if (permissionCode.includes("attendance")) return "Attendance";
    if (permissionCode.includes("employee")) return "Employee";
    if (permissionCode.includes("leave")) return "Leave";
    if (permissionCode.includes("rbac")) return "RBAC";
    return "Other";
  };

  // Update the groupPermissionsByCategory function to handle both cases
  const groupPermissionsByCategory = (permissions) => {
    const grouped = {};
    permissions.forEach((perm) => {
      const category = getPermissionCategory(perm);
      if (!grouped[category]) {
        grouped[category] = [];
      }
      grouped[category].push(perm);
    });
    return grouped;
  };

  const groupedPermissions = groupPermissionsByCategory(currentPermissions);

  return (
    <div className="space-y-6">
      {/* Roles Section */}
      <div className="bg-white/50 dark:bg-gray-800/50 backdrop-blur-md border border-white/40 dark:border-gray-700/50 rounded-2xl shadow-sm p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center">
              <FiUser className="w-5 h-5 mr-2 text-blue-500" />
              User Roles
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Manage user role assignments and access levels
            </p>
          </div>
          <button
            onClick={() => setShowRoleModal(true)}
            className="flex items-center space-x-2 bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-2xl transition-colors"
          >
            <FiPlus className="w-4 h-4" />
            <span>Add Role</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {currentRoles.map((role) => (
            <div
              key={role.id}
              className="p-4 bg-white/40 dark:bg-gray-700/40 rounded-2xl border border-white/40 dark:border-gray-600/50"
            >
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-medium text-gray-900 dark:text-white">
                  {role.name}
                </h4>
                <button
                  onClick={() => handleRemoveRole(role.name)}
                  disabled={loading}
                  className="p-1 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                  title="Remove role"
                >
                  <FiX className="w-4 h-4" />
                </button>
              </div>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">
                Code: <span className="font-mono">{role.code}</span>
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                ID: {role.id}
              </p>
            </div>
          ))}
        </div>

        {currentRoles.length === 0 && (
          <div className="text-center py-8">
            <FiUser className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
            <p className="text-gray-500 dark:text-gray-400">
              No roles assigned to this user
            </p>
            <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">
              Click "Add Role" to assign roles
            </p>
          </div>
        )}
      </div>

      {/* Permissions Section */}
      <div className="bg-white/50 dark:bg-gray-800/50 backdrop-blur-md border border-white/40 dark:border-gray-700/50 rounded-2xl shadow-sm p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center">
              <FiShield className="w-5 h-5 mr-2 text-green-500" />
              User Permissions
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Manage individual permissions and access rights
            </p>
          </div>
          <button
            onClick={() => setShowPermissionModal(true)}
            className="flex items-center space-x-2 bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-2xl transition-colors"
          >
            <FiPlus className="w-4 h-4" />
            <span>Add Permission</span>
          </button>
        </div>

        {Object.keys(groupedPermissions).map((category) => (
          <div key={category} className="mb-6 last:mb-0">
            <h4 className="font-medium text-gray-900 dark:text-white mb-3">
              {category} Permissions
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {groupedPermissions[category].map((permission) => (
                <div
                  key={permission}
                  className="flex items-center justify-between p-3 bg-white/40 dark:bg-gray-700/40 rounded-2xl border border-white/40 dark:border-gray-700/30"
                >
                  <div className="flex items-center space-x-3">
                    <FiCheck className="w-4 h-4 text-green-500" />
                    <span className="text-sm font-mono text-gray-700 dark:text-gray-300">
                      {permission}
                    </span>
                  </div>
                  <button
                    onClick={() => handleRemovePermission(permission)}
                    disabled={loading}
                    className="p-1 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                    title="Remove permission"
                  >
                    <FiX className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        ))}

        {currentPermissions.length === 0 && (
          <div className="text-center py-8">
            <FiShield className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
            <p className="text-gray-500 dark:text-gray-400">
              No permissions assigned to this user
            </p>
            <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">
              Click "Add Permission" to grant permissions
            </p>
          </div>
        )}
      </div>

      {/* Add Role Modal */}
      <AnimatePresence>
        {showRoleModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-[#0009] bg-opacity-50 flex items-center justify-center z-50 p-4"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white dark:bg-gray-800 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
                <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
                  Assign Role to {user.name || user.email}
                </h3>
                <button
                  onClick={() => setShowRoleModal(false)}
                  className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded-2xl transition-colors"
                >
                  <FiX className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6">
                {/* Search */}
                <div className="relative mb-4">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <FiSearch className="text-gray-400" />
                  </div>
                  <input
                    type="text"
                    placeholder="Search roles..."
                    value={searchRoleTerm}
                    onChange={(e) => setSearchRoleTerm(e.target.value)}
                    className="pl-10 pr-4 py-2 w-full bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-2xl text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                {/* Roles List */}
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {filteredRoles.map((role) => {
                    const alreadyAssigned = currentRoles.some(
                      (r) => r.name === role.name
                    );

                    return (
                      <div
                        key={role.id}
                        className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-2xl border border-gray-200 dark:border-gray-600"
                      >
                        <div>
                          <h4 className="font-medium text-gray-900 dark:text-white">
                            {role.name}
                          </h4>
                          <p className="text-sm text-gray-500 dark:text-gray-400">
                            Code: <span className="font-mono">{role.code}</span>
                          </p>
                          <p className="text-sm text-gray-500 dark:text-gray-400">
                            ID: {role.id}
                          </p>
                        </div>
                        <button
                          onClick={() => handleAssignRole(role.name, role)}
                          disabled={
                            loading ||
                            currentRoles.some((r) => r.id === role.id)
                          }
                          className="px-4 py-2 bg-blue-500 hover:bg-blue-600 disabled:bg-blue-300 text-white rounded-2xl transition-colors flex items-center space-x-2"
                        >
                          <FiPlus className="w-4 h-4" />
                          <span>
                            {currentRoles.some((r) => r.id === role.id)
                              ? "Assigned"
                              : "Assign"}
                          </span>
                        </button>
                      </div>
                    );
                  })}
                </div>

                {filteredRoles.length === 0 && (
                  <div className="text-center py-8">
                    <p className="text-gray-500 dark:text-gray-400">
                      No roles found matching your search
                    </p>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Add Permission Modal */}
      <AnimatePresence>
        {showPermissionModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-[#0009] bg-opacity-50 flex items-center justify-center z-50 p-4"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white dark:bg-gray-800 rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
                <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
                  Grant Permission to {user.name || user.email}
                </h3>
                <button
                  onClick={() => setShowPermissionModal(false)}
                  className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded-2xl transition-colors"
                >
                  <FiX className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6">
                {/* Search */}
                <div className="relative mb-4">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <FiSearch className="text-gray-400" />
                  </div>
                  <input
                    type="text"
                    placeholder="Search permissions..."
                    value={searchPermissionTerm}
                    onChange={(e) => setSearchPermissionTerm(e.target.value)}
                    className="pl-10 pr-4 py-2 w-full bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-2xl text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                {/* Permissions List by Category */}
                <div className="space-y-6 max-h-96 overflow-y-auto">
                  {Object.entries(
                    groupPermissionsByCategory(filteredPermissions)
                  ).map(([category, perms]) => (
                    <div key={category}>
                      <h4 className="font-medium text-gray-900 dark:text-white mb-3">
                        {category} Permissions
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {perms.map((perm) => (
                          <div
                            key={perm.id}
                            className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-2xl border border-gray-200 dark:border-gray-600"
                          >
                            <div>
                              <h5 className="font-medium text-gray-900 dark:text-white text-sm">
                                {perm.name}
                              </h5>
                              <p className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                                {perm.code}
                              </p>
                            </div>
                            <button
                              onClick={() => handleGrantPermission(perm.code)}
                              disabled={
                                loading ||
                                currentPermissions.includes(perm.code)
                              }
                              className="px-3 py-1 bg-green-500 hover:bg-green-600 disabled:bg-green-300 text-white rounded-2xl transition-colors text-sm flex items-center space-x-1"
                            >
                              <FiPlus className="w-3 h-3" />
                              <span>
                                {currentPermissions.includes(perm.code)
                                  ? "Granted"
                                  : "Grant"}
                              </span>
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                {filteredPermissions.length === 0 && (
                  <div className="text-center py-8">
                    <p className="text-gray-500 dark:text-gray-400">
                      No permissions found matching your search
                    </p>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default PermissionManagement;
