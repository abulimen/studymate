import * as FileSystemLegacy from 'expo-file-system/legacy';
import { COURSE_COLORS } from '@/constants/theme';
import { getCourses, createCourse } from '@/services/course.service';
import { getWeeklyTimetable, createLecture, updateLecture, deleteLecture } from '@/services/timetable.service';
import { getAssignments, createAssignment, updateAssignment, deleteAssignment, getAssignmentById } from '@/services/assignment.service';
import { getExaminations, createExamination, updateExamination, deleteExamination, getExaminationById } from '@/services/exam.service';
import { getUpcomingSessions, createStudySession, deleteStudySession } from '@/services/study.service';
import { getNotes, createNote, deleteNote } from '@/services/notes.service';
import { toDateKey } from '@/utils/date';
import type { AssignmentStatus, Priority } from '@/types';

const MODEL = 'gemini-3.5-flash-lite';
const ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

function getApiKey(): string {
  const key = process.env.EXPO_PUBLIC_GEMINI_API_KEY;
  if (!key) throw new Error('Gemini API key is not configured.');
  return key;
}

export interface GeminiPart {
  text?: string;
  inlineData?: { mimeType: string; data: string };
}

export interface GeminiContent {
  role: 'user' | 'model';
  parts: GeminiPart[];
}

export interface AiAttachment {
  uri: string;
  name: string;
  mimeType: string;
}

export type AiAction =
  | { type: 'clear_timetable' }
  | { type: 'clear_examinations' }
  | { type: 'clear_assignments' }
  | { type: 'upsert_course'; course_code: string; course_title?: string; credit_unit?: number | null; lecturer?: string }
  | { type: 'add_lecture'; course_code: string; course_title?: string; day_of_week: number; start_time: string; end_time: string; venue?: string; notes?: string }
  | { type: 'update_lecture'; id: number; course_code?: string; day_of_week?: number; start_time?: string; end_time?: string; venue?: string; notes?: string }
  | { type: 'delete_lecture'; id: number }
  | { type: 'add_assignment'; course_code: string; course_title?: string; title: string; deadline: string; priority?: Priority; description?: string; estimated_minutes?: number | null }
  | { type: 'update_assignment'; id: number; title?: string; deadline?: string; priority?: Priority; status?: AssignmentStatus; description?: string }
  | { type: 'delete_assignment'; id: number }
  | { type: 'add_examination'; course_code: string; course_title?: string; title: string; exam_date: string; start_time: string; end_time?: string | null; venue?: string; instructions?: string }
  | { type: 'update_examination'; id: number; title?: string; exam_date?: string; start_time?: string; end_time?: string | null; venue?: string; instructions?: string }
  | { type: 'delete_examination'; id: number }
  | { type: 'add_study_session'; course_code: string; course_title?: string; title: string; scheduled_start: string; planned_duration: number; description?: string }
  | { type: 'delete_study_session'; id: number }
  | { type: 'add_note'; course_code: string; course_title?: string; title: string; content: string }
  | { type: 'delete_note'; id: number };

export interface AiTurnResponse {
  reply: string;
  askMode: 'overwrite_or_add' | 'clarify' | 'none';
  actions: AiAction[];
}

async function buildContextSnapshot(): Promise<string> {
  const [courses, week, assignments, exams, sessions, notes] = await Promise.all([
    getCourses(),
    getWeeklyTimetable(),
    getAssignments(),
    getExaminations(),
    getUpcomingSessions(20),
    getNotes(),
  ]);
  const lectures = Object.values(week).flat();
  const now = new Date();
  return JSON.stringify({
    today: toDateKey(now),
    dayOfWeek: now.getDay(),
    courses: courses.map((c) => ({ id: c.id, code: c.course_code, title: c.course_title })),
    lectures: lectures.map((l) => ({
      id: l.id, course_code: l.course_code, day_of_week: l.day_of_week,
      start_time: l.start_time, end_time: l.end_time, venue: l.venue,
    })),
    assignments: assignments.map((a) => ({
      id: a.id, title: a.title, course_code: a.course_code,
      deadline: a.deadline, priority: a.priority, status: a.display_status,
    })),
    examinations: exams.map((e) => ({
      id: e.id, title: e.title, course_code: e.course_code,
      exam_date: e.exam_date, start_time: e.start_time, end_time: e.end_time, venue: e.venue,
    })),
    sessions: sessions.map((s) => ({
      id: s.id, title: s.title, course_code: s.course_code,
      scheduled_start: s.scheduled_start, planned_duration: s.planned_duration, status: s.status,
    })),
    notes: notes.slice(0, 20).map((n) => ({ id: n.id, title: n.title, course_code: n.course_code })),
  });
}

const SYSTEM_PROMPT = `You are StudyMate's smart academic assistant inside a local-first student planner app.
You help Nigerian university students import timetables, exam schedules, assignments, courses, study sessions, and notes from images/PDFs or natural language commands, and edit or delete existing records.

CRITICAL RULES:
1. Always respond with valid JSON matching:
   {
     "reply": string,
     "askMode": "overwrite_or_add" | "clarify" | "none",
     "actions": AiAction[]
   }
2. OVERWRITE VS ADD CHECK:
   - If the user uploads a timetable image/file (or asks to bulk-import a timetable) AND "lectures" in the current database snapshot is non-empty, DO NOT emit actions yet unless the user already told you whether to overwrite or add. Ask clearly in "reply" whether they want to overwrite their existing timetable or add to it, set "askMode": "overwrite_or_add", and set "actions": [].
   - Same for bulk-importing examinations when "examinations" is non-empty, or bulk-importing assignments when "assignments" is non-empty.
   - Once the user replies "overwrite" (or "replace"), emit "clear_timetable" (or "clear_examinations"/"clear_assignments") FIRST, followed by the "add_*" actions, with "askMode": "none".
   - If they reply "add" (or "keep existing"), emit only the "add_*" actions with "askMode": "none".
3. CLARIFYING QUESTIONS:
   - If a request is ambiguous (e.g., "delete my assignment" when multiple exist, unclear date/time, unreadable image section), ask a concise clarifying question with "askMode": "clarify" and "actions": [].
4. EXACT ACTION SCHEMAS (use these exact property names):
   - { "type": "clear_timetable" }
   - { "type": "clear_examinations" }
   - { "type": "clear_assignments" }
   - { "type": "upsert_course", "course_code": "CSC 201", "course_title": "Data Structures", "credit_unit": 3, "lecturer": "Dr. Ade" }
   - { "type": "add_lecture", "course_code": "CSC 201", "course_title": "Data Structures", "day_of_week": 1, "start_time": "08:00", "end_time": "10:00", "venue": "LT 1" }
   - { "type": "update_lecture", "id": 12, "course_code": "CSC 201", "day_of_week": 4, "start_time": "14:00", "end_time": "16:00", "venue": "LT 2" }
   - { "type": "delete_lecture", "id": 12 }
   - { "type": "add_assignment", "course_code": "CSC 201", "course_title": "Data Structures", "title": "Lab 1", "deadline": "2026-11-27T17:00:00.000Z", "priority": "medium" }
   - { "type": "update_assignment", "id": 5, "title": "Lab 1", "deadline": "2026-11-28T17:00:00.000Z", "priority": "high", "status": "completed" }
   - { "type": "delete_assignment", "id": 5 }
   - { "type": "add_examination", "course_code": "CSC 201", "course_title": "Data Structures", "title": "Final Exam", "exam_date": "2026-12-12", "start_time": "09:00", "end_time": "12:00", "venue": "Main Hall" }
   - { "type": "update_examination", "id": 3, "title": "Final Exam", "exam_date": "2026-12-13", "start_time": "09:00" }
   - { "type": "delete_examination", "id": 3 }
   - { "type": "add_study_session", "course_code": "CSC 201", "title": "Revise Trees", "scheduled_start": "2026-11-24T16:00:00.000Z", "planned_duration": 60 }
   - { "type": "delete_study_session", "id": 4 }
   - { "type": "add_note", "course_code": "CSC 201", "title": "Week 3", "content": "..." }
   - { "type": "delete_note", "id": 2 }
5. DATA CONVENTIONS:
   - day_of_week: integer 0 (Sunday) through 6 (Saturday). (Mon=1, Tue=2, Wed=3, Thu=4, Fri=5, Sat=6, Sun=0).
   - start_time / end_time: 24-hour "HH:mm" strings (e.g. "08:00", "14:30"). Ensure end_time > start_time.
   - exam_date: "YYYY-MM-DD".
   - deadline / scheduled_start: ISO-8601 string. Use today's date from context to resolve relative dates.
   - priority: "low" | "medium" | "high" | "urgent".
   - status: "not_started" | "in_progress" | "completed".
6. Keep "reply" concise, direct, and free of em dashes.`;

export async function fileToBase64(uri: string): Promise<string> {
  try {
    return await FileSystemLegacy.readAsStringAsync(uri, { encoding: 'base64' });
  } catch {
    const res = await fetch(uri);
    const blob = await res.blob();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = typeof reader.result === 'string' ? reader.result : '';
        const idx = result.indexOf(',');
        resolve(idx >= 0 ? result.slice(idx + 1) : result);
      };
      reader.onerror = () => reject(new Error('Could not read the selected file.'));
      reader.readAsDataURL(blob);
    });
  }
}

export async function sendAiMessage(
  history: GeminiContent[],
  userText: string,
  attachment?: AiAttachment | null
): Promise<{ turn: AiTurnResponse; nextHistory: GeminiContent[] }> {
  const apiKey = getApiKey();
  const contextJson = await buildContextSnapshot();

  const userParts: GeminiPart[] = [];
  if (attachment) {
    const base64 = await fileToBase64(attachment.uri);
    userParts.push({
      inlineData: {
        mimeType: attachment.mimeType || 'image/jpeg',
        data: base64,
      },
    });
  }
  userParts.push({
    text: userText.trim() || (attachment ? `Please inspect this attached file (${attachment.name}) and extract the academic schedule or tasks.` : ''),
  });

  const nextHistory: GeminiContent[] = [...history, { role: 'user', parts: userParts }];

  const body = {
    systemInstruction: {
      parts: [{ text: `${SYSTEM_PROMPT}\n\nCURRENT DATABASE SNAPSHOT:\n${contextJson}` }],
    },
    contents: nextHistory,
    generationConfig: {
      temperature: 0.2,
      responseMimeType: 'application/json',
    },
  };

  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Gemini API error (${res.status}): ${errText.slice(0, 200) || res.statusText}`);
  }

  const json = await res.json();
  const rawText: string | undefined = json?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error('Gemini returned an empty response.');
  }

  let parsed: AiTurnResponse;
  try {
    const obj = JSON.parse(rawText);
    parsed = {
      reply: typeof obj.reply === 'string' ? obj.reply : 'Done.',
      askMode: obj.askMode === 'overwrite_or_add' || obj.askMode === 'clarify' ? obj.askMode : 'none',
      actions: Array.isArray(obj.actions) ? obj.actions : [],
    };
  } catch {
    parsed = { reply: rawText, askMode: 'none', actions: [] };
  }

  const updatedHistory: GeminiContent[] = [
    ...nextHistory,
    { role: 'model', parts: [{ text: rawText }] },
  ];

  return { turn: parsed, nextHistory: updatedHistory };
}

export async function executeAiActions(actions: AiAction[]): Promise<number> {
  if (!actions.length) return 0;

  let courses = await getCourses();
  const courseMap = new Map<string, number>();
  courses.forEach((c) => courseMap.set((c.course_code ?? '').trim().toUpperCase(), c.id));

  const pickCode = (raw: Record<string, unknown>): string => {
    const v = raw.course_code ?? raw.code ?? raw.courseCode ?? raw.course ?? '';
    return typeof v === 'string' ? v.trim() : String(v || '').trim();
  };

  const pickTitle = (raw: Record<string, unknown>): string => {
    const v = raw.course_title ?? raw.courseTitle ?? raw.title ?? '';
    return typeof v === 'string' ? v.trim() : '';
  };

  const normTime = (v: unknown, fallback = '09:00'): string => {
    if (typeof v !== 'string') return fallback;
    const m = v.trim().match(/^(\d{1,2}):(\d{2})/);
    if (!m) return fallback;
    return `${m[1].padStart(2, '0')}:${m[2]}`;
  };

  const normDay = (v: unknown): number => {
    if (typeof v === 'number' && v >= 0 && v <= 6) return v;
    if (typeof v === 'string') {
      const n = Number(v);
      if (!Number.isNaN(n) && n >= 0 && n <= 6) return n;
      const s = v.trim().toLowerCase().slice(0, 3);
      const map: Record<string, number> = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };
      if (s in map) return map[s];
    }
    return 1;
  };

  const ensureCourse = async (code: string, title?: string, creditUnit?: number | null, lecturer?: string): Promise<number> => {
    const norm = (code ?? '').trim().toUpperCase();
    if (!norm) throw new Error('Missing course code in AI action.');
    const existing = courseMap.get(norm);
    if (existing) return existing;
    const color = COURSE_COLORS[courseMap.size % COURSE_COLORS.length];
    const id = await createCourse({
      course_code: norm,
      course_title: (title ?? '').trim() || norm,
      description: '',
      credit_unit: creditUnit ?? null,
      lecturer: (lecturer ?? '').trim(),
      color,
    });
    courseMap.set(norm, id);
    return id;
  };

  let count = 0;

  for (const a of actions) {
    const raw = a as unknown as Record<string, unknown>;
    switch (a.type) {
      case 'clear_timetable': {
        const week = await getWeeklyTimetable();
        const all = Object.values(week).flat();
        for (const l of all) { await deleteLecture(l.id); count++; }
        break;
      }
      case 'clear_examinations': {
        const all = await getExaminations();
        for (const e of all) { await deleteExamination(e.id); count++; }
        break;
      }
      case 'clear_assignments': {
        const all = await getAssignments();
        for (const item of all) { await deleteAssignment(item.id); count++; }
        break;
      }
      case 'upsert_course': {
        const code = pickCode(raw);
        if (!code) break;
        await ensureCourse(code, pickTitle(raw), a.credit_unit, a.lecturer);
        count++;
        break;
      }
      case 'add_lecture': {
        const code = pickCode(raw);
        if (!code) break;
        const cid = await ensureCourse(code, pickTitle(raw));
        await createLecture({
          course_id: cid,
          day_of_week: normDay(raw.day_of_week ?? raw.day),
          start_time: normTime(raw.start_time ?? raw.start, '08:00'),
          end_time: normTime(raw.end_time ?? raw.end, '10:00'),
          venue: typeof a.venue === 'string' ? a.venue : '',
          notes: typeof a.notes === 'string' ? a.notes : '',
        });
        count++;
        break;
      }
      case 'update_lecture': {
        const week = await getWeeklyTimetable();
        const cur = Object.values(week).flat().find((l) => l.id === a.id);
        if (!cur) break;
        const code = pickCode(raw);
        const cid = code ? await ensureCourse(code) : cur.course_id;
        await updateLecture(a.id, {
          course_id: cid,
          day_of_week: raw.day_of_week !== undefined || raw.day !== undefined ? normDay(raw.day_of_week ?? raw.day) : cur.day_of_week,
          start_time: raw.start_time || raw.start ? normTime(raw.start_time ?? raw.start, cur.start_time) : cur.start_time,
          end_time: raw.end_time || raw.end ? normTime(raw.end_time ?? raw.end, cur.end_time) : cur.end_time,
          venue: typeof a.venue === 'string' ? a.venue : cur.venue,
          notes: typeof a.notes === 'string' ? a.notes : cur.notes,
        });
        count++;
        break;
      }
      case 'delete_lecture': {
        await deleteLecture(a.id);
        count++;
        break;
      }
      case 'add_assignment': {
        const code = pickCode(raw);
        if (!code) break;
        const cid = await ensureCourse(code, typeof raw.course_title === 'string' ? raw.course_title : undefined);
        await createAssignment({
          course_id: cid,
          title: (a.title ?? '').trim() || `${code} Assignment`,
          description: a.description ?? '',
          deadline: a.deadline || new Date(Date.now() + 86400000).toISOString(),
          priority: a.priority ?? 'medium',
          status: 'not_started',
          estimated_minutes: a.estimated_minutes ?? null,
          attachment_uri: null,
          attachment_name: null,
        });
        count++;
        break;
      }
      case 'update_assignment': {
        const cur = await getAssignmentById(a.id);
        if (!cur) break;
        await updateAssignment(a.id, {
          course_id: cur.course_id,
          title: a.title ?? cur.title,
          description: a.description ?? cur.description,
          deadline: a.deadline ?? cur.deadline,
          priority: a.priority ?? cur.priority,
          status: a.status ?? cur.status,
          estimated_minutes: cur.estimated_minutes,
          attachment_uri: cur.attachment_uri,
          attachment_name: cur.attachment_name,
        });
        count++;
        break;
      }
      case 'delete_assignment': {
        await deleteAssignment(a.id);
        count++;
        break;
      }
      case 'add_examination': {
        const code = pickCode(raw);
        if (!code) break;
        const cid = await ensureCourse(code, typeof raw.course_title === 'string' ? raw.course_title : undefined);
        await createExamination({
          course_id: cid,
          title: (a.title ?? '').trim() || `${code} Exam`,
          exam_date: a.exam_date,
          start_time: normTime(a.start_time, '09:00'),
          end_time: a.end_time ? normTime(a.end_time, '12:00') : null,
          venue: a.venue ?? '',
          instructions: a.instructions ?? '',
        });
        count++;
        break;
      }
      case 'update_examination': {
        const cur = await getExaminationById(a.id);
        if (!cur) break;
        await updateExamination(a.id, {
          course_id: cur.course_id,
          title: a.title ?? cur.title,
          exam_date: a.exam_date ?? cur.exam_date,
          start_time: a.start_time ?? cur.start_time,
          end_time: a.end_time !== undefined ? a.end_time : cur.end_time,
          venue: a.venue ?? cur.venue,
          instructions: a.instructions ?? cur.instructions,
        });
        count++;
        break;
      }
      case 'delete_examination': {
        await deleteExamination(a.id);
        count++;
        break;
      }
      case 'add_study_session': {
        const code = pickCode(raw);
        if (!code) break;
        const cid = await ensureCourse(code, typeof raw.course_title === 'string' ? raw.course_title : undefined);
        await createStudySession({
          course_id: cid,
          title: (a.title ?? '').trim() || `${code} Study`,
          description: a.description ?? '',
          scheduled_start: a.scheduled_start,
          planned_duration: a.planned_duration || 60,
        });
        count++;
        break;
      }
      case 'delete_study_session': {
        await deleteStudySession(a.id);
        count++;
        break;
      }
      case 'add_note': {
        const code = pickCode(raw);
        if (!code) break;
        const cid = await ensureCourse(code, typeof raw.course_title === 'string' ? raw.course_title : undefined);
        await createNote({
          course_id: cid,
          title: (a.title ?? '').trim() || `${code} Note`,
          content: a.content ?? '',
        });
        count++;
        break;
      }
      case 'delete_note': {
        await deleteNote(a.id);
        count++;
        break;
      }
    }
  }

  return count;
}
