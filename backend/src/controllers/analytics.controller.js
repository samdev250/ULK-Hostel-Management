import * as analytics from '../services/analytics.service.js';
import * as reports from '../services/report.service.js';
import { AppError, sendSuccess } from '../utils/response.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getOverview = asyncHandler(async (req, res) => {
  return sendSuccess(res, await analytics.getOverview(req), 'Analytics overview');
});

export const getSemesterComparison = asyncHandler(async (req, res) => {
  return sendSuccess(res, await analytics.getSemesterComparison(req), 'Semester comparison');
});

export const exportReport = asyncHandler(async (req, res) => {
  const format = (req.query.format ?? 'json').toLowerCase();
  if (!['json', 'pdf', 'excel'].includes(format)) {
    throw new AppError(400, 'Unsupported report format', undefined, 'INVALID_FORMAT');
  }
  const dataset = await analytics.getReportDataset(req, req.query.periodId ?? null);
  const stamp = new Date().toISOString().slice(0, 10);

  if (format === 'excel') {
    const buffer = await reports.generateExcelReport(dataset);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="ulk-hostel-report-${stamp}.xlsx"`);
    return res.status(200).send(buffer);
  }
  if (format === 'pdf') {
    const buffer = await reports.generatePdfReport(dataset);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="ulk-hostel-report-${stamp}.pdf"`);
    return res.status(200).send(buffer);
  }
  return sendSuccess(res, dataset, 'Report data');
});
