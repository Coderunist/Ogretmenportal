import type {
  AttendanceStatus,
  AuthStatus,
  DayKey,
  HomeworkStatus,
  LessonPlan,
  NoteItem,
  PortalData,
  ResourceItem,
} from '../types';

class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(path, { ...options, headers });
  const text = await res.text();
  let json: unknown = null;
  if (text) {
    try {
      json = JSON.parse(text);
    } catch {
      json = null;
    }
  }
  if (!res.ok) {
    const msg =
      (json && typeof json === 'object' && 'error' in json && typeof json.error === 'string'
        ? json.error
        : null) || 'İşlem sırasında bir hata oluştu.';
    throw new ApiError(msg, res.status);
  }
  return json as T;
}

export const api = {
  getAuthStatus(token?: string | null) {
    return request<AuthStatus>('/api/auth/status', { method: 'GET' }, token);
  },

  setupAdmin(username: string, password: string) {
    return request<{ token: string; username: string }>('/api/auth/setup', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
  },

  login(username: string, password: string) {
    return request<{ token: string; username: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
  },

  changePassword(
    token: string,
    payload: { currentPassword: string; newUsername: string; newPassword: string }
  ) {
    return request<{ token: string; username: string }>(
      '/api/auth/change-password',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    );
  },

  getPortal(token?: string | null) {
    return request<PortalData>('/api/portal', { method: 'GET' }, token);
  },

  addStudent(token: string, payload: { firstName: string; lastName: string; studentNo?: string }) {
    return request<PortalData>(
      '/api/students',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    );
  },

  deleteStudent(token: string, id: string) {
    return request<PortalData>(`/api/students/${encodeURIComponent(id)}`, { method: 'DELETE' }, token);
  },

  addWeek(
    token: string,
    payload: { weekNumber?: number; title?: string; dateRange: string; homeworkTopic: string }
  ) {
    return request<{ data: PortalData; weekId: string }>(
      '/api/weeks',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    );
  },

  updateWeek(
    token: string,
    weekId: string,
    payload: { title?: string; dateRange?: string; homeworkTopic?: string }
  ) {
    return request<PortalData>(
      `/api/weeks/${encodeURIComponent(weekId)}`,
      { method: 'PATCH', body: JSON.stringify(payload) },
      token
    );
  },

  deleteWeek(token: string, weekId: string) {
    return request<PortalData>(`/api/weeks/${encodeURIComponent(weekId)}`, { method: 'DELETE' }, token);
  },

  updateRecord(
    token: string,
    weekId: string,
    studentId: string,
    payload: {
      homework?: HomeworkStatus;
      homeworkNote?: string;
      attendance?: Partial<Record<DayKey, AttendanceStatus>>;
    }
  ) {
    return request<PortalData>(
      `/api/weeks/${encodeURIComponent(weekId)}/records/${encodeURIComponent(studentId)}`,
      { method: 'PATCH', body: JSON.stringify(payload) },
      token
    );
  },

  addGame(
    token: string,
    payload: { title: string; url: string; category?: string; description?: string }
  ) {
    return request<PortalData>(
      '/api/games',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    );
  },

  deleteGame(token: string, id: string) {
    return request<PortalData>(`/api/games/${encodeURIComponent(id)}`, { method: 'DELETE' }, token);
  },

  addLessonPlan(token: string, payload: Omit<LessonPlan, 'id' | 'createdAt'>) {
    return request<PortalData>(
      '/api/lesson-plans',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    );
  },

  updateLessonPlan(token: string, id: string, payload: Omit<LessonPlan, 'id' | 'createdAt'>) {
    return request<PortalData>(
      `/api/lesson-plans/${encodeURIComponent(id)}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      token
    );
  },

  deleteLessonPlan(token: string, id: string) {
    return request<PortalData>(
      `/api/lesson-plans/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      token
    );
  },

  addResource(token: string, payload: Omit<ResourceItem, 'id' | 'createdAt'>) {
    return request<PortalData>(
      '/api/resources',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    );
  },

  deleteResource(token: string, id: string) {
    return request<PortalData>(
      `/api/resources/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      token
    );
  },

  addNote(token: string, payload: Omit<NoteItem, 'id' | 'createdAt'>) {
    return request<PortalData>(
      '/api/notes',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    );
  },

  togglePinNote(token: string, id: string) {
    return request<PortalData>(
      `/api/notes/${encodeURIComponent(id)}/pin`,
      { method: 'PATCH' },
      token
    );
  },

  deleteNote(token: string, id: string) {
    return request<PortalData>(`/api/notes/${encodeURIComponent(id)}`, { method: 'DELETE' }, token);
  },

  async exportBackup(token: string) {
    const res = await fetch('/api/admin/export', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error('Yedek indirilemedi.');
    return res.blob();
  },

  importBackup(token: string, jsonPayload: unknown) {
    return request<PortalData>(
      '/api/admin/import',
      { method: 'POST', body: JSON.stringify(jsonPayload) },
      token
    );
  },
};
