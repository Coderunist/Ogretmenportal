import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import type {
  AttendanceStatus,
  DayKey,
  GameItem,
  HomeworkStatus,
  LessonPlan,
  NoteItem,
  PortalData,
  ResourceItem,
  Student,
  StudentWeekRecord,
  WeekTracking,
} from './src/types.ts';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'portal-data.json');
const AUTH_FILE = path.join(DATA_DIR, 'admin-auth.json');

const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

const VALID_DAYS: DayKey[] = ['pzt', 'sal', 'car', 'per', 'cum'];
const VALID_HOMEWORK: HomeworkStatus[] = ['yapildi', 'eksik', 'yapilmadi', 'bekliyor'];
const VALID_ATTENDANCE: AttendanceStatus[] = ['var', 'yok', 'gec', 'izinli'];
const VALID_RESOURCE_CATS: ResourceItem['category'][] = [
  'Ders Notu',
  'Çalışma Kağıdı',
  'Video',
  'Sunum',
  'Okuma',
  'Diğer',
];
const VALID_NOTE_CATS: NoteItem['category'][] = ['Duyuru', 'Mesaj', 'Sınıf Notu'];

interface StoredAdminAuth {
  username: string;
  salt: string;
  hash: string;
  createdAt: string;
}

interface AuthedRequest extends Request {
  adminUsername?: string;
}

const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function atomicWriteJson(filePath: string, payload: unknown): void {
  ensureDataDir();
  const tmpPath = `${filePath}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(payload, null, 2), 'utf-8');
  fs.renameSync(tmpPath, filePath);
}

function maskSurname(firstName: string, lastName: string): string {
  const cleanFirst = firstName.trim();
  const cleanLast = lastName.trim();
  if (!cleanLast) return cleanFirst;
  const firstLetter = cleanLast.charAt(0).toLocaleUpperCase('tr-TR');
  return `${cleanFirst} ${firstLetter}.***`;
}

function cleanText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function validateSafeUrl(raw: unknown, allowEmpty = false): string | null {
  if (typeof raw !== 'string') return allowEmpty ? '' : null;
  const trimmed = raw.trim();
  if (!trimmed) return allowEmpty ? '' : null;
  if (trimmed.length > 2048) return null;
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withScheme);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

function createInitialData(): PortalData {
  const seedStudents: Array<{ no: string; first: string; last: string }> = [
    { no: '101', first: 'Zeynep', last: 'Kaya' },
    { no: '102', first: 'Emirhan', last: 'Yılmaz' },
    { no: '103', first: 'Elif', last: 'Arslan' },
    { no: '104', first: 'Kerem', last: 'Demir' },
    { no: '105', first: 'Defne', last: 'Şahin' },
    { no: '106', first: 'Yusuf', last: 'Bulut' },
    { no: '107', first: 'Azra', last: 'Çelik' },
    { no: '108', first: 'Arda', last: 'Öztürk' },
    { no: '109', first: 'Ecrin', last: 'Taşdemir' },
    { no: '110', first: 'Mustafa', last: 'Mert' },
  ];

  const students: Student[] = seedStudents.map((s, idx) => ({
    id: `stu-${idx + 1}`,
    studentNo: s.no,
    firstName: s.first,
    lastName: s.last,
    maskedName: maskSurname(s.first, s.last),
  }));

  const week1Hw: HomeworkStatus[] = [
    'yapildi',
    'yapildi',
    'eksik',
    'yapildi',
    'yapildi',
    'yapilmadi',
    'yapildi',
    'eksik',
    'yapildi',
    'yapildi',
  ];
  const week2Hw: HomeworkStatus[] = [
    'yapildi',
    'eksik',
    'yapildi',
    'yapildi',
    'yapildi',
    'yapildi',
    'bekliyor',
    'yapildi',
    'yapildi',
    'eksik',
  ];
  const week3Hw: HomeworkStatus[] = [
    'yapildi',
    'yapildi',
    'yapildi',
    'bekliyor',
    'yapildi',
    'eksik',
    'yapildi',
    'yapildi',
    'bekliyor',
    'yapildi',
  ];

  const buildRecords = (
    hwList: HomeworkStatus[],
    absentMap: Record<number, Partial<Record<DayKey, AttendanceStatus>>>,
    noteMap: Record<number, string>
  ): Record<string, StudentWeekRecord> => {
    const records: Record<string, StudentWeekRecord> = {};
    students.forEach((stu, i) => {
      const overrides = absentMap[i] || {};
      records[stu.id] = {
        studentId: stu.id,
        homework: hwList[i] || 'bekliyor',
        homeworkNote: noteMap[i] || '',
        attendance: {
          pzt: overrides.pzt || 'var',
          sal: overrides.sal || 'var',
          car: overrides.car || 'var',
          per: overrides.per || 'var',
          cum: overrides.cum || 'var',
        },
      };
    });
    return records;
  };

  const weeks: WeekTracking[] = [
    {
      id: 'week-1',
      weekNumber: 1,
      title: '1. Hafta',
      dateRange: '7 – 11 Aralık 2026',
      homeworkTopic: 'Algoritma Akış Şemaları Çalışma Kağıdı',
      records: buildRecords(
        week1Hw,
        {
          2: { car: 'gec' },
          5: { sal: 'yok', car: 'yok' },
          7: { cum: 'izinli' },
        },
        {
          0: 'Özenli çalışma',
          2: 'Son 2 soru eksik',
          5: 'Mazeret bildirildi',
        }
      ),
    },
    {
      id: 'week-2',
      weekNumber: 2,
      title: '2. Hafta',
      dateRange: '14 – 18 Aralık 2026',
      homeworkTopic: 'Blok Kodlama ile Döngüler Uygulaması',
      records: buildRecords(
        week2Hw,
        {
          1: { per: 'gec' },
          3: { pzt: 'izinli' },
          6: { cum: 'yok' },
          9: { sal: 'gec' },
        },
        {
          3: 'Proje erken teslim edildi',
          9: 'Uygulama ekran görüntüsü eklenecek',
        }
      ),
    },
    {
      id: 'week-3',
      weekNumber: 3,
      title: '3. Hafta',
      dateRange: '21 – 25 Aralık 2026',
      homeworkTopic: 'Güvenli İnternet ve Dijital Vatandaşlık Sunumu',
      records: buildRecords(
        week3Hw,
        {
          4: { sal: 'gec' },
          8: { pzt: 'izinli' },
        },
        {
          0: 'Sunum hazır',
          5: 'Kaynakça eklenecek',
        }
      ),
    },
  ];

  const games: GameItem[] = [
    {
      id: 'game-1',
      title: 'Code.org Kodlama Saati',
      url: 'https://studio.code.org/courses',
      category: 'Kodlama',
      description: 'Blok tabanlı algoritma ve problem çözme etkinlikleri.',
      createdAt: '2026-12-10T09:00:00.000Z',
    },
    {
      id: 'game-2',
      title: 'Scratch Etkileşimli Atölye',
      url: 'https://scratch.mit.edu/explore/projects/games',
      category: 'Tasarım',
      description: 'Kendi eğitsel oyun ve animasyonlarınızı geliştirin.',
      createdAt: '2026-12-12T10:30:00.000Z',
    },
    {
      id: 'game-3',
      title: 'Wordwall Türkçe & Mantık',
      url: 'https://wordwall.net/tr/community',
      category: 'Zeka Oyunu',
      description: 'Kelime eşleştirme, hızlı soru-cevap ve mantık oyunları.',
      createdAt: '2026-12-15T14:15:00.000Z',
    },
  ];

  const lessonPlans: LessonPlan[] = [
    {
      id: 'plan-1',
      weekNumber: 2,
      dateRange: '14 – 18 Aralık 2026',
      subject: 'Bilişim Teknolojileri ve Yazılım',
      topic: 'Döngü Yapıları ve Tekrarlanan İşlemler',
      objectives:
        'Bir problemin çözümünde tekrarlanan adımları fark eder; döngü bloklarını kullanarak kısa ve anlaşılır algoritmalar kurar.',
      activities:
        '1. Günlük hayattan döngü örnekleri (10 dk)\n2. Etkileşimli labirent görevi uygulaması (20 dk)\n3. Sınıf içi değerlendirme ve ödev yönergesi (10 dk)',
      notes: 'Uygulama sırasında öğrencilerin en az iki farklı çözüm yolu denemesi teşvik edilecek.',
      attachmentUrl: 'https://studio.code.org/courses',
      createdAt: '2026-12-13T16:00:00.000Z',
    },
    {
      id: 'plan-2',
      weekNumber: 3,
      dateRange: '21 – 25 Aralık 2026',
      subject: 'Bilişim Teknolojileri ve Yazılım',
      topic: 'Dijital Vatandaşlık, Gizlilik ve Güvenli Şifre Oluşturma',
      objectives:
        'Kişisel verilerin korunmasının önemini kavrar; güçlü şifre oluşturma ilkelerini uygular ve dijital ortamda etik kurallara uyar.',
      activities:
        '1. Kısa vaka analizi: Dijital ayak izi nedir? (10 dk)\n2. Güçlü şifre atölyesi ve sınıf tartışması (20 dk)\n3. Haftalık ödev ve sunum hazırlığı (10 dk)',
      notes: 'Öğrenci soyisimlerinin dijital ortamlarda gizlenmesi konusu portal üzerinden örneklendirilecek.',
      attachmentUrl: '',
      createdAt: '2026-12-20T18:30:00.000Z',
    },
  ];

  const resources: ResourceItem[] = [
    {
      id: 'res-1',
      title: 'Algoritma ve Akış Şeması Özet Kılavuzu',
      category: 'Ders Notu',
      description: 'Temel akış şeması sembolleri, karar yapıları ve örnek çözümler.',
      url: 'https://eba.gov.tr',
      createdAt: '2026-12-08T11:00:00.000Z',
    },
    {
      id: 'res-2',
      title: 'Dijital Güvenlik ve Etik Kullanım Çalışma Kağıdı',
      category: 'Çalışma Kağıdı',
      description: '3. hafta konusu için değerlendirme soruları ve örnek olaylar.',
      url: 'https://www.guvenliweb.org.tr',
      createdAt: '2026-12-18T13:20:00.000Z',
    },
    {
      id: 'res-3',
      title: 'Türk Edebiyatı Seçme Okuma Listesi',
      category: 'Okuma',
      description: 'Dönem boyu önerilen hikâye ve roman seçkisi.',
      url: 'https://www.tdk.gov.tr',
      createdAt: '2026-12-19T09:45:00.000Z',
    },
  ];

  const notes: NoteItem[] = [
    {
      id: 'note-1',
      title: 'Ortaokul Sınıf Portalımıza Hoş Geldiniz',
      content:
        'Sevgili ortaokul öğrencilerimiz, haftalık ödev durumunuzu, devamsızlık kayıtlarınızı, ders planlarımızı ve kaynaklarımızı bu portal üzerinden düzenli olarak takip edebilirsiniz. Sol taraftaki Oyun Alanı bölümünden derslerimize uygun eğitsel oyunlara ulaşabilirsiniz.',
      category: 'Duyuru',
      pinned: true,
      createdAt: '2026-12-07T08:00:00.000Z',
    },
    {
      id: 'note-2',
      title: '3. Hafta Sunum Teslim Hatırlatması',
      content:
        'Dijital Vatandaşlık konulu kısa sunumlarınızı Cuma günü ders saatine kadar tamamlamanız gerekmektedir. Eksik ödevleri olan öğrencilerimiz kaynaklar bölümündeki çalışma kağıdından yararlanabilir.',
      category: 'Mesaj',
      pinned: false,
      createdAt: '2026-12-21T08:30:00.000Z',
    },
  ];

  return {
    portalTitle: 'Selcuk KIZIL Ortaokul Portalı',
    academicTerm: '2026–2027 Eğitim Öğretim Yılı · Ortaokul',
    students,
    weeks,
    games,
    lessonPlans,
    resources,
    notes,
    updatedAt: new Date().toISOString(),
  };
}

function loadPortalData(): PortalData {
  ensureDataDir();
  if (!fs.existsSync(DATA_FILE)) {
    const initial = createInitialData();
    atomicWriteJson(DATA_FILE, initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf-8');
    return JSON.parse(raw) as PortalData;
  } catch {
    const initial = createInitialData();
    atomicWriteJson(DATA_FILE, initial);
    return initial;
  }
}

function savePortalData(data: PortalData): void {
  data.updatedAt = new Date().toISOString();
  atomicWriteJson(DATA_FILE, data);
}

function getEnvAdminCredentials(): { username: string; password: string } | null {
  const envUser = process.env.ADMIN_USERNAME?.trim() || '';
  const envPass = process.env.ADMIN_PASSWORD?.trim() || '';
  if (envUser && envPass) {
    return { username: envUser, password: envPass };
  }
  return null;
}

function loadStoredAdminAuth(): StoredAdminAuth | null {
  if (!fs.existsSync(AUTH_FILE)) return null;
  try {
    const raw = fs.readFileSync(AUTH_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as StoredAdminAuth;
    if (parsed.username && parsed.salt && parsed.hash) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function hashPassword(password: string, salt?: string): { salt: string; hash: string } {
  const usedSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, usedSalt, 64).toString('hex');
  return { salt: usedSalt, hash: derived };
}

function safeEqualString(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function verifyAdminCredentials(username: string, password: string): boolean {
  const envCreds = getEnvAdminCredentials();
  if (envCreds) {
    const userOk = safeEqualString(username.trim(), envCreds.username);
    const passOk = safeEqualString(password, envCreds.password);
    return userOk && passOk;
  }
  const stored = loadStoredAdminAuth();
  if (!stored) return false;
  const userOk = safeEqualString(username.trim(), stored.username);
  const candidate = hashPassword(password, stored.salt).hash;
  const hashA = Buffer.from(candidate, 'hex');
  const hashB = Buffer.from(stored.hash, 'hex');
  if (hashA.length !== hashB.length) return false;
  const passOk = crypto.timingSafeEqual(hashA, hashB);
  return userOk && passOk;
}

function signSessionToken(username: string): string {
  const payload = {
    u: username,
    iat: Date.now(),
    exp: Date.now() + 12 * 60 * 60 * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySessionToken(token: string | undefined): { username: string } | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  const bufA = Buffer.from(providedSig, 'utf-8');
  const bufB = Buffer.from(expectedSig, 'utf-8');
  if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as {
      u: string;
      exp: number;
    };
    if (!parsed.u || typeof parsed.exp !== 'number' || Date.now() > parsed.exp) {
      return null;
    }
    return { username: parsed.u };
  } catch {
    return null;
  }
}

function extractBearerToken(req: Request): string | undefined {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return undefined;
  return header.slice(7).trim();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  const verified = verifySessionToken(token);
  if (!verified) {
    res.status(401).json({ error: 'Bu işlem için yönetici girişi gereklidir.' });
    return;
  }
  req.adminUsername = verified.username;
  next();
}

function sanitizePortalForPublic(data: PortalData, isAdmin: boolean): PortalData {
  if (isAdmin) return data;
  return {
    ...data,
    students: data.students.map((s) => ({
      id: s.id,
      studentNo: s.studentNo,
      firstName: s.firstName,
      maskedName: s.maskedName,
    })),
  };
}

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    loginAttempts.set(ip, { count: 1, resetAt: now + 15 * 60 * 1000 });
    return true;
  }
  if (entry.count >= 20) {
    return false;
  }
  entry.count += 1;
  return true;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '512kb' }));

  // Load initial data on boot
  loadPortalData();

  // --- AUTH ROUTES ---
  app.get('/api/auth/status', (req: Request, res: Response) => {
    const envCreds = getEnvAdminCredentials();
    const stored = loadStoredAdminAuth();
    const token = extractBearerToken(req);
    const verified = verifySessionToken(token);
    res.json({
      needsSetup: !envCreds && !stored,
      isEnvConfigured: Boolean(envCreds),
      authenticated: Boolean(verified),
      username: verified?.username || null,
    });
  });

  app.post('/api/auth/setup', (req: Request, res: Response) => {
    const envCreds = getEnvAdminCredentials();
    const stored = loadStoredAdminAuth();
    if (envCreds || stored) {
      res.status(409).json({ error: 'Yönetici hesabı zaten yapılandırılmış.' });
      return;
    }
    const username = cleanText(req.body?.username, 40);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (username.length < 2) {
      res.status(400).json({ error: 'Kullanıcı adı en az 2 karakter olmalıdır.' });
      return;
    }
    if (password.length < 4 || password.length > 128) {
      res.status(400).json({ error: 'Şifre en az 4 karakter olmalıdır.' });
      return;
    }
    const { salt, hash } = hashPassword(password);
    const record: StoredAdminAuth = {
      username,
      salt,
      hash,
      createdAt: new Date().toISOString(),
    };
    atomicWriteJson(AUTH_FILE, record);
    const token = signSessionToken(username);
    res.status(201).json({ token, username });
  });

  app.post('/api/auth/login', (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(ip)) {
      res.status(429).json({ error: 'Çok fazla başarısız deneme. Lütfen biraz sonra tekrar deneyin.' });
      return;
    }
    const envCreds = getEnvAdminCredentials();
    const stored = loadStoredAdminAuth();
    if (!envCreds && !stored) {
      res.status(400).json({ error: 'Önce ilk kurulum yönetici hesabını oluşturun.' });
      return;
    }
    const username = cleanText(req.body?.username, 40);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!verifyAdminCredentials(username, password)) {
      res.status(401).json({ error: 'Kullanıcı adı veya şifre hatalı.' });
      return;
    }
    loginAttempts.delete(ip);
    const activeUser = envCreds ? envCreds.username : stored!.username;
    const token = signSessionToken(activeUser);
    res.json({ token, username: activeUser });
  });

  app.post('/api/auth/change-password', requireAdmin, (req: AuthedRequest, res: Response) => {
    if (getEnvAdminCredentials()) {
      res.status(400).json({
        error: 'Yönetici bilgileri ortam değişkenlerinden (Secrets) tanımlandığı için buradan değiştirilemez.',
      });
      return;
    }
    const currentPassword =
      typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newUsername = cleanText(req.body?.newUsername, 40) || req.adminUsername || 'selcuk';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    if (!verifyAdminCredentials(req.adminUsername || '', currentPassword)) {
      res.status(401).json({ error: 'Mevcut şifre doğrulanamadı.' });
      return;
    }
    if (newPassword.length < 4 || newPassword.length > 128) {
      res.status(400).json({ error: 'Yeni şifre en az 4 karakter olmalıdır.' });
      return;
    }
    const { salt, hash } = hashPassword(newPassword);
    atomicWriteJson(AUTH_FILE, {
      username: newUsername,
      salt,
      hash,
      createdAt: new Date().toISOString(),
    });
    const token = signSessionToken(newUsername);
    res.json({ token, username: newUsername });
  });

  // --- PORTAL READ ---
  app.get('/api/portal', (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    const isAdmin = Boolean(verifySessionToken(token));
    const data = loadPortalData();
    res.json(sanitizePortalForPublic(data, isAdmin));
  });

  // --- STUDENTS (ADMIN ONLY) ---
  app.post('/api/students', requireAdmin, (req: AuthedRequest, res: Response) => {
    const firstName = cleanText(req.body?.firstName, 60);
    const lastName = cleanText(req.body?.lastName, 60);
    const studentNo = cleanText(req.body?.studentNo, 20);
    if (!firstName || !lastName) {
      res.status(400).json({ error: 'Öğrenci adı ve soyadı gereklidir.' });
      return;
    }
    const data = loadPortalData();
    const nextNo =
      studentNo || String(101 + data.students.length + Math.floor(Math.random() * 5));
    const newStudent: Student = {
      id: `stu-${crypto.randomBytes(4).toString('hex')}`,
      studentNo: nextNo,
      firstName,
      lastName,
      maskedName: maskSurname(firstName, lastName),
    };
    data.students.push(newStudent);
    for (const week of data.weeks) {
      week.records[newStudent.id] = {
        studentId: newStudent.id,
        homework: 'bekliyor',
        homeworkNote: '',
        attendance: { pzt: 'var', sal: 'var', car: 'var', per: 'var', cum: 'var' },
      };
    }
    savePortalData(data);
    res.status(201).json(data);
  });

  app.delete('/api/students/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
    const id = String(req.params.id);
    const data = loadPortalData();
    const before = data.students.length;
    data.students = data.students.filter((s) => s.id !== id);
    if (data.students.length === before) {
      res.status(404).json({ error: 'Öğrenci bulunamadı.' });
      return;
    }
    for (const week of data.weeks) {
      delete week.records[id];
    }
    savePortalData(data);
    res.json(data);
  });

  // --- WEEKS & TRACKING (ADMIN ONLY) ---
  app.post('/api/weeks', requireAdmin, (req: AuthedRequest, res: Response) => {
    const data = loadPortalData();
    const maxWeek = data.weeks.reduce((m, w) => Math.max(m, w.weekNumber), 0);
    const weekNumber = Number(req.body?.weekNumber) || maxWeek + 1;
    const title = cleanText(req.body?.title, 60) || `${weekNumber}. Hafta`;
    const dateRange = cleanText(req.body?.dateRange, 80) || 'Tarih belirtilmedi';
    const homeworkTopic = cleanText(req.body?.homeworkTopic, 160) || 'Haftalık Ödev';

    const records: Record<string, StudentWeekRecord> = {};
    for (const stu of data.students) {
      records[stu.id] = {
        studentId: stu.id,
        homework: 'bekliyor',
        homeworkNote: '',
        attendance: { pzt: 'var', sal: 'var', car: 'var', per: 'var', cum: 'var' },
      };
    }
    const newWeek: WeekTracking = {
      id: `week-${crypto.randomBytes(4).toString('hex')}`,
      weekNumber,
      title,
      dateRange,
      homeworkTopic,
      records,
    };
    data.weeks.push(newWeek);
    data.weeks.sort((a, b) => a.weekNumber - b.weekNumber);
    savePortalData(data);
    res.status(201).json({ data, weekId: newWeek.id });
  });

  app.patch('/api/weeks/:weekId', requireAdmin, (req: AuthedRequest, res: Response) => {
    const weekId = String(req.params.weekId);
    const data = loadPortalData();
    const week = data.weeks.find((w) => w.id === weekId);
    if (!week) {
      res.status(404).json({ error: 'Hafta bulunamadı.' });
      return;
    }
    if (typeof req.body?.title === 'string') {
      const t = cleanText(req.body.title, 60);
      if (t) week.title = t;
    }
    if (typeof req.body?.dateRange === 'string') {
      week.dateRange = cleanText(req.body.dateRange, 80);
    }
    if (typeof req.body?.homeworkTopic === 'string') {
      week.homeworkTopic = cleanText(req.body.homeworkTopic, 160);
    }
    savePortalData(data);
    res.json(data);
  });

  app.delete('/api/weeks/:weekId', requireAdmin, (req: AuthedRequest, res: Response) => {
    const weekId = String(req.params.weekId);
    const data = loadPortalData();
    if (data.weeks.length <= 1) {
      res.status(400).json({ error: 'En az bir takip haftası kalmalıdır.' });
      return;
    }
    data.weeks = data.weeks.filter((w) => w.id !== weekId);
    savePortalData(data);
    res.json(data);
  });

  app.patch(
    '/api/weeks/:weekId/records/:studentId',
    requireAdmin,
    (req: AuthedRequest, res: Response) => {
      const weekId = String(req.params.weekId);
      const studentId = String(req.params.studentId);
      const data = loadPortalData();
      const week = data.weeks.find((w) => w.id === weekId);
      if (!week) {
        res.status(404).json({ error: 'Hafta bulunamadı.' });
        return;
      }
      if (!data.students.some((s) => s.id === studentId)) {
        res.status(404).json({ error: 'Öğrenci bulunamadı.' });
        return;
      }
      const existing = week.records[studentId] || {
        studentId,
        homework: 'bekliyor' as HomeworkStatus,
        homeworkNote: '',
        attendance: { pzt: 'var', sal: 'var', car: 'var', per: 'var', cum: 'var' } as Record<
          DayKey,
          AttendanceStatus
        >,
      };

      if (typeof req.body?.homework === 'string') {
        if (!VALID_HOMEWORK.includes(req.body.homework as HomeworkStatus)) {
          res.status(400).json({ error: 'Geçersiz ödev durumu.' });
          return;
        }
        existing.homework = req.body.homework as HomeworkStatus;
      }

      if (typeof req.body?.homeworkNote === 'string') {
        existing.homeworkNote = cleanText(req.body.homeworkNote, 180);
      }

      if (req.body?.attendance && typeof req.body.attendance === 'object') {
        for (const day of VALID_DAYS) {
          const val = req.body.attendance[day];
          if (typeof val === 'string') {
            if (!VALID_ATTENDANCE.includes(val as AttendanceStatus)) {
              res.status(400).json({ error: 'Geçersiz devamsızlık durumu.' });
              return;
            }
            existing.attendance[day] = val as AttendanceStatus;
          }
        }
      }

      week.records[studentId] = existing;
      savePortalData(data);
      res.json(data);
    }
  );

  // --- GAMES (ADMIN ONLY) ---
  app.post('/api/games', requireAdmin, (req: AuthedRequest, res: Response) => {
    const title = cleanText(req.body?.title, 80);
    const safeUrl = validateSafeUrl(req.body?.url, false);
    const category = cleanText(req.body?.category, 40) || 'Eğitsel Oyun';
    const description = cleanText(req.body?.description, 180);
    if (!title) {
      res.status(400).json({ error: 'Oyun adı gereklidir.' });
      return;
    }
    if (!safeUrl) {
      res.status(400).json({ error: 'Geçerli bir oyun bağlantısı (http/https) girin.' });
      return;
    }
    const data = loadPortalData();
    const newGame: GameItem = {
      id: `game-${crypto.randomBytes(4).toString('hex')}`,
      title,
      url: safeUrl,
      category,
      description,
      createdAt: new Date().toISOString(),
    };
    data.games.unshift(newGame);
    savePortalData(data);
    res.status(201).json(data);
  });

  app.delete('/api/games/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
    const id = String(req.params.id);
    const data = loadPortalData();
    data.games = data.games.filter((g) => g.id !== id);
    savePortalData(data);
    res.json(data);
  });

  // --- LESSON PLANS (ADMIN ONLY) ---
  app.post('/api/lesson-plans', requireAdmin, (req: AuthedRequest, res: Response) => {
    const weekNumber = Math.max(1, Math.min(52, Number(req.body?.weekNumber) || 1));
    const dateRange = cleanText(req.body?.dateRange, 80);
    const subject = cleanText(req.body?.subject, 100) || 'Ders Planı';
    const topic = cleanText(req.body?.topic, 160);
    const objectives = cleanText(req.body?.objectives, 1500);
    const activities = cleanText(req.body?.activities, 3000);
    const notes = cleanText(req.body?.notes, 1500);
    const attachmentUrl = validateSafeUrl(req.body?.attachmentUrl, true);
    if (!topic) {
      res.status(400).json({ error: 'Ders konusu gereklidir.' });
      return;
    }
    if (attachmentUrl === null) {
      res.status(400).json({ error: 'Ek bağlantı geçerli bir http/https adresi olmalıdır.' });
      return;
    }
    const data = loadPortalData();
    const plan: LessonPlan = {
      id: `plan-${crypto.randomBytes(4).toString('hex')}`,
      weekNumber,
      dateRange,
      subject,
      topic,
      objectives,
      activities,
      notes,
      attachmentUrl,
      createdAt: new Date().toISOString(),
    };
    data.lessonPlans.push(plan);
    data.lessonPlans.sort((a, b) => b.weekNumber - a.weekNumber);
    savePortalData(data);
    res.status(201).json(data);
  });

  app.put('/api/lesson-plans/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
    const id = String(req.params.id);
    const data = loadPortalData();
    const plan = data.lessonPlans.find((p) => p.id === id);
    if (!plan) {
      res.status(404).json({ error: 'Ders planı bulunamadı.' });
      return;
    }
    const attachmentUrl = validateSafeUrl(req.body?.attachmentUrl, true);
    if (attachmentUrl === null) {
      res.status(400).json({ error: 'Ek bağlantı geçerli bir http/https adresi olmalıdır.' });
      return;
    }
    plan.weekNumber = Math.max(1, Math.min(52, Number(req.body?.weekNumber) || plan.weekNumber));
    plan.dateRange = cleanText(req.body?.dateRange, 80);
    plan.subject = cleanText(req.body?.subject, 100) || plan.subject;
    plan.topic = cleanText(req.body?.topic, 160) || plan.topic;
    plan.objectives = cleanText(req.body?.objectives, 1500);
    plan.activities = cleanText(req.body?.activities, 3000);
    plan.notes = cleanText(req.body?.notes, 1500);
    plan.attachmentUrl = attachmentUrl;
    data.lessonPlans.sort((a, b) => b.weekNumber - a.weekNumber);
    savePortalData(data);
    res.json(data);
  });

  app.delete('/api/lesson-plans/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
    const id = String(req.params.id);
    const data = loadPortalData();
    data.lessonPlans = data.lessonPlans.filter((p) => p.id !== id);
    savePortalData(data);
    res.json(data);
  });

  // --- RESOURCES (ADMIN ONLY) ---
  app.post('/api/resources', requireAdmin, (req: AuthedRequest, res: Response) => {
    const title = cleanText(req.body?.title, 120);
    const rawCat = cleanText(req.body?.category, 40) as ResourceItem['category'];
    const category = VALID_RESOURCE_CATS.includes(rawCat) ? rawCat : 'Diğer';
    const description = cleanText(req.body?.description, 500);
    const safeUrl = validateSafeUrl(req.body?.url, true);
    if (!title) {
      res.status(400).json({ error: 'Kaynak başlığı gereklidir.' });
      return;
    }
    if (safeUrl === null) {
      res.status(400).json({ error: 'Kaynak bağlantısı geçerli bir http/https adresi olmalıdır.' });
      return;
    }
    const data = loadPortalData();
    const item: ResourceItem = {
      id: `res-${crypto.randomBytes(4).toString('hex')}`,
      title,
      category,
      description,
      url: safeUrl,
      createdAt: new Date().toISOString(),
    };
    data.resources.unshift(item);
    savePortalData(data);
    res.status(201).json(data);
  });

  app.delete('/api/resources/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
    const id = String(req.params.id);
    const data = loadPortalData();
    data.resources = data.resources.filter((r) => r.id !== id);
    savePortalData(data);
    res.json(data);
  });

  // --- NOTES & ANNOUNCEMENTS (ADMIN ONLY) ---
  app.post('/api/notes', requireAdmin, (req: AuthedRequest, res: Response) => {
    const title = cleanText(req.body?.title, 120);
    const content = cleanText(req.body?.content, 2500);
    const rawCat = cleanText(req.body?.category, 40) as NoteItem['category'];
    const category = VALID_NOTE_CATS.includes(rawCat) ? rawCat : 'Mesaj';
    const pinned = Boolean(req.body?.pinned);
    if (!title || !content) {
      res.status(400).json({ error: 'Başlık ve içerik gereklidir.' });
      return;
    }
    const data = loadPortalData();
    const note: NoteItem = {
      id: `note-${crypto.randomBytes(4).toString('hex')}`,
      title,
      content,
      category,
      pinned,
      createdAt: new Date().toISOString(),
    };
    data.notes.unshift(note);
    savePortalData(data);
    res.status(201).json(data);
  });

  app.patch('/api/notes/:id/pin', requireAdmin, (req: AuthedRequest, res: Response) => {
    const id = String(req.params.id);
    const data = loadPortalData();
    const note = data.notes.find((n) => n.id === id);
    if (!note) {
      res.status(404).json({ error: 'Not bulunamadı.' });
      return;
    }
    note.pinned = !note.pinned;
    savePortalData(data);
    res.json(data);
  });

  app.delete('/api/notes/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
    const id = String(req.params.id);
    const data = loadPortalData();
    data.notes = data.notes.filter((n) => n.id !== id);
    savePortalData(data);
    res.json(data);
  });

  // --- BACKUP EXPORT / IMPORT (ADMIN ONLY) ---
  app.get('/api/admin/export', requireAdmin, (_req: AuthedRequest, res: Response) => {
    const data = loadPortalData();
    res.setHeader('Content-Disposition', 'attachment; filename="selcuk-kizil-ortaokul-portal-yedek.json"');
    res.json(data);
  });

  app.post('/api/admin/import', requireAdmin, (req: AuthedRequest, res: Response) => {
    const body = req.body;
    if (
      !body ||
      !Array.isArray(body.students) ||
      !Array.isArray(body.weeks) ||
      !Array.isArray(body.games) ||
      !Array.isArray(body.lessonPlans) ||
      !Array.isArray(body.resources) ||
      !Array.isArray(body.notes)
    ) {
      res.status(400).json({ error: 'Geçersiz yedek dosya biçimi.' });
      return;
    }
    const sanitizedStudents: Student[] = body.students.slice(0, 100).map((s: Student) => {
      const fn = cleanText(s.firstName, 60) || 'Öğrenci';
      const ln = cleanText(s.lastName, 60);
      return {
        id: cleanText(s.id, 40) || `stu-${crypto.randomBytes(4).toString('hex')}`,
        studentNo: cleanText(s.studentNo, 20) || '100',
        firstName: fn,
        lastName: ln,
        maskedName: ln ? maskSurname(fn, ln) : cleanText(s.maskedName, 70) || fn,
      };
    });
    const sanitizedGames: GameItem[] = body.games
      .slice(0, 100)
      .map((g: GameItem) => {
        const url = validateSafeUrl(g.url, false);
        if (!url) return null;
        return {
          id: cleanText(g.id, 40) || `game-${crypto.randomBytes(4).toString('hex')}`,
          title: cleanText(g.title, 80) || 'Oyun',
          url,
          category: cleanText(g.category, 40) || 'Eğitsel Oyun',
          description: cleanText(g.description, 180),
          createdAt: cleanText(g.createdAt, 40) || new Date().toISOString(),
        };
      })
      .filter(Boolean) as GameItem[];

    const sanitizedPlans: LessonPlan[] = body.lessonPlans.slice(0, 100).map((p: LessonPlan) => ({
      id: cleanText(p.id, 40) || `plan-${crypto.randomBytes(4).toString('hex')}`,
      weekNumber: Math.max(1, Math.min(52, Number(p.weekNumber) || 1)),
      dateRange: cleanText(p.dateRange, 80),
      subject: cleanText(p.subject, 100) || 'Ders Planı',
      topic: cleanText(p.topic, 160) || 'Ders Konusu',
      objectives: cleanText(p.objectives, 1500),
      activities: cleanText(p.activities, 3000),
      notes: cleanText(p.notes, 1500),
      attachmentUrl: validateSafeUrl(p.attachmentUrl, true) || '',
      createdAt: cleanText(p.createdAt, 40) || new Date().toISOString(),
    }));

    const sanitizedResources: ResourceItem[] = body.resources
      .slice(0, 200)
      .map((r: ResourceItem) => ({
        id: cleanText(r.id, 40) || `res-${crypto.randomBytes(4).toString('hex')}`,
        title: cleanText(r.title, 120) || 'Kaynak',
        category: VALID_RESOURCE_CATS.includes(r.category) ? r.category : 'Diğer',
        description: cleanText(r.description, 500),
        url: validateSafeUrl(r.url, true) || '',
        createdAt: cleanText(r.createdAt, 40) || new Date().toISOString(),
      }));

    const sanitizedNotes: NoteItem[] = body.notes.slice(0, 200).map((n: NoteItem) => ({
      id: cleanText(n.id, 40) || `note-${crypto.randomBytes(4).toString('hex')}`,
      title: cleanText(n.title, 120) || 'Duyuru',
      content: cleanText(n.content, 2500),
      category: VALID_NOTE_CATS.includes(n.category) ? n.category : 'Mesaj',
      pinned: Boolean(n.pinned),
      createdAt: cleanText(n.createdAt, 40) || new Date().toISOString(),
    }));

    const current = loadPortalData();
    const nextData: PortalData = {
      portalTitle: cleanText(body.portalTitle, 100) || current.portalTitle,
      academicTerm: cleanText(body.academicTerm, 100) || current.academicTerm,
      students: sanitizedStudents,
      weeks: body.weeks.slice(0, 52),
      games: sanitizedGames,
      lessonPlans: sanitizedPlans,
      resources: sanitizedResources,
      notes: sanitizedNotes,
      updatedAt: new Date().toISOString(),
    };
    savePortalData(nextData);
    res.json(nextData);
  });

  // --- VITE / STATIC SERVING ---
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Portal server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
