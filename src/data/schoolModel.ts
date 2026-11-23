import { TODAY, TODAY_KEY } from './today';

export type AdmissionStage = 'Applied' | 'Interview' | 'Offered' | 'Enrolled';
export type AttendanceStatus = 'present' | 'absent' | 'late';
export type FeeTerm = 'term-1-2026-27' | 'term-2-2026-27' | 'summer-2027';

export interface SchoolDocument {
  id: string;
  name: string;
  status: 'Verified' | 'Pending' | 'Missing';
  uploadedOn: string;
}

export interface SchoolGuardian {
  id: string;
  name: string;
  relation: string;
  phone: string;
  email: string;
  cnic: string;
  address: string;
  studentIds: string[];
}

export interface SchoolTeacher {
  id: string;
  name: string;
  role: string;
  department: string;
  email: string;
  phone: string;
  status: 'Active' | 'On leave';
}

export interface SchoolClass {
  id: string;
  name: string;
  code: string;
  grade: string;
  section: string;
  capacity: number;
  teacherId: string;
  teacher: string;
  room: string;
}

export interface SchoolStudent {
  id: string;
  admissionNo: string;
  name: string;
  firstName: string;
  lastName: string;
  gender: 'Male' | 'Female';
  dob: string;
  classId: string;
  className: string;
  section: string;
  guardianId: string;
  guardianName: string;
  status: 'Active' | 'Inactive';
  admittedOn: string;
  attendancePct: number;
  transport: boolean;
  documents: SchoolDocument[];
}

export interface SchoolSubject {
  id: string;
  name: string;
  code: string;
  grade: string;
  teacher: string;
  periodsPerWeek: number;
}

export interface SchoolExam {
  id: string;
  name: string;
  classId: string;
  className: string;
  subject: string;
  date: string;
  startTime: string;
  durationMinutes: number;
  status: 'Scheduled' | 'Completed';
}

export interface SchoolGradeRecord {
  id: string;
  studentId: string;
  studentName: string;
  className: string;
  subject: string;
  exam: string;
  marks: number;
  outOf: number;
  grade: string;
  publishedOn: string;
}

export interface SchoolFeeHead {
  id: string;
  name: string;
  code: string;
  amount: number;
  frequency: 'Monthly' | 'Annual';
  grade: string;
}

export interface SchoolFeeInvoice {
  id: string;
  number: string;
  studentId: string;
  studentName: string;
  classId: string;
  className: string;
  period: string;
  issueDate: string;
  dueDate: string;
  subtotal: number;
  discount: number;
  total: number;
  paid: number;
  balance: number;
  status: 'issued' | 'paid';
}

export interface SchoolFeePayment {
  id: string;
  number: string;
  invoiceId: string;
  studentId: string;
  studentName: string;
  date: string;
  amount: number;
  method: string;
  reference: string;
  receivedBy: string;
  status: 'Cleared' | 'Pending';
}

export interface SchoolAttendance {
  id: string;
  studentId: string;
  studentName: string;
  classId: string;
  date: string;
  status: AttendanceStatus;
  remarks: string;
}

export interface SchoolAdmission {
  id: string;
  code: string;
  name: string;
  className: string;
  classId: string;
  guardianName: string;
  guardianPhone: string;
  stage: AdmissionStage;
  appliedOn: string;
  source: string;
  notes: string;
  studentId?: string;
}

export interface SchoolTimetableEntry {
  id: string;
  classId: string;
  day: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat';
  period: number;
  startTime: string;
  endTime: string;
  subject: string;
  teacher: string;
  room: string;
}

export interface SchoolTransportRoute {
  id: string;
  name: string;
  area: string;
  driver: string;
  vehicle: string;
  students: number;
  monthlyFee: number;
  status: 'Active' | 'Full';
}

export interface SchoolModel {
  generatedAt: string;
  students: SchoolStudent[];
  guardians: SchoolGuardian[];
  classes: SchoolClass[];
  staff: SchoolTeacher[];
  subjects: SchoolSubject[];
  exams: SchoolExam[];
  grades: SchoolGradeRecord[];
  feeHeads: SchoolFeeHead[];
  feeInvoices: SchoolFeeInvoice[];
  feePayments: SchoolFeePayment[];
  attendance: SchoolAttendance[];
  admissions: SchoolAdmission[];
  timetable: SchoolTimetableEntry[];
  transportRoutes: SchoolTransportRoute[];
}

export interface SchoolScope {
  kind: 'all' | 'teacher' | 'guardian';
  label: string | null;
  classIds: string[];
  studentIds: string[];
}

export interface SchoolDashboard {
  enrolment: number;
  collected: number;
  outstanding: number;
  attendanceToday: { present: number; absent: number; late: number };
  overdue: Array<{ invoice: SchoolFeeInvoice; studentName: string; daysOverdue: number }>;
  classStrength: Array<{ classId: string; name: string; strength: number; capacity: number }>;
  admissions: Array<{ stage: AdmissionStage; count: number; recent: SchoolAdmission[] }>;
  monthly: Array<{ month: string; collected: number; outstanding: number }>;
}

export interface FeePreviewRow {
  studentId: string;
  studentName: string;
  className: string;
  periods: string[];
  amount: number;
}

export interface FeeGenerationPreview {
  classId: string;
  className: string;
  term: FeeTerm;
  termLabel: string;
  periods: string[];
  rows: FeePreviewRow[];
  newCount: number;
  existingCount: number;
  total: number;
  perStudent: number;
}

export interface FeeGenerationSummary {
  preview: FeeGenerationPreview;
  created: SchoolFeeInvoice[];
  skipped: number;
}

export interface PaymentReceiptData {
  payment: SchoolFeePayment;
  invoice: SchoolFeeInvoice;
  previousBalance: number;
  newBalance: number;
  studentName: string;
  guardianName: string;
}

export interface AttendanceSaveResult {
  changed: number;
  previous: Array<{ studentId: string; status: AttendanceStatus }>;
}

export interface SchoolEnvelope<T> {
  data: T;
  meta: { requestId: string; generatedAt: string; total?: number };
}

export class SchoolProviderError extends Error {
  code: string;
  requestId: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'SchoolProviderError';
    this.code = code;
    this.requestId = `req_school_${Math.random().toString(36).slice(2, 10)}`;
  }
}

const FIRST_NAMES = [
  'Ayesha', 'Fatima', 'Zainab', 'Maryam', 'Hina', 'Sana', 'Amina', 'Khadija', 'Mehwish', 'Rabia',
  'Ali', 'Ahmed', 'Hassan', 'Hussain', 'Raza', 'Bilal', 'Usman', 'Omar', 'Arham', 'Daniyal',
  'Iqra', 'Nida', 'Areeba', 'Javeria', 'Mahnoor', 'Kinza', 'Tuba', 'Simra', 'Anmol', 'Emaan',
  'Hamza', 'Talha', 'Shaheer', 'Muhammad', 'Abdullah', 'Saad', 'Faisal', 'Imran', 'Noman', 'Waleed',
];

const LAST_NAMES = [
  'Ahmed', 'Khan', 'Sheikh', 'Malik', 'Chaudhry', 'Raza', 'Hassan', 'Hussain', 'Ali', 'Akhtar',
  'Mahmood', 'Iqbal', 'Shafiq', 'Yousaf', 'Rehman', 'Siddiqui', 'Qureshi', 'Farooq', 'Nawaz', 'Bashir',
];

const MIDDLE_NAMES = ['Noor', 'Bilal', 'Fatima', 'Ali', 'Sana', 'Usman', 'Ayesha', 'Hassan'];

const GUARDIAN_TITLES = ['Mr.', 'Mrs.', 'Haji', 'Mr.', 'Mrs.', 'Engineer', 'Dr.', 'Mr.'];

const GRADE_NAMES = ['Playgroup', 'Nursery', 'KG', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10'];
const SECTIONS = ['A', 'B', 'C'];
const ROOMS = ['101', '102', '103', '201', '202', '203', 'Lab-1', 'Lab-2'];
const SUBJECT_NAMES = [
  'English', 'Mathematics', 'Urdu', 'Science', 'Social Studies', 'Islamic Studies', 'Computer',
  'Art', 'Physical Education', 'Physics', 'Chemistry', 'Biology', 'Economics', 'History',
  'Geography', 'Accounting', 'Statistics', 'Literature',
];
const ATTENDANCE_TIMES = ['08:00', '08:45', '09:30', '10:30', '11:15', '12:00'];

const TERM_LABELS: Record<FeeTerm, string> = {
  'term-1-2026-27': 'Term 1 · 2026–27',
  'term-2-2026-27': 'Term 2 · 2026–27',
  'summer-2027': 'Summer term · 2027',
};

const TERM_MONTHS: Record<FeeTerm, string[]> = {
  'term-1-2026-27': ['2026-08', '2026-09', '2026-10'],
  'term-2-2026-27': ['2026-12', '2027-01', '2027-02'],
  'summer-2027': ['2027-03', '2027-04', '2027-05'],
};

function makeRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

const random = makeRandom(20261123);

function pick<T>(items: readonly T[]): T {
  return items[Math.floor(random() * items.length)];
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function dateKey(year: number, month: number, day: number): string {
  return `${year}-${pad(month)}-${pad(day)}`;
}

function isoDate(date: Date): string {
  return dateKey(date.getFullYear(), date.getMonth() + 1, date.getDate());
}

function shiftDay(days: number): string {
  const date = new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate() + days);
  return isoDate(date);
}

function monthKey(offset: number): string {
  const date = new Date(TODAY.getFullYear(), TODAY.getMonth() + offset, 1);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
}

function dueDateFor(period: string): string {
  const [year, month] = period.split('-').map(Number);
  return dateKey(year, month, 10);
}

function formatMonth(period: string): string {
  const [year, month] = period.split('-').map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
}

function money(value: number): string {
  return `Rs ${Math.round(value).toLocaleString('en-PK')}`;
}

function feeHeadAmount(grade: string, name: string): number {
  const gradeNumber = Number(grade);
  if (name === 'Tuition fee') return Number.isNaN(gradeNumber) ? 4200 : 4800 + gradeNumber * 420;
  if (name === 'Lab charge') return Number.isNaN(gradeNumber) || gradeNumber < 6 ? 0 : 1800;
  if (name === 'Transport charge') return 2500;
  if (name === 'Activity fee') return 900;
  return 1200;
}

function createFeeHeads(): SchoolFeeHead[] {
  const heads: SchoolFeeHead[] = [];
  let counter = 1;
  for (const grade of GRADE_NAMES) {
    for (const name of ['Tuition fee', 'Activity fee', 'Lab charge', 'Transport charge']) {
      const amount = feeHeadAmount(grade, name);
      if (!amount) continue;
      heads.push({
        id: `fee-head-${counter}`,
        name,
        code: `${name.slice(0, 3).toUpperCase()}-${grade.slice(0, 2).toUpperCase()}-${counter}`,
        amount,
        frequency: 'Monthly',
        grade,
      });
      counter += 1;
    }
  }
  return heads;
}

function createStaff(): SchoolTeacher[] {
  const departments = ['Academics', 'Administration', 'Finance', 'Student Affairs', 'Transport'];
  const roles = ['Teacher', 'Teacher', 'Teacher', 'Teacher', 'Coordinator', 'Registrar', 'Accountant', 'Librarian'];
  return Array.from({ length: 48 }, (_, index) => {
    const name = `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`;
    return {
      id: `staff-${index + 1}`,
      name,
      role: roles[index % roles.length],
      department: departments[index % departments.length],
      email: `staff${index + 1}@beacon.test`,
      phone: `0300-${pad((index * 7) % 100)}-${pad(1000 + index)}`,
      status: index % 17 === 0 ? 'On leave' : 'Active',
    };
  });
}

function createClasses(staff: SchoolTeacher[]): SchoolClass[] {
  const classes: SchoolClass[] = [];
  let counter = 1;
  for (const grade of GRADE_NAMES) {
    for (const section of SECTIONS) {
      const teacher = staff[(counter * 3) % staff.length];
      classes.push({
        id: `class-${counter}`,
        name: `Grade ${grade} · ${section}`,
        code: `BC-${grade.slice(0, 2).toUpperCase()}-${section}`,
        grade,
        section,
        capacity: Number(grade) >= 6 ? 30 : 26,
        teacherId: teacher.id,
        teacher: teacher.name,
        room: ROOMS[counter % ROOMS.length],
      });
      counter += 1;
    }
  }
  return classes;
}

function createGuardians(studentCount: number): SchoolGuardian[] {
  return Array.from({ length: 105 }, (_, index) => {
    const name = `${pick(GUARDIAN_TITLES)} ${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`;
    const childIds = Array.from({ length: 4 }, (_, childIndex) => {
      const studentIndex = (index * 4 + childIndex) % studentCount;
      return `student-${studentIndex + 1}`;
    });
    return {
      id: `guardian-${index + 1}`,
      name,
      relation: index % 2 === 0 ? 'Father' : 'Mother',
      phone: `030${pad((index % 9) + 1)}-${pad((index * 13) % 100)}-${pad(1000 + index)}`,
      email: `guardian${index + 1}@example.test`,
      cnic: `3520${pad(100000000 + index * 7919).slice(0, 9)}-${index % 10}`,
      address: `${index + 1} Gulberg Lane, Karachi`,
      studentIds: childIds,
    };
  });
}

function createStudents(classes: SchoolClass[], guardians: SchoolGuardian[]): SchoolStudent[] {
  return Array.from({ length: 420 }, (_, index) => {
    const chosenClass = classes[index % classes.length];
    const guardian = guardians[index % guardians.length];
    const firstName = pick(FIRST_NAMES);
    const lastName = pick(LAST_NAMES);
    const gender = ['Ayesha', 'Fatima', 'Zainab', 'Maryam', 'Hina', 'Sana', 'Amina', 'Khadija', 'Iqra', 'Nida'].includes(firstName)
      ? 'Female'
      : 'Male';
    const documents: SchoolDocument[] = [
      { id: `doc-${index + 1}-a`, name: 'Birth certificate', status: index % 11 === 0 ? 'Pending' : 'Verified', uploadedOn: shiftDay(-240 + index % 12) },
      { id: `doc-${index + 1}-b`, name: 'Previous school record', status: index % 17 === 0 ? 'Missing' : 'Verified', uploadedOn: shiftDay(-220 + index % 10) },
      { id: `doc-${index + 1}-c`, name: 'Guardian CNIC', status: index % 23 === 0 ? 'Pending' : 'Verified', uploadedOn: shiftDay(-200 + index % 9) },
    ];
    return {
      id: `student-${index + 1}`,
      admissionNo: `BA-2026-${pad(index + 1).padStart(4, '0')}`,
      name: `${firstName} ${lastName}`,
      firstName,
      lastName,
      gender,
      dob: dateKey(2010 + (index % 9), ((index * 5) % 12) + 1, ((index * 7) % 27) + 1),
      classId: chosenClass.id,
      className: chosenClass.name,
      section: chosenClass.section,
      guardianId: guardian.id,
      guardianName: guardian.name,
      status: index % 31 === 0 ? 'Inactive' : 'Active',
      admittedOn: dateKey(2020 + (index % 6), ((index * 3) % 12) + 1, ((index * 11) % 27) + 1),
      attendancePct: 86 + (index % 14),
      transport: index % 4 === 0,
      documents,
    };
  });
}

function createSubjects(staff: SchoolTeacher[]): SchoolSubject[] {
  return SUBJECT_NAMES.map((name, index) => ({
    id: `subject-${index + 1}`,
    name,
    code: `SUB-${pad(index + 1)}`,
    grade: GRADE_NAMES[index % GRADE_NAMES.length],
    teacher: staff[(index * 5) % staff.length].name,
    periodsPerWeek: 2 + (index % 4),
  }));
}

function createExams(classes: SchoolClass[], subjects: SchoolSubject[]): SchoolExam[] {
  return classes.slice(0, 21).map((schoolClass, index) => ({
    id: `exam-${index + 1}`,
    name: index % 2 === 0 ? 'Midterm examination' : 'Final examination',
    classId: schoolClass.id,
    className: schoolClass.name,
    subject: subjects[index % subjects.length].name,
    date: shiftDay(6 + index * 2),
    startTime: index % 2 === 0 ? '09:00' : '11:30',
    durationMinutes: 90 + (index % 3) * 30,
    status: 'Scheduled',
  }));
}

function createGrades(students: SchoolStudent[], exams: SchoolExam[], subjects: SchoolSubject[]): SchoolGradeRecord[] {
  return students.filter((_, index) => index % 6 === 0).flatMap((student, studentIndex) => {
    const exam = exams[studentIndex % exams.length];
    const subject = subjects[studentIndex % subjects.length];
    const marks = 58 + ((studentIndex * 7) % 42);
    return [{
      id: `grade-${student.id}`,
      studentId: student.id,
      studentName: student.name,
      className: student.className,
      subject: subject.name,
      exam: exam.name,
      marks,
      outOf: 100,
      grade: marks >= 90 ? 'A+' : marks >= 80 ? 'A' : marks >= 70 ? 'B' : marks >= 60 ? 'C' : 'D',
      publishedOn: shiftDay(-12 - studentIndex % 20),
    }];
  });
}

function createAttendance(students: SchoolStudent[]): SchoolAttendance[] {
  const records: SchoolAttendance[] = [];
  let counter = 1;
  for (const student of students) {
    const days = [0, -1, -2, -3, -4, -7, -8, -9, -10, -11];
    for (const day of days) {
      const roll = random();
      const status: AttendanceStatus = roll > 0.94 ? 'absent' : roll > 0.88 ? 'late' : 'present';
      records.push({
        id: `attendance-${counter++}`,
        studentId: student.id,
        studentName: student.name,
        classId: student.classId,
        date: shiftDay(day),
        status,
        remarks: status === 'late' ? 'Arrived after assembly' : status === 'absent' ? 'No prior notice' : '',
      });
    }
  }
  return records;
}

function createFees(
  students: SchoolStudent[],
  feeHeads: SchoolFeeHead[],
  classes: SchoolClass[],
): { invoices: SchoolFeeInvoice[]; payments: SchoolFeePayment[] } {
  const invoices: SchoolFeeInvoice[] = [];
  const payments: SchoolFeePayment[] = [];
  let invoiceCounter = 1;
  let paymentCounter = 1;
  const classById = new Map(classes.map((item) => [item.id, item]));

  for (const student of students) {
    const schoolClass = classById.get(student.classId);
    const grade = schoolClass?.grade ?? '1';
    for (let offset = 0; offset < 12; offset += 1) {
      const period = monthKey(offset - 11);
      const subtotal = feeHeads
        .filter((head) => head.grade === grade)
        .reduce((sum, head) => sum + head.amount, 0) + (student.transport ? 2500 : 0);
      const discount = offset % 5 === 0 ? 500 : 0;
      const total = subtotal - discount;
      const roll = random();
      const paid = roll < 0.7 ? total : roll < 0.86 ? Math.round(total * (0.35 + random() * 0.35)) : 0;
      const invoiceId = `invoice-${invoiceCounter}`;
      invoices.push({
        id: invoiceId,
        number: `FEE-${period.replace('-', '')}-${pad(invoiceCounter).padStart(5, '0')}`,
        studentId: student.id,
        studentName: student.name,
        classId: student.classId,
        className: student.className,
        period,
        issueDate: `${period}-01`,
        dueDate: dueDateFor(period),
        subtotal,
        discount,
        total,
        paid,
        balance: total - paid,
        status: paid === total ? 'paid' : 'issued',
      });
      invoiceCounter += 1;
      if (paid > 0) {
        payments.push({
          id: `payment-${paymentCounter}`,
          number: `RCP-${pad(paymentCounter).padStart(5, '0')}`,
          invoiceId,
          studentId: student.id,
          studentName: student.name,
          date: `${period}-${pad(2 + (invoiceCounter % 24))}`,
          amount: paid,
          method: ['Bank transfer', 'Cash', 'JazzCash', 'Easypaisa'][invoiceCounter % 4],
          reference: `REF-${pad(invoiceCounter).padStart(5, '0')}`,
          receivedBy: invoiceCounter % 3 === 0 ? 'Ayesha Khan' : 'Finance desk',
          status: 'Cleared',
        });
        paymentCounter += 1;
      }
    }
  }
  return { invoices, payments };
}

function createAdmissions(classes: SchoolClass[]): SchoolAdmission[] {
  const stages: AdmissionStage[] = ['Applied', 'Applied', 'Applied', 'Interview', 'Interview', 'Offered', 'Offered', 'Enrolled'];
  return Array.from({ length: 16 }, (_, index) => {
    const schoolClass = classes[(index * 5 + 4) % classes.length];
    return {
      id: `admission-${index + 1}`,
      code: `ADM-2026-${pad(index + 1).padStart(3, '0')}`,
      name: `${pick(FIRST_NAMES)} ${MIDDLE_NAMES[index % MIDDLE_NAMES.length]} ${pick(LAST_NAMES)}`,
      className: schoolClass.name,
      classId: schoolClass.id,
      guardianName: `${pick(GUARDIAN_TITLES)} ${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`,
      guardianPhone: `0301-${pad((index * 17) % 100)}-${pad(2000 + index)}`,
      stage: stages[index % stages.length],
      appliedOn: shiftDay(-24 + index),
      source: ['Website', 'Referral', 'Open day', 'Walk-in'][index % 4],
      notes: index % 3 === 0 ? 'Sibling already enrolled' : index % 3 === 1 ? 'Interview scheduled' : 'Documents pending',
    };
  });
}

function createTimetable(classes: SchoolClass[], subjects: SchoolSubject[], staff: SchoolTeacher[]): SchoolTimetableEntry[] {
  const days: SchoolTimetableEntry['day'][] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return classes.slice(0, 12).flatMap((schoolClass, classIndex) =>
    days.flatMap((day, dayIndex) =>
      Array.from({ length: 5 }, (_, periodIndex) => {
        const subject = subjects[(classIndex * 3 + dayIndex * 2 + periodIndex) % subjects.length];
        const teacher = staff[(classIndex * 4 + periodIndex) % staff.length];
        return {
          id: `tt-${classIndex + 1}-${dayIndex + 1}-${periodIndex + 1}`,
          classId: schoolClass.id,
          day,
          period: periodIndex + 1,
          startTime: ATTENDANCE_TIMES[periodIndex],
          endTime: ATTENDANCE_TIMES[periodIndex + 1],
          subject: subject.name,
          teacher: teacher.name,
          room: ROOMS[(classIndex + periodIndex) % ROOMS.length],
        };
      }),
    ),
  );
}

function createTransportRoutes(students: SchoolStudent[], staff: SchoolTeacher[]): SchoolTransportRoute[] {
  const areas = ['Gulberg', 'DHA', 'Clifton', 'Korangi', 'Malir', 'Saddar', 'Nazimabad', 'Bahria Town'];
  return areas.map((area, index) => ({
    id: `route-${index + 1}`,
    name: `Route ${pad(index + 1)} · ${area}`,
    area,
    driver: staff[(index * 6) % staff.length].name,
    vehicle: ['Coaster', 'Bus', 'Hiace', 'Van'][index % 4],
    students: students.filter((student) => student.transport && student.id.charCodeAt(student.id.length - 1) % 8 === index).length,
    monthlyFee: 2500 + index * 150,
    status: index === 2 ? 'Full' : 'Active',
  }));
}

function createBaseModel(): SchoolModel {
  const staff = createStaff();
  const classes = createClasses(staff);
  const guardians = createGuardians(420);
  const students = createStudents(classes, guardians);
  const subjects = createSubjects(staff);
  const exams = createExams(classes, subjects);
  const attendance = createAttendance(students);
  const feeHeads = createFeeHeads();
  const fees = createFees(students, feeHeads, classes);
  const grades = createGrades(students, exams, subjects);

  for (const student of students) {
    const records = attendance.filter((item) => item.studentId === student.id);
    const present = records.filter((item) => item.status !== 'absent').length;
    student.attendancePct = Math.round((present / records.length) * 100);
  }

  return {
    generatedAt: isoDate(TODAY),
    students,
    guardians,
    classes,
    staff,
    subjects,
    exams,
    grades,
    feeHeads,
    feeInvoices: fees.invoices,
    feePayments: fees.payments,
    attendance,
    admissions: createAdmissions(classes),
    timetable: createTimetable(classes, subjects, staff),
    transportRoutes: createTransportRoutes(students, staff),
  };
}

const BASE_MODEL = createBaseModel();

function cloneModel(model: SchoolModel): SchoolModel {
  return JSON.parse(JSON.stringify(model)) as SchoolModel;
}

let store = cloneModel(BASE_MODEL);

export const ALL_SCHOOL_SCOPE: SchoolScope = {
  kind: 'all',
  label: null,
  classIds: [],
  studentIds: [],
};

export function schoolScopeFromPermissions(permissions: string[]): SchoolScope {
  const teacherClassIds = permissions
    .filter((permission) => permission.startsWith('school.scope.class.'))
    .map((permission) => permission.slice('school.scope.class.'.length));
  const guardianStudentIds = permissions
    .filter((permission) => permission.startsWith('school.scope.student.'))
    .map((permission) => permission.slice('school.scope.student.'.length));

  if (teacherClassIds.length) {
    return {
      kind: 'teacher',
      label: `Teacher scope · ${teacherClassIds.length} classes`,
      classIds: teacherClassIds,
      studentIds: [],
    };
  }
  if (guardianStudentIds.length) {
    return {
      kind: 'guardian',
      label: `Guardian scope · ${guardianStudentIds.length} children`,
      classIds: [],
      studentIds: guardianStudentIds,
    };
  }
  if (permissions.includes('school.role.teacher')) {
    return { kind: 'teacher', label: 'Teacher scope', classIds: [], studentIds: [] };
  }
  if (permissions.includes('school.role.guardian')) {
    return { kind: 'guardian', label: 'Guardian scope', classIds: [], studentIds: [] };
  }
  return ALL_SCHOOL_SCOPE;
}

export function visibleStudents(model: SchoolModel, scope: SchoolScope): SchoolStudent[] {
  if (scope.kind === 'teacher' && scope.classIds.length) {
    return model.students.filter((student) => scope.classIds.includes(student.classId));
  }
  if (scope.kind === 'guardian' && scope.studentIds.length) {
    return model.students.filter((student) => scope.studentIds.includes(student.id));
  }
  if (scope.kind === 'guardian' && !scope.studentIds.length) return [];
  return model.students;
}

export function visibleClasses(model: SchoolModel, scope: SchoolScope): SchoolClass[] {
  if (scope.kind === 'teacher' && scope.classIds.length) {
    return model.classes.filter((item) => scope.classIds.includes(item.id));
  }
  const studentClasses = visibleStudents(model, scope).map((student) => student.classId);
  if (scope.kind === 'teacher' || scope.kind === 'guardian') {
    return model.classes.filter((item) => studentClasses.includes(item.id));
  }
  return model.classes;
}

export type SchoolResourceKey =
  | 'students'
  | 'guardians'
  | 'classes'
  | 'staff'
  | 'subjects'
  | 'exams'
  | 'grades'
  | 'fee-invoices'
  | 'fee-payments'
  | 'attendance'
  | 'admissions'
  | 'timetable'
  | 'transport-routes';

export type LooseRow = Record<string, unknown> & { id: string };

const RESOURCE_COLLECTIONS: Record<SchoolResourceKey, keyof SchoolModel> = {
  students: 'students',
  guardians: 'guardians',
  classes: 'classes',
  staff: 'staff',
  subjects: 'subjects',
  exams: 'exams',
  grades: 'grades',
  'fee-invoices': 'feeInvoices',
  'fee-payments': 'feePayments',
  attendance: 'attendance',
  admissions: 'admissions',
  timetable: 'timetable',
  'transport-routes': 'transportRoutes',
};

function collectionFor(resource: SchoolResourceKey): LooseRow[] {
  return store[RESOURCE_COLLECTIONS[resource]] as unknown as LooseRow[];
}

function cloneRow<T>(row: T): T {
  return JSON.parse(JSON.stringify(row)) as T;
}

function resourceDefaults(resource: SchoolResourceKey): LooseRow {
  const base: LooseRow = { id: '', name: '', status: 'Active' };
  const defaults: Partial<Record<SchoolResourceKey, Record<string, unknown>>> = {
    students: { admissionNo: `BA-2026-NEW`, name: '', className: 'Grade 1 · A', guardianName: '', status: 'Active', attendancePct: 100, admittedOn: TODAY_KEY },
    guardians: { name: '', relation: 'Father', phone: '', email: '', cnic: '', address: '', studentIds: [] },
    classes: { name: '', code: '', grade: '1', section: 'A', capacity: 30, teacher: '', teacherId: '', room: '' },
    staff: { name: '', role: 'Teacher', department: 'Academics', email: '', phone: '', status: 'Active' },
    subjects: { name: '', code: '', grade: '1', teacher: '', periodsPerWeek: 4 },
    exams: { name: '', className: 'Grade 1 · A', subject: 'English', date: TODAY_KEY, startTime: '09:00', durationMinutes: 90, status: 'Scheduled' },
    grades: { studentName: '', className: 'Grade 1 · A', subject: 'English', exam: 'Midterm examination', marks: 0, outOf: 100, grade: 'A', publishedOn: TODAY_KEY },
    'fee-invoices': { number: '', studentName: '', className: 'Grade 1 · A', period: monthKey(0), issueDate: TODAY_KEY, dueDate: TODAY_KEY, subtotal: 0, discount: 0, total: 0, paid: 0, balance: 0, status: 'issued' },
    'fee-payments': { number: '', studentName: '', invoiceId: '', date: TODAY_KEY, amount: 0, method: 'Cash', reference: '', receivedBy: 'Finance desk', status: 'Cleared' },
    attendance: { studentName: '', className: 'Grade 1 · A', date: TODAY_KEY, status: 'present', remarks: '' },
    admissions: { code: '', name: '', className: 'Grade 1 · A', guardianName: '', guardianPhone: '', stage: 'Applied', appliedOn: TODAY_KEY, source: 'Walk-in', notes: '' },
    timetable: { day: 'Mon', period: 1, startTime: '08:00', endTime: '08:45', subject: 'English', teacher: '', room: '' },
    'transport-routes': { name: '', area: '', driver: '', vehicle: 'Bus', students: 0, monthlyFee: 2500, status: 'Active' },
  };
  return { ...base, ...(defaults[resource] ?? {}) };
}

export function schoolResourceRows(model: SchoolModel, resource: SchoolResourceKey, scope: SchoolScope): LooseRow[] {
  const studentIds = new Set(visibleStudents(model, scope).map((student) => student.id));
  const classIds = new Set(visibleClasses(model, scope).map((item) => item.id));
  const rows = cloneRow(model[RESOURCE_COLLECTIONS[resource]]) as unknown as LooseRow[];
  switch (resource) {
    case 'students':
      return rows.filter((row) => studentIds.has(String(row.id)));
    case 'guardians':
      return scope.kind === 'all'
        ? rows
        : rows.filter((row) => Array.isArray(row.studentIds) && row.studentIds.some((id) => studentIds.has(String(id))));
    case 'classes':
    case 'timetable':
      return scope.kind === 'all' ? rows : rows.filter((row) => classIds.has(String(row.classId ?? row.id)));
    case 'exams':
      return scope.kind === 'all' ? rows : rows.filter((row) => classIds.has(String(row.classId)));
    case 'subjects':
      return scope.kind === 'teacher'
        ? rows.filter((row) => visibleClasses(model, scope).some((item) => item.grade === row.grade))
        : scope.kind === 'guardian' ? [] : rows;
    case 'grades':
    case 'fee-invoices':
    case 'fee-payments':
    case 'attendance':
      return scope.kind === 'all' ? rows : rows.filter((row) => studentIds.has(String(row.studentId)));
    case 'admissions':
      return scope.kind === 'guardian' ? [] : rows;
    case 'staff':
      return scope.kind === 'teacher'
        ? rows.filter((row) => visibleClasses(model, scope).some((item) => item.teacher === row.name))
        : scope.kind === 'guardian' ? [] : rows;
    default:
      return rows;
  }
}

function envelope<T>(data: T, total?: number): SchoolEnvelope<T> {
  return {
    data,
    meta: {
      requestId: `req_school_${Math.random().toString(36).slice(2, 10)}`,
      generatedAt: isoDate(TODAY),
      ...(total === undefined ? {} : { total }),
    },
  };
}

function guard(condition: boolean, code: string, message: string): void {
  if (!condition) throw new SchoolProviderError(code, message);
}

function assertStudentScope(model: SchoolModel, scope: SchoolScope, studentId: string): void {
  if (scope.kind === 'guardian' && scope.studentIds.length && !scope.studentIds.includes(studentId)) {
    throw new SchoolProviderError('SCOPE_DENIED', 'That student is outside your guardian scope.');
  }
  if (scope.kind === 'teacher' && scope.classIds.length) {
    const student = model.students.find((item) => item.id === studentId);
    if (!student || !scope.classIds.includes(student.classId)) {
      throw new SchoolProviderError('SCOPE_DENIED', 'That student is outside your class scope.');
    }
  }
}

function assertClassScope(scope: SchoolScope, classId: string): void {
  if (scope.kind === 'teacher' && scope.classIds.length && !scope.classIds.includes(classId)) {
    throw new SchoolProviderError('SCOPE_DENIED', 'That class is outside your teaching scope.');
  }
}

function daysBetween(dateKey: string): number {
  const then = new Date(`${dateKey}T00:00:00`);
  const now = new Date(`${TODAY_KEY}T00:00:00`);
  return Math.max(0, Math.round((now.getTime() - then.getTime()) / 86400000));
}

function buildDashboard(model: SchoolModel, scope: SchoolScope): SchoolDashboard {
  const students = visibleStudents(model, scope);
  const studentIds = new Set(students.map((student) => student.id));
  const classes = visibleClasses(model, scope);
  const invoices = model.feeInvoices.filter((invoice) => studentIds.has(invoice.studentId));
  const payments = model.feePayments.filter((payment) => studentIds.has(payment.studentId));
  const todayAttendance = model.attendance.filter((item) => item.date === TODAY_KEY && studentIds.has(item.studentId));
  const overdue = invoices
    .filter((invoice) => invoice.balance > 0 && invoice.dueDate < TODAY_KEY)
    .map((invoice) => ({
      invoice,
      studentName: invoice.studentName,
      daysOverdue: daysBetween(invoice.dueDate),
    }))
    .sort((a, b) => b.daysOverdue - a.daysOverdue)
    .slice(0, 8);
  const monthlyKeys = Array.from({ length: 12 }, (_, index) => monthKey(index - 11));
  const collectedByMonth = new Map<string, number>();
  for (const payment of payments) {
    const key = payment.date.slice(0, 7);
    collectedByMonth.set(key, (collectedByMonth.get(key) ?? 0) + payment.amount);
  }
  const outstandingByMonth = new Map<string, number>();
  for (const invoice of invoices) {
    outstandingByMonth.set(invoice.period, (outstandingByMonth.get(invoice.period) ?? 0) + invoice.balance);
  }

  return {
    enrolment: students.filter((student) => student.status === 'Active').length,
    collected: Math.round(invoices.reduce((sum, invoice) => sum + invoice.paid, 0)),
    outstanding: Math.round(invoices.reduce((sum, invoice) => sum + invoice.balance, 0)),
    attendanceToday: {
      present: todayAttendance.filter((item) => item.status === 'present').length,
      absent: todayAttendance.filter((item) => item.status === 'absent').length,
      late: todayAttendance.filter((item) => item.status === 'late').length,
    },
    overdue,
    classStrength: classes.map((item) => ({
      classId: item.id,
      name: item.name,
      strength: students.filter((student) => student.classId === item.id).length,
      capacity: item.capacity,
    })),
    admissions: (['Applied', 'Interview', 'Offered', 'Enrolled'] as AdmissionStage[]).map((stage) => ({
      stage,
      count: model.admissions.filter((item) => item.stage === stage).length,
      recent: model.admissions.filter((item) => item.stage === stage).slice(-3).reverse(),
    })),
    monthly: monthlyKeys.map((key) => ({
      month: formatMonth(key),
      collected: Math.round(collectedByMonth.get(key) ?? 0),
      outstanding: Math.round(outstandingByMonth.get(key) ?? 0),
    })),
  };
}

function invoiceTotalFor(student: SchoolStudent, grade: string, months: string[]): number {
  const recurring = store.feeHeads
    .filter((head) => head.grade === grade)
    .reduce((sum, head) => sum + head.amount, 0);
  return (recurring + (student.transport ? 2500 : 0)) * months.length;
}

function previewFeeGeneration(classId: string, term: FeeTerm): FeeGenerationPreview {
  const schoolClass = store.classes.find((item) => item.id === classId);
  guard(Boolean(schoolClass), 'CLASS_NOT_FOUND', 'That class could not be found.');
  if (!schoolClass) throw new SchoolProviderError('CLASS_NOT_FOUND', 'That class could not be found.');

  const periods = TERM_MONTHS[term];
  const students = store.students.filter((item) => item.classId === classId && item.status === 'Active');
  const rows = students.map((student) => {
    const amount = invoiceTotalFor(student, schoolClass.grade, periods);
    const existing = periods.filter((period) =>
      store.feeInvoices.some((invoice) => invoice.studentId === student.id && invoice.period === period),
    );
    return {
      studentId: student.id,
      studentName: student.name,
      className: student.className,
      periods,
      amount: existing.length ? 0 : amount,
    };
  });
  const newCount = rows.filter((row) => row.amount > 0).length;
  const existingCount = rows.length - newCount;
  return {
    classId,
    className: schoolClass.name,
    term,
    termLabel: TERM_LABELS[term],
    periods,
    rows,
    newCount,
    existingCount,
    total: rows.reduce((sum, row) => sum + row.amount, 0),
    perStudent: students.length ? Math.round(rows.reduce((sum, row) => sum + row.amount, 0) / Math.max(1, newCount)) : 0,
  };
}

function nextNumber(prefix: string, count: number): string {
  return `${prefix}-${pad(count).padStart(5, '0')}`;
}

export const schoolProvider = {
  getModel(): SchoolEnvelope<SchoolModel> {
    return envelope(cloneModel(store), store.students.length);
  },

  getDashboard(scope: SchoolScope): SchoolEnvelope<SchoolDashboard> {
    return envelope(buildDashboard(store, scope));
  },

  previewClassInvoices(classId: string, term: FeeTerm, scope: SchoolScope): SchoolEnvelope<FeeGenerationPreview> {
    assertClassScope(scope, classId);
    return envelope(previewFeeGeneration(classId, term));
  },

  async generateClassInvoices(
    classId: string,
    term: FeeTerm,
    scope: SchoolScope,
    onProgress?: (done: number, total: number) => void,
  ): Promise<SchoolEnvelope<FeeGenerationSummary>> {
    assertClassScope(scope, classId);
    const preview = previewFeeGeneration(classId, term);
    const schoolClass = store.classes.find((item) => item.id === classId);
    if (!schoolClass) throw new SchoolProviderError('CLASS_NOT_FOUND', 'That class could not be found.');
    const created: SchoolFeeInvoice[] = [];
    let skipped = 0;
    const work = preview.rows.flatMap((row) => row.periods.map((period) => ({ row, period })));
    for (let index = 0; index < work.length; index += 1) {
      const { row, period } = work[index];
      const exists = store.feeInvoices.some((invoice) => invoice.studentId === row.studentId && invoice.period === period);
      if (exists) {
        skipped += 1;
      } else {
        const base = invoiceTotalFor(
          store.students.find((item) => item.id === row.studentId)!,
          schoolClass.grade,
          [period],
        );
        const invoice: SchoolFeeInvoice = {
          id: `invoice-${store.feeInvoices.length + created.length + 1}`,
          number: nextNumber(`FEE-${period.replace('-', '')}`, store.feeInvoices.length + created.length + 1),
          studentId: row.studentId,
          studentName: row.studentName,
          classId,
          className: row.className,
          period,
          issueDate: `${period}-01`,
          dueDate: dueDateFor(period),
          subtotal: base,
          discount: 0,
          total: base,
          paid: 0,
          balance: base,
          status: 'issued',
        };
        created.push(invoice);
      }
      onProgress?.(index + 1, work.length);
      if (index % 4 === 3) await new Promise((resolve) => setTimeout(resolve, 16));
    }
    store.feeInvoices.push(...created);
    return envelope({ preview, created, skipped });
  },

  recordPayment(
    input: { invoiceId: string; amount: number; method: string; reference: string },
    scope: SchoolScope,
  ): SchoolEnvelope<PaymentReceiptData> {
    const invoice = store.feeInvoices.find((item) => item.id === input.invoiceId);
    guard(Boolean(invoice), 'INVOICE_NOT_FOUND', 'That fee invoice could not be found.');
    if (!invoice) throw new SchoolProviderError('INVOICE_NOT_FOUND', 'That fee invoice could not be found.');
    assertStudentScope(store, scope, invoice.studentId);
    guard(Number.isFinite(input.amount) && input.amount > 0, 'INVALID_AMOUNT', 'Enter a payment amount greater than zero.');
    guard(input.amount <= invoice.balance + 0.01, 'OVERPAYMENT', 'Payment cannot exceed the outstanding balance.');
    const paymentIndex = store.feePayments.length + 1;
    const payment: SchoolFeePayment = {
      id: `payment-${paymentIndex}`,
      number: nextNumber('RCP', paymentIndex),
      invoiceId: invoice.id,
      studentId: invoice.studentId,
      studentName: invoice.studentName,
      date: TODAY_KEY,
      amount: Math.round(input.amount),
      method: input.method,
      reference: input.reference.trim() || `REF-${paymentIndex}`,
      receivedBy: 'Finance desk',
      status: 'Cleared',
    };
    const previousBalance = invoice.balance;
    invoice.paid = Math.round((invoice.paid + payment.amount) * 100) / 100;
    invoice.balance = Math.round((invoice.total - invoice.paid) * 100) / 100;
    invoice.status = invoice.balance <= 0 ? 'paid' : 'issued';
    store.feePayments.push(payment);
    const guardian = store.guardians.find((item) => item.id === store.students.find((student) => student.id === invoice.studentId)?.guardianId);
    return envelope({
      payment,
      invoice: cloneModel(store).feeInvoices.find((item) => item.id === invoice.id)!,
      previousBalance,
      newBalance: invoice.balance,
      studentName: invoice.studentName,
      guardianName: guardian?.name ?? 'Guardian on file',
    });
  },

  moveAdmissionStage(admissionId: string, stage: AdmissionStage, scope: SchoolScope): SchoolEnvelope<SchoolAdmission> {
    const admission = store.admissions.find((item) => item.id === admissionId);
    guard(Boolean(admission), 'ADMISSION_NOT_FOUND', 'That application could not be found.');
    if (!admission) throw new SchoolProviderError('ADMISSION_NOT_FOUND', 'That application could not be found.');
    if (scope.kind === 'guardian') throw new SchoolProviderError('SCOPE_DENIED', 'Admissions cannot be changed in guardian scope.');
    admission.stage = stage;
    return envelope(cloneModel(store).admissions.find((item) => item.id === admissionId)!);
  },

  enrollApplicant(admissionId: string, scope: SchoolScope): SchoolEnvelope<SchoolStudent> {
    const admission = store.admissions.find((item) => item.id === admissionId);
    guard(Boolean(admission), 'ADMISSION_NOT_FOUND', 'That application could not be found.');
    if (!admission) throw new SchoolProviderError('ADMISSION_NOT_FOUND', 'That application could not be found.');
    if (scope.kind === 'guardian') throw new SchoolProviderError('SCOPE_DENIED', 'Admissions cannot be changed in guardian scope.');
    guard(admission.stage === 'Enrolled', 'STAGE_INVALID', 'Move the applicant to Enrolled first.');

    if (admission.studentId) {
      const existing = store.students.find((item) => item.id === admission.studentId);
      if (existing) return envelope(existing);
    }

    const schoolClass = store.classes.find((item) => item.id === admission.classId) ?? store.classes[0];
    const guardianId = `guardian-admission-${admission.id}`;
    store.guardians.push({
      id: guardianId,
      name: admission.guardianName,
      relation: 'Guardian',
      phone: admission.guardianPhone,
      email: `${admission.id}@guardian.test`,
      cnic: 'Pending',
      address: 'Karachi',
      studentIds: [],
    });
    const studentIndex = store.students.length + 1;
    const student: SchoolStudent = {
      id: `student-${studentIndex}`,
      admissionNo: `BA-2026-${pad(studentIndex).padStart(4, '0')}`,
      name: admission.name,
      firstName: admission.name.split(' ')[0],
      lastName: admission.name.split(' ').slice(1).join(' '),
      gender: 'Female',
      dob: dateKey(2015, 5, 12),
      classId: schoolClass.id,
      className: schoolClass.name,
      section: schoolClass.section,
      guardianId,
      guardianName: admission.guardianName,
      status: 'Active',
      admittedOn: TODAY_KEY,
      attendancePct: 100,
      transport: false,
      documents: [
        { id: `doc-${studentIndex}-a`, name: 'Birth certificate', status: 'Pending', uploadedOn: TODAY_KEY },
        { id: `doc-${studentIndex}-b`, name: 'Previous school record', status: 'Pending', uploadedOn: TODAY_KEY },
      ],
    };
    store.students.push(student);
    store.guardians.find((item) => item.id === guardianId)!.studentIds.push(student.id);
    admission.studentId = student.id;
    return envelope(cloneModel(store).students.find((item) => item.id === student.id)!);
  },

  saveAttendance(
    input: { classId: string; date: string; values: Array<{ studentId: string; status: AttendanceStatus }> },
    scope: SchoolScope,
  ): SchoolEnvelope<AttendanceSaveResult> {
    assertClassScope(scope, input.classId);
    guard(input.values.length > 0, 'NO_STUDENTS', 'There are no students to mark.');
    const previous: Array<{ studentId: string; status: AttendanceStatus }> = [];
    for (const value of input.values) {
      assertStudentScope(store, scope, value.studentId);
      const existing = store.attendance.find(
        (item) => item.studentId === value.studentId && item.date === input.date,
      );
      if (existing) previous.push({ studentId: value.studentId, status: existing.status });
    }
    for (const value of input.values) {
      const student = store.students.find((item) => item.id === value.studentId);
      guard(Boolean(student), 'STUDENT_NOT_FOUND', 'A student could not be found.');
      if (!student) continue;
      const existing = store.attendance.find(
        (item) => item.studentId === value.studentId && item.date === input.date,
      );
      if (existing) {
        existing.status = value.status;
        existing.remarks = value.status === 'late' ? 'Arrived after assembly' : value.status === 'absent' ? 'Marked absent' : '';
      } else {
        store.attendance.push({
          id: `attendance-${store.attendance.length + 1}`,
          studentId: value.studentId,
          studentName: student.name,
          classId: input.classId,
          date: input.date,
          status: value.status,
          remarks: '',
        });
      }
    }
    return envelope({ changed: input.values.length, previous });
  },

  undoAttendance(
    values: Array<{ studentId: string; status: AttendanceStatus }>,
    date: string,
    scope: SchoolScope,
  ): SchoolEnvelope<{ restored: number }> {
    for (const value of values) {
      assertStudentScope(store, scope, value.studentId);
      const record = store.attendance.find((item) => item.studentId === value.studentId && item.date === date);
      if (record) record.status = value.status;
    }
    return envelope({ restored: values.length });
  },

  createStudent(input: { name: string; className: string; guardianName: string }, scope: SchoolScope): SchoolEnvelope<SchoolStudent> {
    if (scope.kind === 'guardian') throw new SchoolProviderError('SCOPE_DENIED', 'Students cannot be created in guardian scope.');
    guard(input.name.trim().length > 1, 'INVALID_NAME', 'Enter a student name.');
    const schoolClass = store.classes.find((item) => item.name === input.className) ?? store.classes[0];
    const admission = store.admissions.find((item) => item.id === `admission-create-${store.admissions.length + 1}`);
    if (admission) admission.stage = 'Enrolled';
    const studentIndex = store.students.length + 1;
    const student: SchoolStudent = {
      id: `student-${studentIndex}`,
      admissionNo: `BA-2026-${pad(studentIndex).padStart(4, '0')}`,
      name: input.name.trim(),
      firstName: input.name.trim().split(' ')[0],
      lastName: input.name.trim().split(' ').slice(1).join(' ') || '-',
      gender: 'Female',
      dob: dateKey(2015, 0, 1),
      classId: schoolClass.id,
      className: schoolClass.name,
      section: schoolClass.section,
      guardianId: `guardian-create-${studentIndex}`,
      guardianName: input.guardianName || 'Guardian on file',
      status: 'Active',
      admittedOn: TODAY_KEY,
      attendancePct: 100,
      transport: false,
      documents: [],
    };
    store.students.push(student);
    return envelope(student);
  },

  createSchoolResource(
    resource: SchoolResourceKey,
    input: Record<string, unknown>,
    scope: SchoolScope,
  ): SchoolEnvelope<LooseRow> {
    if (scope.kind === 'guardian') throw new SchoolProviderError('SCOPE_DENIED', 'Records cannot be created in guardian scope.');
    if (resource === 'attendance' || resource === 'admissions' || resource === 'timetable') {
      throw new SchoolProviderError('UNSUPPORTED_RESOURCE', 'Use the dedicated flow for this resource.');
    }
    const rows = collectionFor(resource);
    const id = `${resource}-${rows.length + 1}`;
    const row: LooseRow = { ...resourceDefaults(resource), ...input, id };
    rows.push(row);
    return envelope(cloneRow(row));
  },

  updateSchoolResource(
    resource: SchoolResourceKey,
    id: string,
    input: Record<string, unknown>,
    scope: SchoolScope,
  ): SchoolEnvelope<LooseRow> {
    if (scope.kind === 'guardian') throw new SchoolProviderError('SCOPE_DENIED', 'Records cannot be changed in guardian scope.');
    const rows = collectionFor(resource);
    const row = rows.find((item) => item.id === id);
    guard(Boolean(row), 'RECORD_NOT_FOUND', 'That record could not be found.');
    if (!row) throw new SchoolProviderError('RECORD_NOT_FOUND', 'That record could not be found.');
    if (resource === 'students') assertStudentScope(store, scope, id);
    if (resource === 'classes' || resource === 'exams' || resource === 'timetable') assertClassScope(scope, String(row.classId ?? id));
    if (resource === 'fee-invoices' || resource === 'fee-payments' || resource === 'attendance' || resource === 'grades') {
      assertStudentScope(store, scope, String(row.studentId ?? ''));
    }
    Object.assign(row, input);
    return envelope(cloneRow(row));
  },

  reset(): SchoolEnvelope<SchoolModel> {
    store = cloneModel(BASE_MODEL);
    return envelope(cloneModel(store), store.students.length);
  },

  money,
  periodLabel: formatMonth,
  terms: TERM_LABELS,
};

export function feeStatus(invoice: SchoolFeeInvoice): 'Paid' | 'Overdue' | 'Partial' | 'Issued' {
  if (invoice.balance <= 0) return 'Paid';
  if (invoice.dueDate < TODAY_KEY) return 'Overdue';
  return invoice.paid > 0 ? 'Partial' : 'Issued';
}
