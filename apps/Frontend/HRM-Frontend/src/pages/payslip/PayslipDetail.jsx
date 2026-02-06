// import { useState, useEffect } from "react";
// import {
//   FiDownload,
//   FiCalendar,
//   FiDollarSign,
//   FiUsers,
//   FiBriefcase,
//   FiMapPin,
//   FiCheckCircle,
// } from "react-icons/fi";
// import { FaRupeeSign } from "react-icons/fa";
// import Api from "../../Api";

// export default function PayslipDetail({
//   employeeId,
//   companyId,
//   year,
//   month,
//   onDownload,
//   onBack,
// }) {
//   const [payslipDetail, setPayslipDetail] = useState(null);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState("");

//   useEffect(() => {
//     if (employeeId && companyId) {
//       fetchPayslipDetail();
//     }
//   }, [employeeId, companyId, year, month]);

//   const fetchPayslipDetail = async () => {
//     try {
//       setLoading(true);
//       setError("");

//       let url = `/api/v1/payroll/payslips/${employeeId}?company_id=${companyId}&year=${year}&month=${month}`;
//       console.log(url);

//       const response = await Api.get(
//         `/api/v1/payroll/payslips/${employeeId}?company_id=${companyId}&year=${year}&month=${month}`
//       );

//       if (response.data.success) {
//         setPayslipDetail(response.data.data);
//       } else {
//         setError("Failed to fetch payslip details");
//       }
//     } catch (error) {
//       console.error("Error fetching payslip detail:", error);
//       setError("Error loading payslip details");
//     } finally {
//       setLoading(false);
//     }
//   };

//   const formatCurrency = (amount) => {
//     return new Intl.NumberFormat("en-IN", {
//       style: "currency",
//       currency: "INR",
//       minimumFractionDigits: 2,
//       maximumFractionDigits: 2,
//     }).format(amount || 0);
//   };

//   const formatDate = (dateString) => {
//     if (!dateString) return "N/A";
//     return new Date(dateString).toLocaleDateString("en-IN", {
//       day: "numeric",
//       month: "short",
//       year: "numeric",
//     });
//   };

//   if (loading) {
//     return (
//       <div className="flex items-center justify-center h-64">
//         <div className="text-gray-500 dark:text-gray-400">
//           Loading payslip details...
//         </div>
//       </div>
//     );
//   }

//   if (error) {
//     return (
//       <div className="text-center py-8">
//         <div className="text-red-400 dark:text-red-500 text-lg">{error}</div>
//       </div>
//     );
//   }

//   if (!payslipDetail) {
//     return (
//       <div className="text-center py-8">
//         <div className="text-gray-400 dark:text-gray-500 text-lg">
//           No payslip data found
//         </div>
//       </div>
//     );
//   }

//   const {
//     employee,
//     company,
//     run,
//     earnings,
//     deductions,
//     totals,
//     attendance,
//     earnings_summary,
//     deductions_summary,
//   } = payslipDetail;

//   return (
//     <div className="space-y-6">
//       {/* Header Card */}
//       <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-6">
//         <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
//           <div>
//             <h2 className="text-xl font-bold text-gray-900 dark:text-white">
//               {employee.name} - {employee.code}
//             </h2>
//             <p className="text-gray-600 dark:text-gray-400">
//               {employee.designation} • {employee.department}
//             </p>
//           </div>

//           <div className="flex flex-wrap gap-3">
//             <button
//               onClick={onDownload}
//               className="flex items-center space-x-2 bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-2xl transition-colors"
//             >
//               <FiDownload className="w-4 h-4" />
//               <span>Download Payslip</span>
//             </button>

//             <div className="px-4 py-2 bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 rounded-2xl">
//               <div className="flex items-center space-x-2">
//                 <FiCalendar className="w-4 h-4" />
//                 <span>
//                   {run.month}/{run.year} • {run.status}
//                 </span>
//               </div>
//             </div>
//           </div>
//         </div>
//       </div>

//       <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
//         {/* Left Column - Employee & Company Info */}
//         <div className="space-y-6">
//           {/* Employee Information Card */}
//           <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-6">
//             <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
//               <FiUsers className="mr-2" />
//               Employee Information
//             </h3>

//             <div className="space-y-3">
//               <div className="flex justify-between">
//                 <span className="text-gray-600 dark:text-gray-400">
//                   Employee Code:
//                 </span>
//                 <span className="font-medium text-gray-900 dark:text-white">
//                   {employee.code}
//                 </span>
//               </div>
//               <div className="flex justify-between">
//                 <span className="text-gray-600 dark:text-gray-400">
//                   Department:
//                 </span>
//                 <span className="font-medium text-gray-900 dark:text-white">
//                   {employee.department}
//                 </span>
//               </div>
//               <div className="flex justify-between">
//                 <span className="text-gray-600 dark:text-gray-400">
//                   Designation:
//                 </span>
//                 <span className="font-medium text-gray-900 dark:text-white">
//                   {employee.designation}
//                 </span>
//               </div>
//               <div className="flex justify-between">
//                 <span className="text-gray-600 dark:text-gray-400">
//                   Location:
//                 </span>
//                 <span className="font-medium text-gray-900 dark:text-white">
//                   {employee.location}
//                 </span>
//               </div>
//               <div className="flex justify-between">
//                 <span className="text-gray-600 dark:text-gray-400">Grade:</span>
//                 <span className="font-medium text-gray-900 dark:text-white">
//                   {employee.grade}
//                 </span>
//               </div>
//               <div className="flex justify-between">
//                 <span className="text-gray-600 dark:text-gray-400">
//                   Date of Joining:
//                 </span>
//                 <span className="font-medium text-gray-900 dark:text-white">
//                   {formatDate(employee.doj)}
//                 </span>
//               </div>
//             </div>
//           </div>

//           {/* Company Information Card */}
//           <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-6">
//             <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
//               <FiBriefcase className="mr-2" />
//               Company Information
//             </h3>

//             <div className="space-y-3">
//               <div className="flex justify-between">
//                 <span className="text-gray-600 dark:text-gray-400">
//                   Company:
//                 </span>
//                 <span className="font-medium text-gray-900 dark:text-white">
//                   {company.name}
//                 </span>
//               </div>
//               <div className="flex justify-between">
//                 <span className="text-gray-600 dark:text-gray-400">
//                   Company Code:
//                 </span>
//                 <span className="font-medium text-gray-900 dark:text-white">
//                   {company.code}
//                 </span>
//               </div>
//               <div className="flex justify-between">
//                 <span className="text-gray-600 dark:text-gray-400">
//                   Cost Center:
//                 </span>
//                 <span className="font-medium text-gray-900 dark:text-white">
//                   {employee.cost_center}
//                 </span>
//               </div>
//             </div>
//           </div>

//           {/* Attendance Card */}
//           <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-6">
//             <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
//               <FiCalendar className="mr-2" />
//               Attendance Summary
//             </h3>

//             <div className="space-y-3">
//               <div className="flex justify-between">
//                 <span className="text-gray-600 dark:text-gray-400">
//                   Period:
//                 </span>
//                 <span className="font-medium text-gray-900 dark:text-white">
//                   {formatDate(run.period_start)} - {formatDate(run.period_end)}
//                 </span>
//               </div>
//               <div className="flex justify-between">
//                 <span className="text-gray-600 dark:text-gray-400">
//                   Total Days:
//                 </span>
//                 <span className="font-medium text-gray-900 dark:text-white">
//                   {attendance.days_in_period}
//                 </span>
//               </div>
//               <div className="flex justify-between">
//                 <span className="text-gray-600 dark:text-gray-400">
//                   Days Worked:
//                 </span>
//                 <span className="font-medium text-gray-900 dark:text-white">
//                   {attendance.days_worked}
//                 </span>
//               </div>
//               <div className="flex justify-between">
//                 <span className="text-gray-600 dark:text-gray-400">
//                   LOP Days:
//                 </span>
//                 <span className="font-medium text-gray-900 dark:text-white">
//                   {attendance.lop_days}
//                 </span>
//               </div>
//               <div className="flex justify-between">
//                 <span className="text-gray-600 dark:text-gray-400">
//                   OT Hours:
//                 </span>
//                 <span className="font-medium text-gray-900 dark:text-white">
//                   {attendance.ot_hours}
//                 </span>
//               </div>
//             </div>
//           </div>
//         </div>

//         {/* Middle Column - Earnings */}
//         <div className="lg:col-span-2 space-y-6">
//           {/* Earnings Card */}
//           <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-6">
//             <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
//               <FiDollarSign className="mr-2" />
//               Earnings
//             </h3>

//             <div className="space-y-4">
//               {earnings.map((earning, index) => (
//                 <div
//                   key={index}
//                   className="flex items-center justify-between p-3 bg-green-50 dark:bg-green-900/20 rounded-2xl"
//                 >
//                   <div>
//                     <div className="font-medium text-gray-900 dark:text-white">
//                       {earning.name}
//                     </div>
//                     <div className="text-sm text-gray-500 dark:text-gray-400">
//                       Code: {earning.code}
//                     </div>
//                   </div>
//                   <div className="text-lg font-bold text-green-600 dark:text-green-400">
//                     {formatCurrency(earning.amount)}
//                   </div>
//                 </div>
//               ))}

//               {/* Earnings Summary */}
//               <div className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
//                 <div className="grid grid-cols-2 gap-4">
//                   <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-2xl">
//                     <div className="text-sm text-blue-600 dark:text-blue-400">
//                       Basic Salary
//                     </div>
//                     <div className="text-lg font-bold text-gray-900 dark:text-white">
//                       {formatCurrency(earnings_summary.basic)}
//                     </div>
//                   </div>
//                   <div className="p-3 bg-purple-50 dark:bg-purple-900/20 rounded-2xl">
//                     <div className="text-sm text-purple-600 dark:text-purple-400">
//                       House Rent Allowance
//                     </div>
//                     <div className="text-lg font-bold text-gray-900 dark:text-white">
//                       {formatCurrency(earnings_summary.hra)}
//                     </div>
//                   </div>
//                 </div>
//               </div>
//             </div>
//           </div>

//           {/* Deductions Card */}
//           <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-6">
//             <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
//               Deductions
//             </h3>

//             <div className="space-y-4">
//               {deductions.map((deduction, index) => (
//                 <div
//                   key={index}
//                   className="flex items-center justify-between p-3 bg-red-50 dark:bg-red-900/20 rounded-2xl"
//                 >
//                   <div>
//                     <div className="font-medium text-gray-900 dark:text-white">
//                       {deduction.name}
//                     </div>
//                     <div className="text-sm text-gray-500 dark:text-gray-400">
//                       Code: {deduction.code}
//                     </div>
//                   </div>
//                   <div className="text-lg font-bold text-red-600 dark:text-red-400">
//                     {formatCurrency(deduction.amount)}
//                   </div>
//                 </div>
//               ))}

//               {/* Deductions Summary */}
//               <div className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
//                 <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
//                   <div className="p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-2xl">
//                     <div className="text-sm text-yellow-600 dark:text-yellow-400">
//                       PF Employee
//                     </div>
//                     <div className="text-lg font-bold text-gray-900 dark:text-white">
//                       {formatCurrency(deductions_summary.pf_employee)}
//                     </div>
//                   </div>
//                   <div className="p-3 bg-red-50 dark:bg-red-900/20 rounded-2xl">
//                     <div className="text-sm text-red-600 dark:text-red-400">
//                       Professional Tax
//                     </div>
//                     <div className="text-lg font-bold text-gray-900 dark:text-white">
//                       {formatCurrency(deductions_summary.professional_tax)}
//                     </div>
//                   </div>
//                   <div className="p-3 bg-gray-50 dark:bg-gray-700/20 rounded-2xl">
//                     <div className="text-sm text-gray-600 dark:text-gray-400">
//                       Total Deductions
//                     </div>
//                     <div className="text-lg font-bold text-gray-900 dark:text-white">
//                       {formatCurrency(deductions_summary.total_deductions)}
//                     </div>
//                   </div>
//                 </div>
//               </div>
//             </div>
//           </div>

//           {/* Total Summary Card */}
//           <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-6">
//             <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
//               Payment Summary
//             </h3>

//             <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
//               <div className="p-4 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-2xl">
//                 <div className="text-sm">Gross Pay</div>
//                 <div className="text-2xl font-bold">
//                   {formatCurrency(totals.gross_pay)}
//                 </div>
//               </div>

//               <div className="p-4 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-2xl">
//                 <div className="text-sm">Total Deductions</div>
//                 <div className="text-2xl font-bold">
//                   {formatCurrency(deductions_summary.total_deductions)}
//                 </div>
//               </div>

//               <div className="p-4 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-2xl">
//                 <div className="text-sm">Net Pay</div>
//                 <div className="text-2xl font-bold">
//                   {formatCurrency(totals.net_pay)}
//                 </div>
//               </div>
//             </div>

//             <div className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
//               <div className="flex justify-between items-center">
//                 <div>
//                   <div className="text-sm text-gray-600 dark:text-gray-400">
//                     Processed On
//                   </div>
//                   <div className="font-medium text-gray-900 dark:text-white">
//                     {formatDate(run.processed_on)}
//                   </div>
//                 </div>
//                 <div className="px-4 py-2 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 rounded-full">
//                   Status: {run.status}
//                 </div>
//               </div>
//             </div>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// }


import { useState, useEffect, useRef } from "react";
import { FiDownload, FiCalendar, FiDollarSign, FiUsers, FiBriefcase, FiPrinter } from "react-icons/fi";
import { FaRupeeSign } from "react-icons/fa";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import Api from "../../Api";



export default function PayslipDetail({
  payslipId,
  employeeId,
  companyId,
  year,
  month,
  onDownload,
  onBack,
}) {
  const [payslipDetail, setPayslipDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);
  const payslipRef = useRef(null);

  useEffect(() => {
    if (payslipId && companyId) {
      fetchPayslipDetail();
    }
  }, [payslipId, companyId, year, month]);

  const fetchPayslipDetail = async () => {
    try {
      setLoading(true);
      setError("");

      // Debug log
      console.log("Fetching payslip detail with:", {
        payslipId,
        employeeId,
        companyId,
        year,
        month
      });

      // Use payslipId (the payslip's primary key) in the URL
      const url = `/api/v1/payroll/payslips/${payslipId}`;
      console.log("API URL:", url);

      const response = await Api.get(url, {
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        }
      });

      console.log("API Response:", response);

      if (response.data && response.data.success) {
        setPayslipDetail(response.data.data);
      } else {
        setError(response.data?.message || "Failed to fetch payslip details");
      }
    } catch (error) {
      console.error("Error fetching payslip detail:", error);
      console.error("Error details:", {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status
      });

      setError(error.response?.data?.message || error.message || "Error loading payslip details");
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPDF = async () => {
    if (!payslipRef.current) return;

    try {
      setDownloading(true);

      // Create a temporary div to hold the payslip content for PDF
      const tempDiv = document.createElement('div');
      tempDiv.style.position = 'absolute';
      tempDiv.style.left = '-9999px';
      tempDiv.style.width = '800px';
      tempDiv.style.backgroundColor = 'white';
      tempDiv.style.padding = '20px';
      tempDiv.style.fontFamily = 'Arial, sans-serif';

      // Create PDF content
      tempDiv.innerHTML = `
        <div style="text-align: center; margin-bottom: 30px; border-bottom: 2px solid #333; padding-bottom: 20px;">
          <h1 style="font-size: 28px; margin: 0; color: #1a202c;">${payslipDetail.company.name}</h1>
          <p style="font-size: 16px; color: #4a5568; margin: 5px 0;">Salary Slip</p>
          <p style="font-size: 14px; color: #718096; margin: 5px 0;">
            Period: ${formatDate(payslipDetail.run.period_start)} to ${formatDate(payslipDetail.run.period_end)}
          </p>
        </div>

        <div style="margin-bottom: 30px;">
          <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
            <div>
              <h3 style="margin: 0; color: #2d3748;">Employee Information</h3>
              <p style="margin: 5px 0; color: #4a5568;"><strong>Name:</strong> ${payslipDetail.employee.name}</p>
              <p style="margin: 5px 0; color: #4a5568;"><strong>Employee ID:</strong> ${payslipDetail.employee.code}</p>
              <p style="margin: 5px 0; color: #4a5568;"><strong>Department:</strong> ${payslipDetail.employee.department}</p>
              <p style="margin: 5px 0; color: #4a5568;"><strong>Designation:</strong> ${payslipDetail.employee.designation}</p>
            </div>
            <div style="text-align: right;">
              <p style="margin: 5px 0; color: #4a5568;"><strong>Payment Date:</strong> ${formatDate(payslipDetail.run.processed_on)}</p>
              <p style="margin: 5px 0; color: #4a5568;"><strong>Status:</strong> ${payslipDetail.run.status.toUpperCase()}</p>
            </div>
          </div>
        </div>

        <div style="display: flex; justify-content: space-between; margin-bottom: 30px;">
          <div style="width: 48%;">
            <h4 style="background-color: #2b6cb0; color: white; padding: 8px; margin: 0 0 10px 0;">Earnings</h4>
            ${payslipDetail.earnings.map(earning => `
              <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e2e8f0;">
                <span>${earning.name}</span>
                <span><strong>${formatCurrency(earning.amount)}</strong></span>
              </div>
            `).join('')}
            <div style="display: flex; justify-content: space-between; padding: 8px 0; border-top: 2px solid #2b6cb0; font-weight: bold;">
              <span>Total Earnings</span>
              <span>${formatCurrency(payslipDetail.totals.gross_pay)}</span>
            </div>
          </div>

          <div style="width: 48%;">
            <h4 style="background-color: #c53030; color: white; padding: 8px; margin: 0 0 10px 0;">Deductions</h4>
            ${payslipDetail.deductions.map(deduction => `
              <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e2e8f0;">
                <span>${deduction.name}</span>
                <span><strong>${formatCurrency(deduction.amount)}</strong></span>
              </div>
            `).join('')}
            <div style="display: flex; justify-content: space-between; padding: 8px 0; border-top: 2px solid #c53030; font-weight: bold;">
              <span>Total Deductions</span>
              <span>${formatCurrency(payslipDetail.deductions_summary.total_deductions)}</span>
            </div>
          </div>
        </div>

        <div style="background-color: #38a169; color: white; padding: 15px; text-align: center; margin-top: 20px; border-radius: 5px;">
          <h3 style="margin: 0 0 10px 0;">Net Pay</h3>
          <p style="font-size: 24px; font-weight: bold; margin: 0;">${formatCurrency(payslipDetail.totals.net_pay)}</p>
          <p style="margin: 5px 0 0 0; font-size: 12px; opacity: 0.9;">Amount in Indian Rupees</p>
        </div>

        <div style="margin-top: 30px; font-size: 10px; color: #718096; text-align: center; border-top: 1px solid #e2e8f0; padding-top: 10px;">
          <p>This is a computer-generated document and does not require a signature.</p>
          <p>© ${new Date().getFullYear()} ${payslipDetail.company.name}. All rights reserved.</p>
        </div>
      `;

      document.body.appendChild(tempDiv);

      // Convert to canvas
      const canvas = await html2canvas(tempDiv, {
        scale: 2,
        useCORS: true,
        logging: false
      });

      // Remove temporary div
      document.body.removeChild(tempDiv);

      // Create PDF
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgWidth = 210; // A4 width in mm
      const pageHeight = 297; // A4 height in mm
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      // Add additional pages if needed
      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      // Download PDF
      pdf.save(`Payslip_${payslipDetail.employee.code}_${year}_${month}.pdf`);

    } catch (error) {
      console.error("Error generating PDF:", error);
      alert("Failed to generate PDF. Please try again.");
    } finally {
      setDownloading(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount || 0);
  };

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500 dark:text-gray-400">Loading payslip details...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-8">
        <div className="text-red-400 dark:text-red-500 text-lg mb-4">{error}</div>
        <button
          onClick={() => fetchPayslipDetail()}
          className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!payslipDetail) {
    return (
      <div className="text-center py-8">
        <div className="text-gray-400 dark:text-gray-500 text-lg">No payslip data found</div>
      </div>
    );
  }

  const { employee, company, run, earnings, deductions, totals, attendance, earnings_summary, deductions_summary } = payslipDetail;

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <div className="glass-card shadow-xl p-8 rounded-[32px] border-white/50 bg-gradient-to-br from-white/80 to-blue-50/30">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div>
            <h2 className="text-3xl font-black text-slate-800 tracking-tight">
              {employee.name}
            </h2>
            <div className="flex items-center gap-3 mt-2 text-slate-500 font-medium">
              <span className="px-3 py-1 bg-slate-100 rounded-lg text-xs font-bold uppercase tracking-wider text-slate-600 border border-slate-200">
                {employee.code}
              </span>
              <span>{employee.designation}</span>
              <span className="w-1.5 h-1.5 bg-slate-300 rounded-full"></span>
              <span>{employee.department}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-4">
            <button
              onClick={handleDownloadPDF}
              disabled={downloading}
              className="flex items-center space-x-3 bg-slate-800 hover:bg-slate-900 disabled:bg-slate-300 text-white px-6 py-3 rounded-2xl transition-all shadow-lg hover:shadow-xl font-bold"
            >
              <FiDownload className="w-5 h-5" />
              <span>{downloading ? "Generating PDF..." : "Download PDF"}</span>
            </button>

            <div className="px-6 py-3 bg-emerald-50 text-emerald-700 rounded-2xl border border-emerald-100 shadow-sm">
              <div className="flex items-center space-x-3 font-bold">
                <FiCalendar className="w-5 h-5" />
                <span className="uppercase tracking-wide text-sm">
                  {run.month}/{run.year} • {run.status}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* PDF Content (hidden, used for PDF generation) */}
      <div ref={payslipRef} style={{ display: 'none' }}>
        {/* This div contains the payslip content for PDF generation */}
      </div>

      {/* Rest of the component remains the same... */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Employee & Company Info */}
        <div className="space-y-6">
          {/* Employee Information Card */}
          <div className="glass-card p-6 rounded-[24px] border-slate-100 shadow-lg shadow-slate-200/50">
            <h3 className="text-lg font-black text-slate-800 mb-6 flex items-center gap-3">
              <div className="p-2 bg-violet-100 rounded-xl text-violet-600">
                <FiUsers size={20} />
              </div>
              Employee Info
            </h3>

            <div className="space-y-4">
              <div className="flex justify-between items-center py-2 border-b border-slate-50">
                <span className="text-slate-500 text-sm font-medium">Employee Code</span>
                <span className="font-bold text-slate-800 font-mono bg-slate-50 px-2 py-1 rounded-lg border border-slate-100">{employee.code}</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-slate-50">
                <span className="text-slate-500 text-sm font-medium">Department</span>
                <span className="font-bold text-slate-800 text-right">{employee.department}</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-slate-50">
                <span className="text-slate-500 text-sm font-medium">Designation</span>
                <span className="font-bold text-slate-800 text-right">{employee.designation}</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-slate-50">
                <span className="text-slate-500 text-sm font-medium">Location</span>
                <span className="font-bold text-slate-800 text-right">{employee.location}</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-slate-50">
                <span className="text-slate-500 text-sm font-medium">Grade</span>
                <span className="font-bold text-slate-800 text-right">{employee.grade}</span>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-slate-500 text-sm font-medium">Date of Joining</span>
                <span className="font-bold text-slate-800 text-right">{formatDate(employee.doj)}</span>
              </div>
            </div>
          </div>

          {/* Company Information Card */}
          <div className="glass-card p-6 rounded-[24px] border-slate-100 shadow-lg shadow-slate-200/50">
            <h3 className="text-lg font-black text-slate-800 mb-6 flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-xl text-blue-600">
                <FiBriefcase size={20} />
              </div>
              Company Info
            </h3>

            <div className="space-y-4">
              <div className="flex justify-between items-center py-2 border-b border-slate-50">
                <span className="text-slate-500 text-sm font-medium">Company</span>
                <span className="font-bold text-slate-800 text-right">{company.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Company Code:</span>
                <span className="font-medium text-gray-900 dark:text-white">{company.code}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Cost Center:</span>
                <span className="font-medium text-gray-900 dark:text-white">{employee.cost_center}</span>
              </div>
            </div>
          </div>

          {/* Attendance Card */}
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
              <FiCalendar className="mr-2" />
              Attendance Summary
            </h3>

            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Period:</span>
                <span className="font-medium text-gray-900 dark:text-white">
                  {formatDate(run.period_start)} - {formatDate(run.period_end)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Total Days:</span>
                <span className="font-medium text-gray-900 dark:text-white">{attendance.days_in_period}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Days Worked:</span>
                <span className="font-medium text-gray-900 dark:text-white">{attendance.days_worked}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">LOP Days:</span>
                <span className="font-medium text-gray-900 dark:text-white">{attendance.lop_days}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">OT Hours:</span>
                <span className="font-medium text-gray-900 dark:text-white">{attendance.ot_hours}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Middle Column - Earnings & Deductions */}
        <div className="lg:col-span-2 space-y-6">
          {/* Earnings Card */}
          <div className="glass-card p-6 rounded-[24px] border-slate-100 shadow-lg shadow-slate-200/50">
            <h3 className="text-lg font-black text-slate-800 mb-6 flex items-center gap-3">
              <div className="p-2 bg-emerald-100 rounded-xl text-emerald-600">
                <FiDollarSign size={20} />
              </div>
              Earnings
            </h3>

            <div className="space-y-4">
              {earnings.map((earning, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-4 bg-emerald-50/50 hover:bg-emerald-50 rounded-2xl border border-emerald-100/50 transition-colors"
                >
                  <div>
                    <div className="font-bold text-slate-800 text-lg">
                      {earning.name}
                    </div>
                    <div className="text-xs font-bold text-emerald-600 uppercase tracking-wider mt-1">
                      Code: {earning.code}
                    </div>
                  </div>
                  <div className="text-xl font-black text-emerald-600 font-mono">
                    {formatCurrency(earning.amount)}
                  </div>
                </div>
              ))}

              {/* Earnings Summary */}
              <div className="mt-8 pt-6 border-t border-slate-100">
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-gradient-to-br from-blue-50 to-blue-100 rounded-2xl border border-blue-200">
                    <div className="text-xs font-bold text-blue-600 uppercase tracking-wider mb-1">
                      Basic Salary
                    </div>
                    <div className="text-xl font-black text-slate-800">
                      {formatCurrency(earnings_summary.basic)}
                    </div>
                  </div>
                  <div className="p-4 bg-gradient-to-br from-violet-50 to-violet-100 rounded-2xl border border-violet-200">
                    <div className="text-xs font-bold text-violet-600 uppercase tracking-wider mb-1">
                      House Rent Allowance
                    </div>
                    <div className="text-xl font-black text-slate-800">
                      {formatCurrency(earnings_summary.hra)}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Deductions Card */}
          <div className="glass-card p-6 rounded-[24px] border-slate-100 shadow-lg shadow-slate-200/50">
            <h3 className="text-lg font-black text-slate-800 mb-6 flex items-center gap-3">
              <div className="p-2 bg-rose-100 rounded-xl text-rose-600">
                <FiDollarSign size={20} />
              </div>
              Deductions
            </h3>

            <div className="space-y-4">
              {deductions.map((deduction, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-4 bg-rose-50/50 hover:bg-rose-50 rounded-2xl border border-rose-100/50 transition-colors"
                >
                  <div>
                    <div className="font-bold text-slate-800 text-lg">
                      {deduction.name}
                    </div>
                    <div className="text-xs font-bold text-rose-600 uppercase tracking-wider mt-1">
                      Code: {deduction.code}
                    </div>
                  </div>
                  <div className="text-xl font-black text-rose-600 font-mono">
                    {formatCurrency(deduction.amount)}
                  </div>
                </div>
              ))}

              {/* Deductions Summary */}
              <div className="mt-8 pt-6 border-t border-slate-100">
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  <div className="p-4 bg-amber-50 rounded-2xl border border-amber-100">
                    <div className="text-xs font-bold text-amber-600 uppercase tracking-wider mb-1">
                      PF Employee
                    </div>
                    <div className="text-lg font-black text-slate-800">
                      {formatCurrency(deductions_summary.pf_employee)}
                    </div>
                  </div>
                  <div className="p-4 bg-rose-50 rounded-2xl border border-rose-100">
                    <div className="text-xs font-bold text-rose-600 uppercase tracking-wider mb-1">
                      Professional Tax
                    </div>
                    <div className="text-lg font-black text-slate-800">
                      {formatCurrency(deductions_summary.professional_tax)}
                    </div>
                  </div>
                  <div className="p-4 bg-slate-100 rounded-2xl border border-slate-200">
                    <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
                      Total Deductions
                    </div>
                    <div className="text-lg font-black text-slate-800">
                      {formatCurrency(deductions_summary.total_deductions)}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Total Summary Card */}
          <div className="p-1 rounded-[32px] bg-gradient-to-br from-[#FF6B4A]/20 via-purple-500/20 to-blue-500/20 shadow-2xl">
            <div className="bg-white/90 backdrop-blur-xl p-8 rounded-[30px]">
              <h3 className="text-xl font-black text-slate-800 mb-8 flex items-center gap-3">
                <div className="p-2 bg-slate-800 rounded-xl text-white">
                  <FaRupeeSign size={20} />
                </div>
                Payment Summary
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="p-6 bg-gradient-to-br from-indigo-500 to-blue-600 text-white rounded-[24px] shadow-lg shadow-blue-200 transform hover:scale-105 transition-transform duration-300">
                  <div className="text-sm font-bold opacity-80 uppercase tracking-wider mb-2">Gross Pay</div>
                  <div className="text-3xl font-black tracking-tight">
                    {formatCurrency(totals.gross_pay)}
                  </div>
                </div>

                <div className="p-6 bg-gradient-to-br from-rose-500 to-pink-600 text-white rounded-[24px] shadow-lg shadow-rose-200 transform hover:scale-105 transition-transform duration-300">
                  <div className="text-sm font-bold opacity-80 uppercase tracking-wider mb-2">Total Deductions</div>
                  <div className="text-3xl font-black tracking-tight">
                    {formatCurrency(deductions_summary.total_deductions)}
                  </div>
                </div>

                <div className="p-6 bg-gradient-to-br from-emerald-500 to-teal-600 text-white rounded-[24px] shadow-lg shadow-emerald-200 transform hover:scale-105 transition-transform duration-300 scale-105 ring-4 ring-emerald-100/50">
                  <div className="text-sm font-bold opacity-80 uppercase tracking-wider mb-2">Net Pay</div>
                  <div className="text-4xl font-black tracking-tight">
                    {formatCurrency(totals.net_pay)}
                  </div>
                </div>
              </div>

              <div className="mt-8 pt-6 border-t border-slate-100">
                <div className="flex justify-between items-center">
                  <div>
                    <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                      Processed On
                    </div>
                    <div className="font-black text-slate-800 text-lg">
                      {formatDate(run.processed_on)}
                    </div>
                  </div>
                  <div className="px-6 py-2 bg-blue-100 text-blue-700 rounded-full font-bold uppercase tracking-wide text-sm shadow-sm border border-blue-200">
                    Status: {run.status}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}