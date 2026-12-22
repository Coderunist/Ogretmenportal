import {
  AlertCircle,
  CalendarPlus,
  Check,
  Clock,
  Eye,
  EyeOff,
  Minus,
  Plus,
  Search,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  DAY_KEYS,
  DAY_LABELS,
  type AttendanceStatus,
  type DayKey,
  type HomeworkStatus,
  type PortalData,
  type StudentWeekRecord,
} from '../types';

interface StudentTrackingViewProps {
  data: PortalData;
  isAdmin: boolean;
  busy: boolean;
  onAddStudent: (payload: { firstName: string; lastName: string; studentNo?: string }) => Promise<void>;
  onDeleteStudent: (id: string) => Promise<void>;
  onAddWeek: (payload: {
    weekNumber?: number;
    title?: string;
    dateRange: string;
    homeworkTopic: string;
  }) => Promise<string | null>;
  onDeleteWeek: (weekId: string) => Promise<void>;
  onUpdateRecord: (
    weekId: string,
    studentId: string,
    payload: {
      homework?: HomeworkStatus;
      homeworkNote?: string;
      attendance?: Partial<Record<DayKey, AttendanceStatus>>;
    }
  ) => Promise<void>;
}

const HOMEWORK_ORDER: HomeworkStatus[] = ['yapildi', 'eksik', 'yapilmadi', 'bekliyor'];
const ATTENDANCE_ORDER: AttendanceStatus[] = ['var', 'yok', 'gec', 'izinli'];

const HOMEWORK_META: Record<
  HomeworkStatus,
  { label: string; textClass: string; bgClass: string }
> = {
  yapildi: {
    label: 'Yapıldı',
    textClass: 'text-emerald-700',
    bgClass: 'bg-emerald-50/80 hover:bg-emerald-100/80',
  },
  eksik: {
    label: 'Eksik',
    textClass: 'text-amber-700',
    bgClass: 'bg-amber-50/80 hover:bg-amber-100/80',
  },
  yapilmadi: {
    label: 'Yapılmadı',
    textClass: 'text-red-700',
    bgClass: 'bg-red-50/80 hover:bg-red-100/80',
  },
  bekliyor: {
    label: 'Bekliyor',
    textClass: 'text-slate-600',
    bgClass: 'bg-slate-100/80 hover:bg-slate-200/70',
  },
};

const ATTENDANCE_META: Record<
  AttendanceStatus,
  { short: string; label: string; textClass: string; cellClass: string }
> = {
  var: {
    short: 'Var',
    label: 'Derste Var',
    textClass: 'text-emerald-700',
    cellClass: 'hover:bg-emerald-50',
  },
  yok: {
    short: 'Yok',
    label: 'Devamsız',
    textClass: 'text-red-700 font-semibold',
    cellClass: 'bg-red-50/70 hover:bg-red-100/70',
  },
  gec: {
    short: 'Geç',
    label: 'Geç Kaldı',
    textClass: 'text-amber-700 font-medium',
    cellClass: 'bg-amber-50/70 hover:bg-amber-100/70',
  },
  izinli: {
    short: 'İzn',
    label: 'İzinli / Raporlu',
    textClass: 'text-sky-700 font-medium',
    cellClass: 'bg-sky-50/70 hover:bg-sky-100/70',
  },
};

function HomeworkIcon({ status }: { status: HomeworkStatus }) {
  switch (status) {
    case 'yapildi':
      return <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
    case 'eksik':
      return <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
    case 'yapilmadi':
      return <X className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
    default:
      return <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
  }
}

function getFallbackRecord(studentId: string): StudentWeekRecord {
  return {
    studentId,
    homework: 'bekliyor',
    homeworkNote: '',
    attendance: { pzt: 'var', sal: 'var', car: 'var', per: 'var', cum: 'var' },
  };
}

export default function StudentTrackingView({
  data,
  isAdmin,
  busy,
  onAddStudent,
  onDeleteStudent,
  onAddWeek,
  onDeleteWeek,
  onUpdateRecord,
}: StudentTrackingViewProps) {
  const [selectedWeekId, setSelectedWeekId] = useState<string>(
    () => data.weeks[data.weeks.length - 1]?.id || ''
  );
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'hw_issue' | 'absent'>('all');
  const [showFullSurnamesAdmin, setShowFullSurnamesAdmin] = useState(false);

  // Admin forms
  const [showAddStudent, setShowAddStudent] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [studentNo, setStudentNo] = useState('');

  const [showAddWeek, setShowAddWeek] = useState(false);
  const [weekDateRange, setWeekDateRange] = useState('');
  const [weekTopic, setWeekTopic] = useState('');

  const [editingNoteFor, setEditingNoteFor] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');

  const activeWeek = useMemo(() => {
    return (
      data.weeks.find((w) => w.id === selectedWeekId) ||
      data.weeks[data.weeks.length - 1] ||
      null
    );
  }, [data.weeks, selectedWeekId]);

  const metrics = useMemo(() => {
    const totalStudents = data.students.length;
    if (!activeWeek || totalStudents === 0) {
      return { totalStudents, hwDone: 0, hwRate: 0, totalAbsences: 0, attendanceRate: 100 };
    }
    let hwDone = 0;
    let totalAbsences = 0;
    let totalSessions = 0;
    let presentSessions = 0;

    for (const stu of data.students) {
      const rec = activeWeek.records[stu.id] || getFallbackRecord(stu.id);
      if (rec.homework === 'yapildi') hwDone += 1;
      for (const d of DAY_KEYS) {
        totalSessions += 1;
        const st = rec.attendance[d] || 'var';
        if (st === 'yok') totalAbsences += 1;
        if (st === 'var' || st === 'gec') presentSessions += 1;
      }
    }

    const hwRate = Math.round((hwDone / totalStudents) * 100);
    const attendanceRate =
      totalSessions > 0 ? Math.round((presentSessions / totalSessions) * 100) : 100;

    return { totalStudents, hwDone, hwRate, totalAbsences, attendanceRate };
  }, [data.students, activeWeek]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLocaleLowerCase('tr-TR');
    return data.students.filter((stu) => {
      const displayName =
        isAdmin && showFullSurnamesAdmin && stu.lastName
          ? `${stu.firstName} ${stu.lastName}`
          : stu.maskedName;
      const matchesSearch =
        !q ||
        displayName.toLocaleLowerCase('tr-TR').includes(q) ||
        stu.studentNo.includes(q);
      if (!matchesSearch) return false;
      if (!activeWeek) return true;
      const rec = activeWeek.records[stu.id] || getFallbackRecord(stu.id);
      if (filterMode === 'hw_issue') {
        return rec.homework === 'eksik' || rec.homework === 'yapilmadi';
      }
      if (filterMode === 'absent') {
        return DAY_KEYS.some((d) => rec.attendance[d] === 'yok' || rec.attendance[d] === 'gec');
      }
      return true;
    });
  }, [data.students, search, filterMode, activeWeek, isAdmin, showFullSurnamesAdmin]);

  const handleCycleHomework = async (studentId: string, current: HomeworkStatus) => {
    if (!isAdmin || !activeWeek || busy) return;
    const next = HOMEWORK_ORDER[(HOMEWORK_ORDER.indexOf(current) + 1) % HOMEWORK_ORDER.length];
    await onUpdateRecord(activeWeek.id, studentId, { homework: next });
  };

  const handleCycleAttendance = async (
    studentId: string,
    day: DayKey,
    current: AttendanceStatus
  ) => {
    if (!isAdmin || !activeWeek || busy) return;
    const next = ATTENDANCE_ORDER[(ATTENDANCE_ORDER.indexOf(current) + 1) % ATTENDANCE_ORDER.length];
    await onUpdateRecord(activeWeek.id, studentId, { attendance: { [day]: next } });
  };

  const handleSaveNote = async (studentId: string) => {
    if (!isAdmin || !activeWeek) return;
    await onUpdateRecord(activeWeek.id, studentId, { homeworkNote: noteDraft });
    setEditingNoteFor(null);
    setNoteDraft('');
  };

  const handleCreateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim()) return;
    await onAddStudent({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      studentNo: studentNo.trim() || undefined,
    });
    setFirstName('');
    setLastName('');
    setStudentNo('');
    setShowAddStudent(false);
  };

  const handleCreateWeek = async (e: React.FormEvent) => {
    e.preventDefault();
    const createdId = await onAddWeek({
      dateRange: weekDateRange.trim() || 'Yeni Hafta',
      homeworkTopic: weekTopic.trim() || 'Haftalık Ödev',
    });
    if (createdId) {
      setSelectedWeekId(createdId);
    }
    setWeekDateRange('');
    setWeekTopic('');
    setShowAddWeek(false);
  };

  return (
    <div className="bg-white border border-blue-200/80 rounded-xl">
      {/* Header Row */}
      <div className="p-5 sm:p-6 border-b border-blue-100">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-semibold text-[#0F294A] tracking-tight">
              Haftalık Öğrenci Takibi
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Ortaokul ödev kontrolü ve günlük devamsızlık çizelgesi · Öğrenci soyisimleri gizlilik
              gereği maskelenmiştir
            </p>
          </div>

          {isAdmin && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowFullSurnamesAdmin((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#1E3A8A] bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                title="Yalnızca yönetici ekranında soyisimleri göster/gizle"
              >
                {showFullSurnamesAdmin ? (
                  <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{showFullSurnamesAdmin ? 'Soyisimleri Gizle' : 'Soyisimleri Göster'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowAddWeek((v) => !v);
                  setShowAddStudent(false);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#1E3A8A] bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <CalendarPlus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Hafta Ekle</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowAddStudent((v) => !v);
                  setShowAddWeek(false);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Öğrenci Ekle</span>
              </button>
            </div>
          )}
        </div>

        {/* Admin Inline Add Student Form */}
        {isAdmin && showAddStudent && (
          <form
            onSubmit={handleCreateStudent}
            className="mt-5 pt-5 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
          >
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Okul No</label>
              <input
                type="text"
                value={studentNo}
                onChange={(e) => setStudentNo(e.target.value)}
                placeholder="Örn: 111"
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Ad</label>
              <input
                type="text"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="Öğrenci adı"
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Soyad (Otomatik gizlenir)
              </label>
              <input
                type="text"
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="Soyad"
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={busy}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Kaydet</span>
              </button>
              <button
                type="button"
                onClick={() => setShowAddStudent(false)}
                className="px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Vazgeç
              </button>
            </div>
          </form>
        )}

        {/* Admin Inline Add Week Form */}
        {isAdmin && showAddWeek && (
          <form
            onSubmit={handleCreateWeek}
            className="mt-5 pt-5 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
          >
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Tarih Aralığı</label>
              <input
                type="text"
                required
                value={weekDateRange}
                onChange={(e) => setWeekDateRange(e.target.value)}
                placeholder="Örn: 28 Aralık – 1 Ocak 2027"
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Haftanın Ödevi</label>
              <input
                type="text"
                required
                value={weekTopic}
                onChange={(e) => setWeekTopic(e.target.value)}
                placeholder="Ödev konusu veya etkinliği"
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={busy}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Hafta Oluştur</span>
              </button>
              <button
                type="button"
                onClick={() => setShowAddWeek(false)}
                className="px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Vazgeç
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Week Selector & Summary Strip */}
      <div className="px-5 sm:px-6 py-4 bg-[#F5F9FF] border-b border-blue-100">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          {/* Interactive Week Tabs */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {data.weeks.map((week) => {
              const active = activeWeek?.id === week.id;
              return (
                <button
                  key={week.id}
                  type="button"
                  onClick={() => setSelectedWeekId(week.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#2563EB] text-white'
                      : 'bg-white text-[#1E3A8A] border border-blue-200 hover:border-blue-300 hover:bg-blue-50'
                  }`}
                >
                  {week.title}
                </button>
              );
            })}
            {isAdmin && activeWeek && data.weeks.length > 1 && (
              <button
                type="button"
                onClick={() => onDeleteWeek(activeWeek.id)}
                disabled={busy}
                className="ml-1 inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-slate-500 hover:text-red-700 transition-colors cursor-pointer whitespace-nowrap"
                title="Seçili haftayı sil"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Haftayı Sil</span>
              </button>
            )}
          </div>

          {/* Active Week Metadata */}
          {activeWeek && (
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-600">
              <span className="font-semibold text-[#0F294A]">{activeWeek.dateRange}</span>
              <span aria-hidden="true">·</span>
              <span>Ödev: {activeWeek.homeworkTopic}</span>
            </div>
          )}
        </div>

        {/* Clean Unboxed 4-Metric Summary Row */}
        <div className="mt-4 pt-4 border-t border-blue-200/70 grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <div className="text-xs text-slate-500">Kayıtlı Öğrenci</div>
            <div className="mt-0.5 text-lg font-semibold text-[#0F294A] font-mono tabular-nums">
              {metrics.totalStudents}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Ödev Tamamlayan</div>
            <div className="mt-0.5 text-lg font-semibold text-[#0F294A] font-mono tabular-nums">
              {metrics.hwDone}/{metrics.totalStudents}
              <span className="ml-1.5 text-xs font-normal text-[#2563EB]">
                (%{metrics.hwRate})
              </span>
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Haftalık Katılım</div>
            <div className="mt-0.5 text-lg font-semibold text-[#0F294A] font-mono tabular-nums">
              %{metrics.attendanceRate}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Toplam Devamsız Gün</div>
            <div className="mt-0.5 text-lg font-semibold text-[#0F294A] font-mono tabular-nums">
              {metrics.totalAbsences}
            </div>
          </div>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="px-5 sm:px-6 py-3.5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Öğrenci adı veya numara ara..."
            className="w-full pl-9 pr-3 py-1.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setFilterMode('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              filterMode === 'all'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Tümü
          </button>
          <button
            type="button"
            onClick={() => setFilterMode('hw_issue')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              filterMode === 'hw_issue'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Ödev Eksik
          </button>
          <button
            type="button"
            onClick={() => setFilterMode('absent')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              filterMode === 'absent'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Devamsız / Geç
          </button>
        </div>
      </div>

      {/* Main High-Density Tracking Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/50 text-xs font-medium text-slate-500">
              <th className="py-3 pl-5 pr-3 w-14 font-mono">No</th>
              <th className="py-3 px-3 min-w-[165px]">Öğrenci</th>
              <th className="py-3 px-3 min-w-[130px]">Ödev Durumu</th>
              {DAY_KEYS.map((day) => (
                <th
                  key={day}
                  className="py-3 px-1.5 text-center w-12"
                  title={DAY_LABELS[day].full}
                >
                  {DAY_LABELS[day].short}
                </th>
              ))}
              <th className="py-3 px-3 text-right whitespace-nowrap">Devamsız</th>
              <th className="py-3 pl-3 pr-5 min-w-[130px]">Not</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {filteredStudents.length === 0 ? (
              <tr>
                <td colSpan={10} className="py-10 px-6 text-center text-sm text-slate-500">
                  Arama veya filtre kriterlerine uygun öğrenci kaydı bulunamadı.
                </td>
              </tr>
            ) : (
              filteredStudents.map((stu) => {
                const rec =
                  (activeWeek && activeWeek.records[stu.id]) || getFallbackRecord(stu.id);
                const hwInfo = HOMEWORK_META[rec.homework];
                const absentCount = DAY_KEYS.filter((d) => rec.attendance[d] === 'yok').length;
                const displayName =
                  isAdmin && showFullSurnamesAdmin && stu.lastName
                    ? `${stu.firstName} ${stu.lastName}`
                    : stu.maskedName;

                return (
                  <tr key={stu.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-2.5 pl-5 pr-3 font-mono text-xs text-slate-500 tabular-nums">
                      {stu.studentNo}
                    </td>

                    <td className="py-2.5 px-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-slate-900 whitespace-nowrap">
                          {displayName}
                        </span>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => onDeleteStudent(stu.id)}
                            disabled={busy}
                            className="text-slate-300 hover:text-red-600 transition-colors p-1 rounded cursor-pointer"
                            title={`${stu.maskedName} kaydını sil`}
                            aria-label={`${stu.maskedName} kaydını sil`}
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </td>

                    <td className="py-2.5 px-3">
                      {isAdmin ? (
                        <button
                          type="button"
                          onClick={() => handleCycleHomework(stu.id, rec.homework)}
                          disabled={busy}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${hwInfo.bgClass} ${hwInfo.textClass}`}
                          title="Durumu değiştirmek için tıklayın"
                        >
                          <HomeworkIcon status={rec.homework} />
                          <span>{hwInfo.label}</span>
                        </button>
                      ) : (
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${hwInfo.textClass}`}
                        >
                          <HomeworkIcon status={rec.homework} />
                          <span>{hwInfo.label}</span>
                        </span>
                      )}
                    </td>

                    {DAY_KEYS.map((day) => {
                      const status = rec.attendance[day] || 'var';
                      const attInfo = ATTENDANCE_META[status];
                      return (
                        <td key={day} className="py-2 px-1 text-center">
                          {isAdmin ? (
                            <button
                              type="button"
                              onClick={() => handleCycleAttendance(stu.id, day, status)}
                              disabled={busy}
                              title={`${DAY_LABELS[day].full}: ${attInfo.label} (değiştirmek için tıklayın)`}
                              className={`w-10 py-1 text-xs rounded transition-colors cursor-pointer ${attInfo.cellClass} ${attInfo.textClass}`}
                            >
                              {attInfo.short}
                            </button>
                          ) : (
                            <span
                              title={`${DAY_LABELS[day].full}: ${attInfo.label}`}
                              className={`inline-block w-10 py-1 text-xs rounded ${
                                status === 'var' ? 'text-slate-400' : attInfo.textClass
                              }`}
                            >
                              {status === 'var' ? (
                                <Minus className="w-3.5 h-3.5 mx-auto text-emerald-600" aria-label="Var" />
                              ) : (
                                attInfo.short
                              )}
                            </span>
                          )}
                        </td>
                      );
                    })}

                    <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums">
                      <span className={absentCount > 0 ? 'text-red-700 font-semibold' : 'text-slate-400'}>
                        {absentCount} gün
                      </span>
                    </td>

                    <td className="py-2.5 pl-3 pr-5 text-xs text-slate-600">
                      {isAdmin && editingNoteFor === stu.id ? (
                        <div className="flex items-center gap-1">
                          <input
                            type="text"
                            value={noteDraft}
                            onChange={(e) => setNoteDraft(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleSaveNote(stu.id);
                              if (e.key === 'Escape') setEditingNoteFor(null);
                            }}
                            autoFocus
                            placeholder="Kısa not..."
                            className="w-28 px-2 py-1 text-xs bg-white border border-slate-300 rounded focus:outline-none focus:ring-1 focus:ring-[#1E3A5F]"
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveNote(stu.id)}
                            className="p-1 text-emerald-700 hover:bg-emerald-50 rounded cursor-pointer"
                            title="Notu kaydet"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : isAdmin ? (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingNoteFor(stu.id);
                            setNoteDraft(rec.homeworkNote || '');
                          }}
                          className="text-left text-xs text-slate-600 hover:text-slate-900 truncate max-w-[140px] block cursor-pointer"
                          title="Not eklemek veya düzenlemek için tıklayın"
                        >
                          {rec.homeworkNote || <span className="text-slate-400">Not ekle...</span>}
                        </button>
                      ) : (
                        <span className="truncate max-w-[140px] block text-slate-500">
                          {rec.homeworkNote || '—'}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Footer Guidance */}
      <div className="px-5 sm:px-6 py-3 border-t border-blue-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <div>
          Devamsızlık kısaltmaları: Var (Derste) · Yok (Devamsız) · Geç (Geç Kaldı) · İzn (İzinli)
        </div>
        {isAdmin && (
          <div className="text-[#1D4ED8] font-medium">
            Yönetici modu aktif — Hücrelere tıklayarak ödev ve devamsızlık durumunu güncelleyebilirsiniz
          </div>
        )}
      </div>
    </div>
  );
}
