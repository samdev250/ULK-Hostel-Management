import ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit';

function addSheet(workbook, name, rows) {
  const sheet = workbook.addWorksheet(name);
  if (!rows.length) {
    sheet.addRow(['No records']);
    return;
  }
  const headers = Object.keys(rows[0]);
  sheet.columns = headers.map((header) => ({ header, key: header, width: Math.min(40, header.length + 8) }));
  for (const row of rows) {
    sheet.addRow(Object.fromEntries(headers.map((header) => [header, row[header] == null ? '' : String(row[header])])));
  }
}

export async function generateExcelReport(dataset) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'ULK-KIGALI Hostel Management System';
  workbook.created = new Date(dataset.generatedAt);

  addSheet(workbook, 'Overview', [{
    generatedAt: dataset.generatedAt,
    totalStudents: dataset.overview.totals.students,
    totalHostels: dataset.overview.totals.hostels,
    totalRooms: dataset.overview.totals.rooms,
    totalBeds: dataset.overview.totals.beds,
    availableBeds: dataset.overview.totals.availableBeds,
    allocatedBeds: dataset.overview.totals.allocatedBeds,
    totalBookings: dataset.overview.bookings.total,
    approvedBookings: dataset.overview.bookings.approved,
    waitingList: dataset.overview.totals.waitingList,
    openMaintenance: dataset.overview.totals.openMaintenance,
  }]);
  addSheet(workbook, 'Hostels', dataset.hostels);
  addSheet(workbook, 'Bookings', dataset.bookings);
  addSheet(workbook, 'Allocations', dataset.allocations);
  addSheet(workbook, 'Waiting List', dataset.waitingList);
  addSheet(workbook, 'Maintenance', dataset.maintenance);
  addSheet(workbook, 'Occupancy', dataset.occupancy);

  return workbook.xlsx.writeBuffer();
}

export async function generatePdfReport(dataset) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50 });
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.fontSize(18).text('ULK-KIGALI Accommodation Report');
    doc.moveDown(0.5);
    doc.fontSize(10).text(`Generated: ${dataset.generatedAt}`);
    doc.moveDown();

    const totals = dataset.overview.totals;
    const bookings = dataset.overview.bookings;
    const lines = [
      `Students: ${totals.students} (Verified/Active: ${totals.verifiedStudents})`,
      `Hostels: ${totals.hostels} | Rooms: ${totals.rooms} | Beds: ${totals.beds}`,
      `Available beds: ${totals.availableBeds} | Allocated beds: ${totals.allocatedBeds}`,
      `Bookings: ${bookings.total} (Pending: ${bookings.pending}, Approved: ${bookings.approved}, Rejected: ${bookings.rejected}, Waitlisted: ${bookings.waitlisted}, Cancelled: ${bookings.cancelled})`,
      `Waiting list entries: ${totals.waitingList}`,
      `Checked-in occupants: ${totals.checkedIn}`,
      `Maintenance requests: ${totals.openMaintenance}`,
      `Hostels listed: ${dataset.hostels.length} | Bookings listed: ${dataset.bookings.length}`,
    ];
    doc.fontSize(11);
    for (const line of lines) {
      doc.text(line);
      doc.moveDown(0.3);
    }

    doc.moveDown();
    doc.fontSize(13).text('Hostel Summary');
    doc.moveDown(0.4);
    doc.fontSize(10);
    for (const hostel of dataset.hostels) {
      doc.text(`- ${hostel.name} (${hostel.gender_policy}) — ${hostel.location}`);
    }
    doc.end();
  });
}
