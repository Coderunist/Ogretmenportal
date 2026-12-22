export type HomeworkStatus = 'yapildi' | 'eksik' | 'yapilmadi' | 'bekliyor';
export type AttendanceStatus = 'var' | 'yok' | 'gec' | 'izinli';
export type DayKey = 'pzt' | 'sal' | 'car' | 'per' | 'cum';

export const DAY_KEYS: DayKey[] = ['pzt', 'sal', 'car', 'per', 'cum'];

export const DAY_LABELS: Record<DayKey, { short: string; full: string }> = {
  pzt: { short: 'Pzt', full: 'Pazartesi' },
  sal: { short: 'Sal', full: 'Salı' },
  car: { short: 'Çar', full: 'Çarşamba' },
  per: { short: 'Per', full: 'Perşembe' },
  cum: { short: 'Cum', full: 'Cuma' },
};

export interface Student {
  id: string;
  studentNo: string;
  firstName: string;
  /** Only populated in authenticated admin responses; masked in public views */
  lastName?: string;
  maskedName: string;
}

export interface StudentWeekRecord {
  studentId: string;
  homework: HomeworkStatus;
  homeworkNote: string;
  attendance: Record<DayKey, AttendanceStatus>;
}

export interface WeekTracking {
  id: string;
  weekNumber: number;
  title: string;
  dateRange: string;
  homeworkTopic: string;
  records: Record<string, StudentWeekRecord>;
}

export interface GameItem {
  id: string;
  title: string;
  url: string;
  category: string;
  description: string;
  createdAt: string;
}

export interface LessonPlan {
  id: string;
  weekNumber: number;
  dateRange: string;
  subject: string;
  topic: string;
  objectives: string;
  activities: string;
  notes: string;
  attachmentUrl: string;
  createdAt: string;
}

export interface ResourceItem {
  id: string;
  title: string;
  category: 'Ders Notu' | 'Çalışma Kağıdı' | 'Video' | 'Sunum' | 'Okuma' | 'Diğer';
  description: string;
  url: string;
  createdAt: string;
}

export interface NoteItem {
  id: string;
  title: string;
  content: string;
  category: 'Duyuru' | 'Mesaj' | 'Sınıf Notu';
  pinned: boolean;
  createdAt: string;
}

export interface PortalData {
  portalTitle: string;
  academicTerm: string;
  students: Student[];
  weeks: WeekTracking[];
  games: GameItem[];
  lessonPlans: LessonPlan[];
  resources: ResourceItem[];
  notes: NoteItem[];
  updatedAt: string;
}

export interface AuthStatus {
  needsSetup: boolean;
  isEnvConfigured: boolean;
  authenticated: boolean;
  username: string | null;
}

export type ActiveSection = 'tracking' | 'plans' | 'resources' | 'notes';
