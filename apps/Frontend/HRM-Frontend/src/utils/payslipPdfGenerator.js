import jsPDF from "jspdf";

export const generatePayslipDetailPDF = (data, formatCurrency) => {
    const { employee, run, attendance, earnings, deductions, totals, earnings_summary, deductions_summary } = data;
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pageWidth = 210;
    const margin = 15;
    const contentWidth = pageWidth - margin * 2;
    let y = margin;

    // jsPDF helvetica font doesn't support the ₹ symbol, replace it with Rs. to prevent corrupted output
    const safeFormatCurrency = (amount) => {
        const str = formatCurrency(amount);
        return str.replace('₹', 'Rs. ').replace(/\s+/g, ' ').trim();
    };

    // Helpers
    const line = () => { pdf.setDrawColor(200); pdf.line(margin, y, pageWidth - margin, y); y += 2; };
    const boldLine = () => { pdf.setDrawColor(50); pdf.setLineWidth(0.5); pdf.line(margin, y, pageWidth - margin, y); pdf.setLineWidth(0.2); y += 3; };

    // Header
    pdf.setFontSize(18);
    pdf.setFont('helvetica', 'bold');
    pdf.text('SALARY SLIP', pageWidth / 2, y, { align: 'center' });
    y += 10;
    boldLine();

    // Employee Info
    pdf.setFontSize(10);
    pdf.setFont('helvetica', 'bold');
    pdf.text('Employee Name:', margin, y);
    pdf.setFont('helvetica', 'normal');
    pdf.text(employee.name || '-', margin + 40, y);

    pdf.setFont('helvetica', 'bold');
    pdf.text('Employee Code:', pageWidth / 2, y);
    pdf.setFont('helvetica', 'normal');
    pdf.text(employee.code || '-', pageWidth / 2 + 40, y);
    y += 6;

    let workingDays = attendance.working_days;
    if (workingDays === undefined || workingDays === null) {
      workingDays = (parseFloat(attendance.days_worked) || 0) + (parseFloat(attendance.lop_days) || 0);
    }

    pdf.setFont('helvetica', 'bold');
    pdf.text('Working Days:', margin, y);
    pdf.setFont('helvetica', 'normal');
    pdf.text(String(workingDays), margin + 40, y);

    pdf.setFont('helvetica', 'bold');
    pdf.text('Paid Days:', pageWidth / 2, y);
    pdf.setFont('helvetica', 'normal');
    pdf.text(String(attendance.days_worked || 0), pageWidth / 2 + 40, y);
    y += 6;

    pdf.setFont('helvetica', 'bold');
    pdf.text('LOP Days:', margin, y);
    pdf.setFont('helvetica', 'normal');
    pdf.text(String(attendance.lop_days || 0), margin + 40, y);

    pdf.setFont('helvetica', 'bold');
    pdf.text('OT Hours:', pageWidth / 2, y);
    pdf.setFont('helvetica', 'normal');
    pdf.text(String(attendance.ot_hours || 0), pageWidth / 2 + 40, y);
    y += 8;
    boldLine();

    // Earnings & Deductions side by side
    const colLeft = margin;
    const colRight = pageWidth / 2 + 2;
    const colMid = pageWidth / 2 - 2;

    // Headers
    pdf.setFillColor(34, 139, 34);
    pdf.rect(colLeft, y, contentWidth / 2 - 2, 7, 'F');
    pdf.setFillColor(178, 34, 34);
    pdf.rect(colRight, y, contentWidth / 2 - 2, 7, 'F');

    pdf.setTextColor(255);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(9);
    pdf.text('EARNINGS', colLeft + 2, y + 5);
    pdf.text('Amount', colMid - 15, y + 5);
    pdf.text('DEDUCTIONS', colRight + 2, y + 5);
    pdf.text('Amount', pageWidth - margin - 15, y + 5);
    pdf.setTextColor(0);
    y += 10;

    const maxRows = Math.max(earnings.length, deductions.length);
    pdf.setFontSize(9);
    pdf.setFont('helvetica', 'normal');

    for (let i = 0; i < maxRows; i++) {
        if (i < earnings.length) {
            const e = earnings[i];
            pdf.text(e.name || e.code, colLeft + 2, y);
            pdf.text(safeFormatCurrency(e.amount), colMid - 5, y, { align: 'right' });
        }
        if (i < deductions.length) {
            const d = deductions[i];
            pdf.text(d.name || d.code, colRight + 2, y);
            pdf.text(safeFormatCurrency(d.amount), pageWidth - margin - 5, y, { align: 'right' });
        }
        y += 5;
    }

    y += 2;
    line();
    y += 2;

    // Totals
    pdf.setFont('helvetica', 'bold');
    pdf.text('Total Earnings', colLeft + 2, y);
    pdf.text(safeFormatCurrency(totals.gross_pay || 0), colMid - 5, y, { align: 'right' });
    pdf.text('Total Deductions', colRight + 2, y);
    pdf.text(safeFormatCurrency(deductions_summary.total_deductions || 0), pageWidth - margin - 5, y, { align: 'right' });
    y += 10;

    // Net Pay
    boldLine();
    pdf.setFontSize(14);
    pdf.setFont('helvetica', 'bold');
    pdf.text('Net Pay:', margin, y + 2);
    const netFormatted = safeFormatCurrency(totals.net_pay || 0);
    pdf.text(netFormatted, pageWidth - margin, y + 2, { align: 'right' });
    y += 12;
    boldLine();

    // Footer
    y += 10;
    pdf.setFontSize(8);
    pdf.setFont('helvetica', 'italic');
    pdf.setTextColor(120);
    pdf.text('This is a computer-generated document and does not require a signature.', pageWidth / 2, y, { align: 'center' });
    pdf.setTextColor(0);

    const safeName = (employee.name || '').replace(/\s+/g, '_');
    pdf.save(`SalarySlip_${employee.code}_${safeName}.pdf`);
};
