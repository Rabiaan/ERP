import React from 'react';
import { feeStatus, type LooseRow, type SchoolFeeInvoice, type SchoolResourceKey } from './provider';
import { TODAY_KEY } from './today';
import type { GridColumn } from '../components/common/Ui';
import { PillBadge, toneForStatus } from '../components/common/Ui';
import type { ResourceFormField } from '../components/common/ResourceForm';

export interface SchoolResourceConfig {
  key: SchoolResourceKey;
  title: string;
  singular: string;
  permission: string;
  description: string;
  columns: GridColumn<LooseRow>[];
  fields: Array<ResourceFormField<LooseRow>>;
  searchKeys: string[];
}

function text(key: string, header: string, className?: string): GridColumn<LooseRow> {
  return { key, header, className };
}

function status(key = 'status', header = 'Status'): GridColumn<LooseRow> {
  return {
    key,
    header,
    render: (row) => <PillBadge tone={toneForStatus(row[key])}>{String(row[key] ?? '—')}</PillBadge>,
  };
}

function money(row: LooseRow, key: string): string {
  const value = Number(row[key] ?? 0);
  return `Rs ${Math.round(value).toLocaleString('en-PK')}`;
}

function field(
  key: string,
  label: string,
  options?: Partial<ResourceFormField<LooseRow>>,
): ResourceFormField<LooseRow> {
  return { key: key as Extract<keyof LooseRow, string>, label, span: 'half', ...options };
}

function invoiceStatus(row: LooseRow): React.ReactNode {
  const label = feeStatus(row as unknown as SchoolFeeInvoice);
  const tone = label === 'Paid' ? 'success' : label === 'Overdue' ? 'danger' : label === 'Partial' ? 'warning' : 'info';
  return <PillBadge tone={tone}>{label}</PillBadge>;
}

export const SCHOOL_RESOURCE_CONFIG: Record<SchoolResourceKey, SchoolResourceConfig> = {
  students: {
    key: 'students',
    title: 'Students',
    singular: 'student',
    permission: 'school.students',
    description: 'Admission records, class placement and guardian links for Beacon Academy.',
    columns: [
      text('admissionNo', 'Admission no.'),
      text('name', 'Student'),
      text('className', 'Class'),
      text('guardianName', 'Guardian'),
      text('attendancePct', 'Attendance', 'text-right'),
      status(),
    ],
    fields: [
      field('name', 'Student name', { required: true }),
      field('className', 'Class', { required: true }),
      field('guardianName', 'Guardian', { required: true }),
      field('admissionNo', 'Admission no.'),
      field('status', 'Status', { type: 'select', options: ['Active', 'Inactive'] }),
      field('attendancePct', 'Attendance %', { type: 'number' }),
    ],
    searchKeys: ['admissionNo', 'name', 'className', 'guardianName'],
  },
  guardians: {
    key: 'guardians',
    title: 'Guardians',
    singular: 'guardian',
    permission: 'school.guardians',
    description: 'Parents and guardians linked to enrolled children.',
    columns: [
      text('name', 'Guardian'),
      text('relation', 'Relation'),
      {
        key: 'studentIds',
        header: 'Children',
        className: 'text-right',
        render: (row) => String(Array.isArray(row.studentIds) ? row.studentIds.length : 0),
      },
      text('phone', 'Phone'),
      text('email', 'Email'),
    ],
    fields: [
      field('name', 'Guardian name', { required: true }),
      field('relation', 'Relation', { type: 'select', options: ['Father', 'Mother', 'Guardian'] }),
      field('phone', 'Phone'),
      field('email', 'Email', { type: 'text' }),
      field('cnic', 'CNIC'),
      field('address', 'Address', { span: 'full' }),
    ],
    searchKeys: ['name', 'relation', 'phone', 'email'],
  },
  classes: {
    key: 'classes',
    title: 'Classes',
    singular: 'class',
    permission: 'school.classes',
    description: 'Sections, class teachers and room assignments.',
    columns: [
      text('name', 'Class'),
      text('code', 'Code'),
      text('grade', 'Grade'),
      text('teacher', 'Class teacher'),
      text('capacity', 'Capacity', 'text-right'),
      text('room', 'Room'),
    ],
    fields: [
      field('name', 'Class name', { required: true }),
      field('code', 'Code'),
      field('grade', 'Grade'),
      field('section', 'Section'),
      field('teacher', 'Class teacher'),
      field('room', 'Room'),
      field('capacity', 'Capacity', { type: 'number' }),
    ],
    searchKeys: ['name', 'code', 'teacher', 'grade'],
  },
  staff: {
    key: 'staff',
    title: 'Staff',
    singular: 'staff member',
    permission: 'school.staff',
    description: 'Teachers and support staff at Beacon Academy.',
    columns: [
      text('name', 'Name'),
      text('role', 'Role'),
      text('department', 'Department'),
      text('email', 'Email'),
      text('phone', 'Phone'),
      status(),
    ],
    fields: [
      field('name', 'Full name', { required: true }),
      field('role', 'Role'),
      field('department', 'Department'),
      field('email', 'Email'),
      field('phone', 'Phone'),
      field('status', 'Status', { type: 'select', options: ['Active', 'On leave'] }),
    ],
    searchKeys: ['name', 'role', 'department', 'email'],
  },
  subjects: {
    key: 'subjects',
    title: 'Subjects',
    singular: 'subject',
    permission: 'school.subjects',
    description: 'Curriculum subjects with subject teachers and weekly load.',
    columns: [
      text('name', 'Subject'),
      text('code', 'Code'),
      text('grade', 'Grade'),
      text('teacher', 'Teacher'),
      text('periodsPerWeek', 'Periods / week', 'text-right'),
    ],
    fields: [
      field('name', 'Subject name', { required: true }),
      field('code', 'Code'),
      field('grade', 'Grade'),
      field('teacher', 'Teacher'),
      field('periodsPerWeek', 'Periods / week', { type: 'number' }),
    ],
    searchKeys: ['name', 'code', 'grade', 'teacher'],
  },
  exams: {
    key: 'exams',
    title: 'Exams',
    singular: 'exam',
    permission: 'school.exams',
    description: 'Upcoming examinations across classes and subjects.',
    columns: [
      text('name', 'Exam'),
      text('className', 'Class'),
      text('subject', 'Subject'),
      text('date', 'Date'),
      text('startTime', 'Starts'),
      status(),
    ],
    fields: [
      field('name', 'Exam name', { required: true }),
      field('className', 'Class'),
      field('subject', 'Subject'),
      field('date', 'Date', { type: 'date' }),
      field('startTime', 'Start time'),
      field('durationMinutes', 'Duration (minutes)', { type: 'number' }),
      field('status', 'Status', { type: 'select', options: ['Scheduled', 'Completed'] }),
    ],
    searchKeys: ['name', 'className', 'subject'],
  },
  grades: {
    key: 'grades',
    title: 'Grades',
    singular: 'grade',
    permission: 'school.grades',
    description: 'Published marks from recent assessments.',
    columns: [
      text('studentName', 'Student'),
      text('className', 'Class'),
      text('subject', 'Subject'),
      text('exam', 'Exam'),
      text('marks', 'Marks', 'text-right'),
      text('grade', 'Grade'),
    ],
    fields: [
      field('studentName', 'Student', { required: true }),
      field('className', 'Class'),
      field('subject', 'Subject'),
      field('exam', 'Exam'),
      field('marks', 'Marks', { type: 'number' }),
      field('outOf', 'Out of', { type: 'number' }),
      field('grade', 'Grade'),
    ],
    searchKeys: ['studentName', 'className', 'subject', 'exam'],
  },
  'fee-invoices': {
    key: 'fee-invoices',
    title: 'Fee invoices',
    singular: 'fee invoice',
    permission: 'school.fees',
    description: 'Monthly fee invoices with paid and outstanding amounts.',
    columns: [
      text('number', 'Invoice'),
      text('studentName', 'Student'),
      text('className', 'Class'),
      text('period', 'Period'),
      { key: 'total', header: 'Total', render: (row) => money(row, 'total'), className: 'text-right' },
      { key: 'balance', header: 'Balance', render: (row) => money(row, 'balance'), className: 'text-right' },
      { key: 'feeStatus', header: 'Status', render: invoiceStatus },
    ],
    fields: [
      field('number', 'Invoice number', { required: true }),
      field('studentName', 'Student'),
      field('className', 'Class'),
      field('period', 'Period'),
      field('total', 'Total', { type: 'number' }),
      field('paid', 'Paid', { type: 'number' }),
      field('balance', 'Balance', { type: 'number' }),
      field('dueDate', 'Due date', { type: 'date' }),
    ],
    searchKeys: ['number', 'studentName', 'className', 'period'],
  },
  'fee-payments': {
    key: 'fee-payments',
    title: 'Fee payments',
    singular: 'payment',
    permission: 'school.fees',
    description: 'Receipts and payment methods recorded against invoices.',
    columns: [
      text('number', 'Receipt'),
      text('studentName', 'Student'),
      text('date', 'Date'),
      text('method', 'Method'),
      text('reference', 'Reference'),
      { key: 'amount', header: 'Amount', render: (row) => money(row, 'amount'), className: 'text-right' },
      status(),
    ],
    fields: [
      field('number', 'Receipt number', { required: true }),
      field('studentName', 'Student'),
      field('date', 'Date', { type: 'date' }),
      field('amount', 'Amount', { type: 'number' }),
      field('method', 'Method', { type: 'select', options: ['Cash', 'Bank transfer', 'JazzCash', 'Easypaisa'] }),
      field('reference', 'Reference'),
      field('status', 'Status', { type: 'select', options: ['Cleared', 'Pending'] }),
    ],
    searchKeys: ['number', 'studentName', 'method', 'reference'],
  },
  attendance: {
    key: 'attendance',
    title: 'Attendance',
    singular: 'attendance record',
    permission: 'school.attendance',
    description: 'Daily attendance state for every student.',
    columns: [
      text('studentName', 'Student'),
      text('date', 'Date'),
      text('remarks', 'Remarks'),
      status(),
    ],
    fields: [
      field('studentName', 'Student', { required: true }),
      field('date', 'Date', { type: 'date' }),
      field('status', 'Status', { type: 'select', options: ['present', 'absent', 'late'] }),
      field('remarks', 'Remarks', { span: 'full' }),
    ],
    searchKeys: ['studentName', 'date', 'status'],
  },
  timetable: {
    key: 'timetable',
    title: 'Timetable',
    singular: 'timetable slot',
    permission: 'school.timetable',
    description: 'Weekly class periods with teachers and rooms.',
    columns: [
      text('day', 'Day'),
      text('period', 'Period', 'text-right'),
      text('startTime', 'From'),
      text('endTime', 'To'),
      text('subject', 'Subject'),
      text('teacher', 'Teacher'),
      text('room', 'Room'),
    ],
    fields: [
      field('day', 'Day', { type: 'select', options: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] }),
      field('period', 'Period', { type: 'number' }),
      field('startTime', 'From'),
      field('endTime', 'To'),
      field('subject', 'Subject'),
      field('teacher', 'Teacher'),
      field('room', 'Room'),
    ],
    searchKeys: ['day', 'subject', 'teacher', 'room'],
  },
  admissions: {
    key: 'admissions',
    title: 'Admissions',
    singular: 'application',
    permission: 'school.admissions',
    description: 'Applications moving from enquiry to enrollment.',
    columns: [
      text('code', 'Reference'),
      text('name', 'Applicant'),
      text('className', 'Requested class'),
      text('guardianName', 'Guardian'),
      text('source', 'Source'),
      status(),
    ],
    fields: [
      field('code', 'Reference', { required: true }),
      field('name', 'Applicant name', { required: true }),
      field('className', 'Requested class'),
      field('guardianName', 'Guardian'),
      field('guardianPhone', 'Guardian phone'),
      field('source', 'Source'),
      field('notes', 'Notes', { span: 'full' }),
    ],
    searchKeys: ['code', 'name', 'guardianName', 'className'],
  },
  'transport-routes': {
    key: 'transport-routes',
    title: 'Transport',
    singular: 'route',
    permission: 'school.transport',
    description: 'Bus routes, drivers and monthly transport charges.',
    columns: [
      text('name', 'Route'),
      text('area', 'Area'),
      text('driver', 'Driver'),
      text('vehicle', 'Vehicle'),
      text('students', 'Students', 'text-right'),
      { key: 'monthlyFee', header: 'Monthly fee', render: (row) => money(row, 'monthlyFee'), className: 'text-right' },
      status(),
    ],
    fields: [
      field('name', 'Route name', { required: true }),
      field('area', 'Area'),
      field('driver', 'Driver'),
      field('vehicle', 'Vehicle', { type: 'select', options: ['Bus', 'Coaster', 'Hiace', 'Van'] }),
      field('students', 'Students', { type: 'number' }),
      field('monthlyFee', 'Monthly fee', { type: 'number' }),
      field('status', 'Status', { type: 'select', options: ['Active', 'Full'] }),
    ],
    searchKeys: ['name', 'area', 'driver'],
  },
};

export const SCHOOL_RESOURCE_ORDER: SchoolResourceKey[] = [
  'students',
  'guardians',
  'classes',
  'subjects',
  'exams',
  'grades',
  'fee-invoices',
  'fee-payments',
  'staff',
  'transport-routes',
];

export function schoolPermissionDeniedMessage(permission: string): string {
  return `You need ${permission}.view access to open this school screen.`;
}

export function isInvoiceOverdue(row: LooseRow): boolean {
  return Number(row.balance ?? 0) > 0 && String(row.dueDate ?? '') < TODAY_KEY;
}
