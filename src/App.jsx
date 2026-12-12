import { useState, useEffect, useMemo } from 'react';
import {
  configureStore,
  createSlice,
  createAsyncThunk,
  createSelector,
} from '@reduxjs/toolkit';
import { Provider, useDispatch, useSelector } from 'react-redux';
import './App.css';

const STORAGE_KEY = 'redux_attendance_system_v1';

const SEED_STUDENTS = [
  {
    id: 'STU-101',
    name: 'Aritra Mondal',
    department: 'CSE',
    semester: '5th',
    section: 'A',
    email: 'aritra.mondal@example.edu',
  },
  {
    id: 'STU-102',
    name: 'Diya Mukherjee',
    department: 'CSE',
    semester: '5th',
    section: 'A',
    email: 'diya.mukherjee@example.edu',
  },
  {
    id: 'STU-103',
    name: 'Subhajit Roy',
    department: 'ECE',
    semester: '5th',
    section: 'B',
    email: 'subhajit.roy@example.edu',
  },
  {
    id: 'STU-104',
    name: 'Ankita Chakraborty',
    department: 'IT',
    semester: '3rd',
    section: 'A',
    email: 'ankita.c@example.edu',
  },
  {
    id: 'STU-105',
    name: 'Rishav Sen',
    department: 'CSE',
    semester: '5th',
    section: 'A',
    email: 'rishav.sen@example.edu',
  },
];

const SEED_ATTENDANCE = [
  {
    recordId: 'ATT-1',
    studentId: 'STU-101',
    date: '2026-12-10',
    subject: 'Data Structures & Algorithms',
    semester: '5th',
    section: 'A',
    status: 'P',
    isLate: false,
  },
  {
    recordId: 'ATT-2',
    studentId: 'STU-102',
    date: '2026-12-10',
    subject: 'Data Structures & Algorithms',
    semester: '5th',
    section: 'A',
    status: 'P',
    isLate: true,
  },
  {
    recordId: 'ATT-3',
    studentId: 'STU-105',
    date: '2026-12-10',
    subject: 'Data Structures & Algorithms',
    semester: '5th',
    section: 'A',
    status: 'A',
    isLate: false,
  },
  {
    recordId: 'ATT-4',
    studentId: 'STU-101',
    date: '2026-12-11',
    subject: 'Operating Systems',
    semester: '5th',
    section: 'A',
    status: 'PL',
    isLate: false,
  },
  {
    recordId: 'ATT-5',
    studentId: 'STU-102',
    date: '2026-12-11',
    subject: 'Operating Systems',
    semester: '5th',
    section: 'A',
    status: 'E',
    isLate: false,
  },
  {
    recordId: 'ATT-6',
    studentId: 'STU-105',
    date: '2026-12-11',
    subject: 'Operating Systems',
    semester: '5th',
    section: 'A',
    status: 'A',
    isLate: false,
  },
  {
    recordId: 'ATT-7',
    studentId: 'STU-103',
    date: '2026-12-09',
    subject: 'Digital Signal Processing',
    semester: '5th',
    section: 'B',
    status: 'P',
    isLate: false,
  },
  {
    recordId: 'ATT-8',
    studentId: 'STU-104',
    date: '2026-12-08',
    subject: 'Database Management Systems',
    semester: '3rd',
    section: 'A',
    status: 'P',
    isLate: true,
  },
];

const STATUS_LABELS = {
  P: 'Present (P)',
  A: 'Absent (A)',
  PL: 'Internship Placed (PL)',
  E: 'Official Engagement (E)',
};

const loadSavedState = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : undefined;
  } catch {
    return undefined;
  }
};

const saveStateToStorage = (state) => {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        students: {
          items: state.students.items,
        },
        attendance: state.attendance,
        filters: state.filters,
      })
    );
  } catch {
    // Ignore storage errors
  }
};

const attendanceLoggerPersistenceMiddleware = (store) => (next) => (action) => {
  if (action && typeof action === 'object' && action.type) {
    console.log('[Attendance Redux]', action.type, action.payload ?? '');
  }
  const result = next(action);
  saveStateToStorage(store.getState());
  return result;
};

export const syncStudentsFromApi = createAsyncThunk(
  'students/syncFromApi',
  async (_, { rejectWithValue }) => {
    try {
      const res = await fetch('https://jsonplaceholder.typicode.com/users?_limit=2');
      if (!res.ok) {
        return rejectWithValue(`API sync failed with status ${res.status}`);
      }
      const users = await res.json();
      return users.map((u, idx) => ({
        id: `STU-API-${106 + idx}`,
        name: u.name,
        department: idx === 0 ? 'CSE' : 'IT',
        semester: '5th',
        section: 'A',
        email: u.email.toLowerCase(),
      }));
    } catch {
      return rejectWithValue('Network error while syncing student records.');
    }
  }
);

const studentsSlice = createSlice({
  name: 'students',
  initialState: {
    items: SEED_STUDENTS,
    syncStatus: 'idle',
    syncError: null,
  },
  reducers: {
    addStudent(state, action) {
      const incoming = action.payload;
      const exists = state.items.some(
        (s) => s.id.toLowerCase() === incoming.id.trim().toLowerCase()
      );
      if (!exists) {
        state.items.push({
          ...incoming,
          id: incoming.id.trim().toUpperCase(),
          name: incoming.name.trim(),
          email: incoming.email.trim(),
        });
      }
    },
    updateStudent(state, action) {
      const { originalId, updated } = action.payload;
      const idx = state.items.findIndex((s) => s.id === originalId);
      if (idx !== -1) {
        state.items[idx] = {
          ...state.items[idx],
          ...updated,
          id: updated.id.trim().toUpperCase(),
          name: updated.name.trim(),
          email: updated.email.trim(),
        };
      }
    },
    deleteStudent(state, action) {
      state.items = state.items.filter((s) => s.id !== action.payload);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(syncStudentsFromApi.pending, (state) => {
        state.syncStatus = 'loading';
        state.syncError = null;
      })
      .addCase(syncStudentsFromApi.fulfilled, (state, action) => {
        state.syncStatus = 'succeeded';
        state.syncError = null;
        action.payload.forEach((apiStudent) => {
          const alreadyThere = state.items.some((s) => s.id === apiStudent.id);
          if (!alreadyThere) {
            state.items.push(apiStudent);
          }
        });
      })
      .addCase(syncStudentsFromApi.rejected, (state, action) => {
        state.syncStatus = 'failed';
        state.syncError = action.payload || 'Sync failed.';
      });
  },
});

const { addStudent, updateStudent, deleteStudent } = studentsSlice.actions;

const attendanceSlice = createSlice({
  name: 'attendance',
  initialState: {
    records: SEED_ATTENDANCE,
    duplicateAlert: '',
  },
  reducers: {
    clearDuplicateAlert(state) {
      state.duplicateAlert = '';
    },
    markAttendanceRecord(state, action) {
      const { studentId, date, subject, semester, section, status, isLate } = action.payload;
      const duplicate = state.records.find(
        (r) =>
          r.studentId === studentId &&
          r.subject.trim().toLowerCase() === subject.trim().toLowerCase() &&
          r.date === date
      );

      if (duplicate) {
        state.duplicateAlert = `Duplicate blocked: Attendance for ${studentId} in "${subject}" on ${date} already exists. Use Edit/Update instead.`;
        return;
      }

      state.duplicateAlert = '';
      state.records.push({
        recordId: `ATT-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        studentId,
        date,
        subject: subject.trim(),
        semester,
        section,
        status,
        isLate: Boolean(isLate),
      });
    },
    updateAttendanceRecord(state, action) {
      const { recordId, status, isLate, subject, date } = action.payload;
      const target = state.records.find((r) => r.recordId === recordId);
      if (!target) return;

      const nextSubject = subject ? subject.trim() : target.subject;
      const nextDate = date || target.date;

      const conflict = state.records.find(
        (r) =>
          r.recordId !== recordId &&
          r.studentId === target.studentId &&
          r.subject.trim().toLowerCase() === nextSubject.toLowerCase() &&
          r.date === nextDate
      );

      if (conflict) {
        state.duplicateAlert = `Update blocked: Another record for ${target.studentId} in "${nextSubject}" on ${nextDate} already exists.`;
        return;
      }

      state.duplicateAlert = '';
      target.status = status;
      target.isLate = Boolean(isLate);
      target.subject = nextSubject;
      target.date = nextDate;
    },
    deleteAttendanceRecord(state, action) {
      state.records = state.records.filter((r) => r.recordId !== action.payload);
    },
  },
});

const {
  clearDuplicateAlert,
  markAttendanceRecord,
  updateAttendanceRecord,
  deleteAttendanceRecord,
} = attendanceSlice.actions;

const filtersSlice = createSlice({
  name: 'filters',
  initialState: {
    studentSearch: '',
    departmentFilter: 'All',
    semesterFilter: 'All',
    sectionFilter: 'All',
    thresholdPercent: 45,
    reportMode: 'daily',
    reportStudentId: 'All',
    reportSubject: 'All',
    reportSemester: 'All',
    reportStartDate: '',
    reportEndDate: '',
  },
  reducers: {
    setFilterField(state, action) {
      const { field, value } = action.payload;
      state[field] = value;
    },
    resetReportFilters(state) {
      state.reportStudentId = 'All';
      state.reportSubject = 'All';
      state.reportSemester = 'All';
      state.reportStartDate = '';
      state.reportEndDate = '';
    },
  },
});

const { setFilterField, resetReportFilters } = filtersSlice.actions;

const saved = loadSavedState();

const store = configureStore({
  reducer: {
    students: studentsSlice.reducer,
    attendance: attendanceSlice.reducer,
    filters: filtersSlice.reducer,
  },
  preloadedState: saved
    ? {
        students: {
          items: saved.students?.items || SEED_STUDENTS,
          syncStatus: 'idle',
          syncError: null,
        },
        attendance: saved.attendance || { records: SEED_ATTENDANCE, duplicateAlert: '' },
        filters: {
          studentSearch: '',
          departmentFilter: 'All',
          semesterFilter: 'All',
          sectionFilter: 'All',
          thresholdPercent: 45,
          reportMode: 'daily',
          reportStudentId: 'All',
          reportSubject: 'All',
          reportSemester: 'All',
          reportStartDate: '',
          reportEndDate: '',
          ...(saved.filters || {}),
        },
      }
    : undefined,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(attendanceLoggerPersistenceMiddleware),
});

const selectStudents = (state) => state.students.items;
const selectRecords = (state) => state.attendance.records;
const selectFilters = (state) => state.filters;

const selectFilteredStudents = createSelector(
  [selectStudents, selectFilters],
  (students, filters) => {
    const q = filters.studentSearch.trim().toLowerCase();
    return students.filter((s) => {
      const matchesSearch =
        !q || s.id.toLowerCase().includes(q) || s.name.toLowerCase().includes(q);
      const matchesDept =
        filters.departmentFilter === 'All' || s.department === filters.departmentFilter;
      const matchesSem =
        filters.semesterFilter === 'All' || s.semester === filters.semesterFilter;
      const matchesSec =
        filters.sectionFilter === 'All' || s.section === filters.sectionFilter;
      return matchesSearch && matchesDept && matchesSem && matchesSec;
    });
  }
);

const selectAttendanceOverview = createSelector(
  [selectStudents, selectRecords, selectFilters],
  (students, records, filters) => {
    const totalStudents = students.length;
    const presentCount = records.filter((r) => r.status === 'P').length;
    const absentCount = records.filter((r) => r.status === 'A').length;
    const lateCount = records.filter((r) => r.isLate).length;

    const studentStats = students.map((st) => {
      const stRecords = records.filter((r) => r.studentId === st.id);
      const totalClasses = stRecords.length;
      const attendedClasses = stRecords.filter((r) =>
        ['P', 'PL', 'E'].includes(r.status)
      ).length;
      const percentage =
        totalClasses > 0 ? Number(((attendedClasses / totalClasses) * 100).toFixed(1)) : 0;

      return {
        ...st,
        totalClasses,
        attendedClasses,
        percentage,
        belowThreshold: percentage < Number(filters.thresholdPercent),
      };
    });

    const lowAttendanceStudents = studentStats.filter((s) => s.belowThreshold);

    const subjectMap = {};
    records.forEach((r) => {
      if (!subjectMap[r.subject]) {
        subjectMap[r.subject] = { subject: r.subject, total: 0, attended: 0, absent: 0 };
      }
      subjectMap[r.subject].total += 1;
      if (['P', 'PL', 'E'].includes(r.status)) {
        subjectMap[r.subject].attended += 1;
      }
      if (r.status === 'A') {
        subjectMap[r.subject].absent += 1;
      }
    });

    const subjectSummary = Object.values(subjectMap).map((item) => ({
      ...item,
      percentage: item.total > 0 ? Number(((item.attended / item.total) * 100).toFixed(1)) : 0,
    }));

    return {
      totalStudents,
      presentCount,
      absentCount,
      lateCount,
      studentStats,
      lowAttendanceStudents,
      subjectSummary,
    };
  }
);

const selectFilteredReportRecords = createSelector(
  [selectStudents, selectRecords, selectFilters],
  (students, records, filters) => {
    const studentMap = new Map(students.map((s) => [s.id, s]));

    return records
      .filter((r) => {
        if (filters.reportStudentId !== 'All' && r.studentId !== filters.reportStudentId) {
          return false;
        }
        if (filters.reportSubject !== 'All' && r.subject !== filters.reportSubject) {
          return false;
        }
        if (filters.reportSemester !== 'All' && r.semester !== filters.reportSemester) {
          return false;
        }
        if (filters.reportStartDate && r.date < filters.reportStartDate) {
          return false;
        }
        if (filters.reportEndDate && r.date > filters.reportEndDate) {
          return false;
        }
        return true;
      })
      .map((r) => {
        const st = studentMap.get(r.studentId);
        return {
          ...r,
          studentName: st ? st.name : 'Unknown Student',
          department: st ? st.department : '-',
          periodKey: filters.reportMode === 'monthly' ? r.date.slice(0, 7) : r.date,
        };
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }
);

function exportRowsToCsv(rows, filename) {
  if (!rows || rows.length === 0) return;
  const headers = [
    'Period',
    'Date',
    'Student ID',
    'Student Name',
    'Department',
    'Semester',
    'Section',
    'Subject',
    'Status',
    'Late',
  ];

  const escapeCsv = (val) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines = [
    headers.map(escapeCsv).join(','),
    ...rows.map((row) =>
      [
        row.periodKey,
        row.date,
        row.studentId,
        row.studentName,
        row.department,
        row.semester,
        row.section,
        row.subject,
        row.status,
        row.isLate ? 'Yes' : 'No',
      ]
        .map(escapeCsv)
        .join(',')
    ),
  ];

  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function AttendanceDashboard() {
  const dispatch = useDispatch();

  const students = useSelector(selectStudents);
  const syncStatus = useSelector((state) => state.students.syncStatus);
  const syncError = useSelector((state) => state.students.syncError);
  const records = useSelector(selectRecords);
  const duplicateAlert = useSelector((state) => state.attendance.duplicateAlert);
  const filters = useSelector(selectFilters);

  const filteredStudents = useSelector(selectFilteredStudents);
  const overview = useSelector(selectAttendanceOverview);
  const reportRows = useSelector(selectFilteredReportRecords);

  const [activeTab, setActiveTab] = useState('overview');
  const [editingStudentId, setEditingStudentId] = useState(null);
  const [studentForm, setStudentForm] = useState({
    id: '',
    name: '',
    department: 'CSE',
    semester: '5th',
    section: 'A',
    email: '',
  });
  const [studentFormError, setStudentFormError] = useState('');

  const [markMeta, setMarkMeta] = useState({
    date: '2026-12-12',
    subject: 'Data Structures & Algorithms',
    semester: '5th',
    section: 'A',
  });
  const [draftStatuses, setDraftStatuses] = useState({});
  const [editingRecordId, setEditingRecordId] = useState(null);
  const [editRecordDraft, setEditRecordDraft] = useState({
    status: 'P',
    isLate: false,
    subject: '',
    date: '',
  });

  const subjectsList = useMemo(() => {
    const set = new Set(records.map((r) => r.subject));
    set.add('Data Structures & Algorithms');
    set.add('Operating Systems');
    set.add('Database Management Systems');
    return Array.from(set);
  }, [records]);

  const classStudentsForMarking = useMemo(() => {
    return students.filter(
      (s) => s.semester === markMeta.semester && s.section === markMeta.section
    );
  }, [students, markMeta.semester, markMeta.section]);

  useEffect(() => {
    const nextDraft = {};
    classStudentsForMarking.forEach((st) => {
      nextDraft[st.id] = { status: 'P', isLate: false };
    });
    setDraftStatuses(nextDraft);
  }, [classStudentsForMarking]);

  const handleStudentSubmit = (e) => {
    e.preventDefault();
    if (!studentForm.id.trim() || !studentForm.name.trim() || !studentForm.email.trim()) {
      setStudentFormError('Student ID, Name, and Email are required.');
      return;
    }
    setStudentFormError('');

    if (editingStudentId) {
      dispatch(
        updateStudent({
          originalId: editingStudentId,
          updated: studentForm,
        })
      );
      setEditingStudentId(null);
    } else {
      dispatch(addStudent(studentForm));
    }

    setStudentForm({
      id: '',
      name: '',
      department: 'CSE',
      semester: '5th',
      section: 'A',
      email: '',
    });
  };

  const startEditStudent = (st) => {
    setEditingStudentId(st.id);
    setStudentForm({
      id: st.id,
      name: st.name,
      department: st.department,
      semester: st.semester,
      section: st.section,
      email: st.email,
    });
    setActiveTab('students');
  };

  const handleMarkSingleStudent = (studentId) => {
    if (!markMeta.subject.trim() || !markMeta.date) return;
    const draft = draftStatuses[studentId] || { status: 'P', isLate: false };
    dispatch(
      markAttendanceRecord({
        studentId,
        date: markMeta.date,
        subject: markMeta.subject,
        semester: markMeta.semester,
        section: markMeta.section,
        status: draft.status,
        isLate: draft.isLate,
      })
    );
  };

  const handleStartEditRecord = (rec) => {
    setEditingRecordId(rec.recordId);
    setEditRecordDraft({
      status: rec.status,
      isLate: rec.isLate,
      subject: rec.subject,
      date: rec.date,
    });
  };

  const handleSaveEditedRecord = (recordId) => {
    dispatch(
      updateAttendanceRecord({
        recordId,
        ...editRecordDraft,
      })
    );
    setEditingRecordId(null);
  };

  const maxBarPercentage = Math.max(
    100,
    ...overview.studentStats.map((s) => s.percentage)
  );

  return (
    <div className="ams-shell">
      <header className="ams-header">
        <div>
          <h1>Student Attendance Management System</h1>
          <p>Redux Toolkit Multi-Slice Store, Attendance Tracking, Analytics & CSV Reports</p>
        </div>
        <div className="ams-tabs">
          <button
            type="button"
            className={activeTab === 'overview' ? 'tab active' : 'tab'}
            onClick={() => setActiveTab('overview')}
          >
            Overview & Charts
          </button>
          <button
            type="button"
            className={activeTab === 'students' ? 'tab active' : 'tab'}
            onClick={() => setActiveTab('students')}
          >
            Students ({students.length})
          </button>
          <button
            type="button"
            className={activeTab === 'mark' ? 'tab active' : 'tab'}
            onClick={() => setActiveTab('mark')}
          >
            Mark Attendance
          </button>
          <button
            type="button"
            className={activeTab === 'reports' ? 'tab active' : 'tab'}
            onClick={() => setActiveTab('reports')}
          >
            Reports & CSV
          </button>
        </div>
      </header>

      {duplicateAlert && (
        <div className="alert-banner">
          <span>{duplicateAlert}</span>
          <button type="button" onClick={() => dispatch(clearDuplicateAlert())}>
            Dismiss
          </button>
        </div>
      )}

      {activeTab === 'overview' && (
        <>
          <section className="kpi-grid">
            <div className="kpi-card">
              <span>Total Students</span>
              <strong>{overview.totalStudents}</strong>
            </div>
            <div className="kpi-card">
              <span>Present (P)</span>
              <strong>{overview.presentCount}</strong>
            </div>
            <div className="kpi-card">
              <span>Absent (A)</span>
              <strong>{overview.absentCount}</strong>
            </div>
            <div className="kpi-card">
              <span>Late Marks</span>
              <strong>{overview.lateCount}</strong>
            </div>
          </section>

          <section className="panel">
            <div className="panel-head">
              <h2>Attendance Percentage Chart</h2>
              <label className="inline-control">
                Low Attendance Threshold (%):
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={filters.thresholdPercent}
                  onChange={(e) =>
                    dispatch(
                      setFilterField({
                        field: 'thresholdPercent',
                        value: Number(e.target.value) || 0,
                      })
                    )
                  }
                />
              </label>
            </div>

            <div className="bar-chart-list">
              {overview.studentStats.map((st) => (
                <div key={st.id} className="bar-row">
                  <div className="bar-label">
                    <strong>{st.name}</strong> ({st.id})
                  </div>
                  <div className="bar-track">
                    <div
                      className={`bar-fill ${st.belowThreshold ? 'low' : 'ok'}`}
                      style={{
                        width: `${Math.min(100, (st.percentage / maxBarPercentage) * 100)}%`,
                      }}
                    />
                  </div>
                  <div className="bar-value">
                    {st.percentage}% ({st.attendedClasses}/{st.totalClasses})
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="two-col-grid">
            <div className="panel">
              <h3>Below Threshold Alerts (&lt; {filters.thresholdPercent}%)</h3>
              {overview.lowAttendanceStudents.length === 0 ? (
                <p className="muted">No students below threshold.</p>
              ) : (
                <ul className="alert-list">
                  {overview.lowAttendanceStudents.map((st) => (
                    <li key={st.id}>
                      <strong>{st.name}</strong> ({st.id}, {st.department} {st.semester}-{st.section}) —{' '}
                      <span className="danger-text">{st.percentage}%</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="panel">
              <h3>Summary by Subject</h3>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Subject</th>
                    <th>Attended</th>
                    <th>Absent</th>
                    <th>Rate</th>
                  </tr>
                </thead>
                <tbody>
                  {overview.subjectSummary.map((sub) => (
                    <tr key={sub.subject}>
                      <td>{sub.subject}</td>
                      <td>
                        {sub.attended}/{sub.total}
                      </td>
                      <td>{sub.absent}</td>
                      <td>{sub.percentage}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {activeTab === 'students' && (
        <>
          <section className="panel">
            <div className="panel-head">
              <h2>{editingStudentId ? 'Edit Student Record' : 'Add New Student'}</h2>
              <button
                type="button"
                className="btn-outline"
                disabled={syncStatus === 'loading'}
                onClick={() => dispatch(syncStudentsFromApi())}
              >
                {syncStatus === 'loading' ? 'Syncing API...' : 'Sync Sample from API'}
              </button>
            </div>
            {syncError && <p className="error-msg">{syncError}</p>}

            <form className="student-form" onSubmit={handleStudentSubmit}>
              <input
                type="text"
                placeholder="Student ID (e.g., STU-106)"
                value={studentForm.id}
                onChange={(e) => setStudentForm({ ...studentForm, id: e.target.value })}
              />
              <input
                type="text"
                placeholder="Full Name"
                value={studentForm.name}
                onChange={(e) => setStudentForm({ ...studentForm, name: e.target.value })}
              />
              <input
                type="text"
                placeholder="Department (e.g., CSE)"
                value={studentForm.department}
                onChange={(e) => setStudentForm({ ...studentForm, department: e.target.value })}
              />
              <input
                type="text"
                placeholder="Semester (e.g., 5th)"
                value={studentForm.semester}
                onChange={(e) => setStudentForm({ ...studentForm, semester: e.target.value })}
              />
              <input
                type="text"
                placeholder="Section (e.g., A)"
                value={studentForm.section}
                onChange={(e) => setStudentForm({ ...studentForm, section: e.target.value })}
              />
              <input
                type="email"
                placeholder="Email Address"
                value={studentForm.email}
                onChange={(e) => setStudentForm({ ...studentForm, email: e.target.value })}
              />
              <div className="form-btn-pair">
                <button type="submit" className="btn-primary">
                  {editingStudentId ? 'Update Student' : 'Add Student'}
                </button>
                {editingStudentId && (
                  <button
                    type="button"
                    className="btn-outline"
                    onClick={() => {
                      setEditingStudentId(null);
                      setStudentForm({
                        id: '',
                        name: '',
                        department: 'CSE',
                        semester: '5th',
                        section: 'A',
                        email: '',
                      });
                    }}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
            {studentFormError && <p className="error-msg">{studentFormError}</p>}
          </section>

          <section className="panel">
            <div className="filter-row">
              <input
                type="text"
                placeholder="Search by Student ID or Name..."
                value={filters.studentSearch}
                onChange={(e) =>
                  dispatch(setFilterField({ field: 'studentSearch', value: e.target.value }))
                }
              />
              <select
                value={filters.departmentFilter}
                onChange={(e) =>
                  dispatch(setFilterField({ field: 'departmentFilter', value: e.target.value }))
                }
              >
                <option value="All">All Departments</option>
                {Array.from(new Set(students.map((s) => s.department))).map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              <select
                value={filters.semesterFilter}
                onChange={(e) =>
                  dispatch(setFilterField({ field: 'semesterFilter', value: e.target.value }))
                }
              >
                <option value="All">All Semesters</option>
                {Array.from(new Set(students.map((s) => s.semester))).map((sem) => (
                  <option key={sem} value={sem}>
                    {sem}
                  </option>
                ))}
              </select>
              <select
                value={filters.sectionFilter}
                onChange={(e) =>
                  dispatch(setFilterField({ field: 'sectionFilter', value: e.target.value }))
                }
              >
                <option value="All">All Sections</option>
                {Array.from(new Set(students.map((s) => s.section))).map((sec) => (
                  <option key={sec} value={sec}>
                    {sec}
                  </option>
                ))}
              </select>
            </div>

            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>Dept</th>
                  <th>Sem</th>
                  <th>Sec</th>
                  <th>Email</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="center-cell">
                      No students found.
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((st) => (
                    <tr key={st.id}>
                      <td>{st.id}</td>
                      <td>{st.name}</td>
                      <td>{st.department}</td>
                      <td>{st.semester}</td>
                      <td>{st.section}</td>
                      <td>{st.email}</td>
                      <td className="action-cell">
                        <button
                          type="button"
                          className="btn-small"
                          onClick={() => startEditStudent(st)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn-small danger"
                          onClick={() => dispatch(deleteStudent(st.id))}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </section>
        </>
      )}

      {activeTab === 'mark' && (
        <>
          <section className="panel">
            <h2>Select Class Session</h2>
            <div className="filter-row">
              <input
                type="date"
                value={markMeta.date}
                onChange={(e) => setMarkMeta({ ...markMeta, date: e.target.value })}
              />
              <input
                type="text"
                list="subject-suggestions"
                placeholder="Subject Name"
                value={markMeta.subject}
                onChange={(e) => setMarkMeta({ ...markMeta, subject: e.target.value })}
              />
              <datalist id="subject-suggestions">
                {subjectsList.map((subj) => (
                  <option key={subj} value={subj} />
                ))}
              </datalist>
              <input
                type="text"
                placeholder="Semester"
                value={markMeta.semester}
                onChange={(e) => setMarkMeta({ ...markMeta, semester: e.target.value })}
              />
              <input
                type="text"
                placeholder="Section"
                value={markMeta.section}
                onChange={(e) => setMarkMeta({ ...markMeta, section: e.target.value })}
              />
            </div>

            <table className="data-table">
              <thead>
                <tr>
                  <th>Student ID</th>
                  <th>Student Name</th>
                  <th>Status</th>
                  <th>Late?</th>
                  <th>Save</th>
                </tr>
              </thead>
              <tbody>
                {classStudentsForMarking.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="center-cell">
                      No students registered for Semester {markMeta.semester}, Section{' '}
                      {markMeta.section}.
                    </td>
                  </tr>
                ) : (
                  classStudentsForMarking.map((st) => {
                    const draft = draftStatuses[st.id] || { status: 'P', isLate: false };
                    return (
                      <tr key={st.id}>
                        <td>{st.id}</td>
                        <td>{st.name}</td>
                        <td>
                          <select
                            value={draft.status}
                            onChange={(e) =>
                              setDraftStatuses((prev) => ({
                                ...prev,
                                [st.id]: { ...draft, status: e.target.value },
                              }))
                            }
                          >
                            <option value="P">Present (P)</option>
                            <option value="A">Absent (A)</option>
                            <option value="PL">Internship Placed (PL)</option>
                            <option value="E">Official Engagement (E)</option>
                          </select>
                        </td>
                        <td>
                          <input
                            type="checkbox"
                            checked={draft.isLate}
                            onChange={(e) =>
                              setDraftStatuses((prev) => ({
                                ...prev,
                                [st.id]: { ...draft, isLate: e.target.checked },
                              }))
                            }
                          />
                        </td>
                        <td>
                          <button
                            type="button"
                            className="btn-small primary"
                            onClick={() => handleMarkSingleStudent(st.id)}
                          >
                            Record
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </section>

          <section className="panel">
            <h3>Recorded Attendance Entries ({records.length})</h3>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Subject</th>
                  <th>Student</th>
                  <th>Status</th>
                  <th>Late</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {records.map((rec) => {
                  const isEditing = editingRecordId === rec.recordId;
                  return (
                    <tr key={rec.recordId}>
                      <td>
                        {isEditing ? (
                          <input
                            type="date"
                            value={editRecordDraft.date}
                            onChange={(e) =>
                              setEditRecordDraft({ ...editRecordDraft, date: e.target.value })
                            }
                          />
                        ) : (
                          rec.date
                        )}
                      </td>
                      <td>
                        {isEditing ? (
                          <input
                            type="text"
                            value={editRecordDraft.subject}
                            onChange={(e) =>
                              setEditRecordDraft({ ...editRecordDraft, subject: e.target.value })
                            }
                          />
                        ) : (
                          rec.subject
                        )}
                      </td>
                      <td>{rec.studentId}</td>
                      <td>
                        {isEditing ? (
                          <select
                            value={editRecordDraft.status}
                            onChange={(e) =>
                              setEditRecordDraft({ ...editRecordDraft, status: e.target.value })
                            }
                          >
                            <option value="P">P</option>
                            <option value="A">A</option>
                            <option value="PL">PL</option>
                            <option value="E">E</option>
                          </select>
                        ) : (
                          <span className={`badge status-${rec.status}`}>{rec.status}</span>
                        )}
                      </td>
                      <td>
                        {isEditing ? (
                          <input
                            type="checkbox"
                            checked={editRecordDraft.isLate}
                            onChange={(e) =>
                              setEditRecordDraft({ ...editRecordDraft, isLate: e.target.checked })
                            }
                          />
                        ) : rec.isLate ? (
                          'Late'
                        ) : (
                          '-'
                        )}
                      </td>
                      <td className="action-cell">
                        {isEditing ? (
                          <>
                            <button
                              type="button"
                              className="btn-small primary"
                              onClick={() => handleSaveEditedRecord(rec.recordId)}
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              className="btn-small"
                              onClick={() => setEditingRecordId(null)}
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              className="btn-small"
                              onClick={() => handleStartEditRecord(rec)}
                            >
                              Update
                            </button>
                            <button
                              type="button"
                              className="btn-small danger"
                              onClick={() => dispatch(deleteAttendanceRecord(rec.recordId))}
                            >
                              Delete
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>
        </>
      )}

      {activeTab === 'reports' && (
        <section className="panel">
          <div className="panel-head">
            <h2>Daily & Monthly Attendance Report</h2>
            <div className="form-btn-pair">
              <button
                type="button"
                className="btn-primary"
                disabled={reportRows.length === 0}
                onClick={() =>
                  exportRowsToCsv(
                    reportRows,
                    `attendance-${filters.reportMode}-report.csv`
                  )
                }
              >
                Export CSV ({reportRows.length})
              </button>
              <button
                type="button"
                className="btn-outline"
                onClick={() => dispatch(resetReportFilters())}
              >
                Reset Filters
              </button>
            </div>
          </div>

          <div className="filter-row">
            <select
              value={filters.reportMode}
              onChange={(e) =>
                dispatch(setFilterField({ field: 'reportMode', value: e.target.value }))
              }
            >
              <option value="daily">Daily Report</option>
              <option value="monthly">Monthly Report</option>
            </select>

            <select
              value={filters.reportStudentId}
              onChange={(e) =>
                dispatch(setFilterField({ field: 'reportStudentId', value: e.target.value }))
              }
            >
              <option value="All">All Students</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.id} - {s.name}
                </option>
              ))}
            </select>

            <select
              value={filters.reportSubject}
              onChange={(e) =>
                dispatch(setFilterField({ field: 'reportSubject', value: e.target.value }))
              }
            >
              <option value="All">All Subjects</option>
              {subjectsList.map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
            </select>

            <select
              value={filters.reportSemester}
              onChange={(e) =>
                dispatch(setFilterField({ field: 'reportSemester', value: e.target.value }))
              }
            >
              <option value="All">All Semesters</option>
              {Array.from(new Set(students.map((s) => s.semester))).map((sem) => (
                <option key={sem} value={sem}>
                  {sem}
                </option>
              ))}
            </select>

            <input
              type="date"
              value={filters.reportStartDate}
              onChange={(e) =>
                dispatch(setFilterField({ field: 'reportStartDate', value: e.target.value }))
              }
            />
            <input
              type="date"
              value={filters.reportEndDate}
              onChange={(e) =>
                dispatch(setFilterField({ field: 'reportEndDate', value: e.target.value }))
              }
            />
          </div>

          <table className="data-table">
            <thead>
              <tr>
                <th>{filters.reportMode === 'monthly' ? 'Month' : 'Date'}</th>
                <th>Student</th>
                <th>Sem / Sec</th>
                <th>Subject</th>
                <th>Status</th>
                <th>Late</th>
              </tr>
            </thead>
            <tbody>
              {reportRows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="center-cell">
                    No report records match the selected filters.
                  </td>
                </tr>
              ) : (
                reportRows.map((row) => (
                  <tr key={row.recordId}>
                    <td>{row.periodKey}</td>
                    <td>
                      {row.studentName} ({row.studentId})
                    </td>
                    <td>
                      {row.semester} / {row.section}
                    </td>
                    <td>{row.subject}</td>
                    <td>
                      <span className={`badge status-${row.status}`}>
                        {STATUS_LABELS[row.status] || row.status}
                      </span>
                    </td>
                    <td>{row.isLate ? 'Yes' : 'No'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}

function App() {
  return (
    <Provider store={store}>
      <AttendanceDashboard />
    </Provider>
  );
}

export default App;