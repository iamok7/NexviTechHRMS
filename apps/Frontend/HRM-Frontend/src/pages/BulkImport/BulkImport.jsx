import React, { useState, useEffect } from "react";
import * as XLSX from "xlsx";
import Api from "../../Api"; // Adjust import path if needed
import Swal from "sweetalert2";
import { FiUpload, FiCheckCircle, FiAlertCircle, FiLoader } from "react-icons/fi";

const BulkImport = () => {
    const [file, setFile] = useState(null);
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(false);
    const [syncStatus, setSyncStatus] = useState([]); // { emp_code, status, message }
    const [masters, setMasters] = useState({
        companies: [],
        departments: [],
        trades: [], // Mapped from Designation in Excel
        locations: [],
    });

    // Fetch needed masters for mapping Names -> IDs
    useEffect(() => {
        fetchMasters();
    }, []);

    const fetchMasters = async () => {
        try {
            const [compRes, deptRes, tradeRes, locRes] = await Promise.all([
                Api.get("/api/v1/master/companies?limit=100"),
                Api.get("/api/v1/master/departments?limit=100"),
                Api.get("/api/v1/trades?limit=100"),
                Api.get("/api/v1/master/locations?limit=100"),
            ]);

            setMasters({
                companies: compRes.data.data || [],
                departments: deptRes.data.data || [],
                trades: tradeRes.data.data || [],
                locations: locRes.data.data || [],
            });
        } catch (err) {
            console.error("Error fetching masters:", err);
            Swal.fire("Error", "Failed to load master data. Import may fail.", "error");
        }
    };

    const handleFileChange = (e) => {
        const selectedFile = e.target.files[0];
        setFile(selectedFile);
        if (selectedFile) {
            readExcel(selectedFile);
        }
    };

    const readExcel = (file) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            const binaryStr = e.target.result;
            const workbook = XLSX.read(binaryStr, { type: "binary" });
            const sheetName = workbook.SheetNames[0];
            const sheet = workbook.Sheets[sheetName];
            const jsonData = XLSX.utils.sheet_to_json(sheet);
            setData(jsonData);
            setSyncStatus(jsonData.map(row => ({ emp_code: row.emp_code, status: 'pending', message: 'Ready' })));
        };
        reader.readAsBinaryString(file);
    };

    // Helper to find ID by Name (Case Insensitive)
    const findId = (list, name) => {
        if (!name) return null;
        const item = list.find(i => i.name.toLowerCase() === name.trim().toLowerCase());
        return item ? item.id : null;
    };

    const handleImport = async () => {
        setLoading(true);
        const results = [...syncStatus];

        // 1. Fetch All Employees to map Code -> ID
        let employeeMap = {};
        try {
            const empRes = await Api.get("/api/v1/employees?limit=1000"); // Assuming limit is sufficient
            if (empRes.data.success) {
                (empRes.data.data || []).forEach(emp => {
                    if (emp.employee_code) {
                        employeeMap[emp.employee_code.toLowerCase()] = emp.id;
                    }
                });
            }
        } catch (err) {
            Swal.fire("Error", "Failed to fetch existing employees", "error");
            setLoading(false);
            return;
        }

        for (let i = 0; i < data.length; i++) {
            const row = data[i];
            if (!row.emp_code) continue;

            const empCode = row.emp_code.toString().trim().toLowerCase();
            const empId = employeeMap[empCode];

            // CHECK 1: Employee Exists?
            if (!empId) {
                results[i] = { ...results[i], status: 'skipped', message: 'Employee Not Found' };
                setSyncStatus([...results]);
                continue; // SKIP if not found
            }

            // CHECK 2: Attendance Data
            const year = row.year || new Date().getFullYear();
            const month = row.month || (new Date().getMonth() + 1);
            const presentDays = parseInt(row.present_days) || 0;

            if (presentDays <= 0) {
                results[i] = { ...results[i], status: 'skipped', message: 'No Present Days' };
                setSyncStatus([...results]);
                continue;
            }

            try {
                // GENERATE PUNCHES
                // Strategy: Create IN/OUT punches for the first N days of the month (excluding weekends if possible, but simplified for now: just 1..N)
                // Note: This is a "Blind Fill". For better accuracy, we'd need actual dates.
                // As per request "fill db using this sheet", we simulate punches.

                let daysFilled = 0;
                let currentDay = 1;

                while (daysFilled < presentDays && currentDay <= 31) {
                    // Construct Date
                    const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(currentDay).padStart(2, '0')}`;

                    // Skip if date is invalid (e.g., Feb 30)
                    const checkDate = new Date(dateStr);
                    if (checkDate.getMonth() + 1 !== parseInt(month)) {
                        currentDay++;
                        continue;
                    }

                    // Call API for IN Punch
                    await Api.post("/api/v1/attendance/punches", {
                        employee_id: empId,
                        ts: `${dateStr}T09:00:00`,
                        kind: "in",
                        source: "manual",
                        note: "Bulk Import"
                    });

                    // Call API for OUT Punch
                    await Api.post("/api/v1/attendance/punches", {
                        employee_id: empId,
                        ts: `${dateStr}T18:00:00`,
                        kind: "out",
                        source: "manual",
                        note: "Bulk Import"
                    });

                    daysFilled++;
                    currentDay++;
                }

                results[i] = { ...results[i], status: 'success', message: `Filled ${daysFilled} Days` };

            } catch (error) {
                console.error(error);
                results[i] = { ...results[i], status: 'error', message: 'Punch Gen Failed' };
            }
            setSyncStatus([...results]);
        }
        setLoading(false);
        Swal.fire("Completed", "Attendance Import Process Finished", "success");
    };

    return (
        <div className="p-6 bg-gray-50 dark:bg-gray-900 min-h-screen">
            <div className="max-w-7xl mx-auto">
                <div className="flex justify-between items-center mb-6">
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Bulk Import & Attendance</h1>
                </div>

                {/* Upload Section */}
                <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm mb-6">
                    <div className="flex items-center gap-4">
                        <input
                            type="file"
                            accept=".xlsx, .xls"
                            onChange={handleFileChange}
                            className="block w-full text-sm text-gray-500
                        file:mr-4 file:py-2 file:px-4
                        file:rounded-full file:border-0
                        file:text-sm file:font-semibold
                        file:bg-blue-50 file:text-blue-700
                        hover:file:bg-blue-100"
                        />
                        <button
                            onClick={handleImport}
                            disabled={!file || loading}
                            className={`px-6 py-2 rounded-xl text-white font-medium flex items-center gap-2 ${!file || loading ? 'bg-gray-400' : 'bg-blue-600 hover:bg-blue-700'}`}
                        >
                            {loading ? <FiLoader className="animate-spin" /> : <FiUpload />}
                            Import & Sync
                        </button>
                    </div>
                    <p className="mt-2 text-sm text-gray-500">Supports: .xlsx (Columns: emp_code, employee_name, designation, department, location, present_days, ...)</p>
                </div>

                {/* Preview Table */}
                {data.length > 0 && (
                    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm text-gray-500 dark:text-gray-400">
                                <thead className="bg-gray-50 dark:bg-gray-700 text-xs uppercase text-gray-700 dark:text-gray-300">
                                    <tr>
                                        <th className="px-6 py-3">Emp Code</th>
                                        <th className="px-6 py-3">Name</th>
                                        <th className="px-6 py-3">Trade (Desig)</th>
                                        <th className="px-6 py-3">Status</th>
                                        <th className="px-6 py-3">Message</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {data.map((row, idx) => {
                                        const status = syncStatus[idx]?.status;
                                        return (
                                            <tr key={idx} className="border-b dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700">
                                                <td className="px-6 py-4">{row.emp_code}</td>
                                                <td className="px-6 py-4">{row.employee_name}</td>
                                                <td className="px-6 py-4">{row.designation}</td>
                                                <td className="px-6 py-4">
                                                    {status === 'success' && <span className="text-green-600 flex items-center gap-1"><FiCheckCircle /> Created</span>}
                                                    {status === 'skipped' && <span className="text-yellow-600">Skipped</span>}
                                                    {status === 'error' && <span className="text-red-600 flex items-center gap-1"><FiAlertCircle /> Error</span>}
                                                    {status === 'pending' && <span className="text-gray-400">Pending</span>}
                                                </td>
                                                <td className="px-6 py-4">{syncStatus[idx]?.message}</td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default BulkImport;
