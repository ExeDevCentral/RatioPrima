import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { WORLDS } from '../data/curriculum';
import type { Lesson, World } from '../data/types';
import {
  coursePackToWorlds,
  exportCoursePackJson,
  importCoursePackJson,
  validateCoursePack,
  type CoursePack,
  type CourseUnit
} from '../data/coursePackSchema';
import { getBuiltInCoursePacks, UNR_COURSE_ID } from '../data/coursePresets';

const STORAGE_CUSTOM_COURSES_KEY = 'ratioprima_custom_courses_v1';
const STORAGE_ACTIVE_COURSE_KEY = 'ratioprima_active_course_id_v1';

interface CourseContextValue {
  courses: CoursePack[];
  customCourses: CoursePack[];
  activeCourse: CoursePack;
  activeCourseId: string;
  isDefaultUnr: boolean;
  activeWorlds: World[];
  activeLessons: Lesson[];
  setActiveCourseId: (courseId: string) => void;
  saveCustomCourse: (pack: CoursePack) => { ok: true; pack: CoursePack } | { ok: false; error: string };
  deleteCustomCourse: (courseId: string) => void;
  importCourseFromJson: (rawJson: string) => { ok: true; pack: CoursePack } | { ok: false; error: string };
  exportCourseToJson: (courseId: string) => string | null;
  getUnitForLesson: (lessonId: string) => CourseUnit | undefined;
}

const CourseContext = createContext<CourseContextValue | null>(null);

function loadStoredCustomCourses(): CoursePack[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_CUSTOM_COURSES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const valid: CoursePack[] = [];
    for (const item of parsed) {
      const check = validateCoursePack(item);
      if (check.ok) valid.push({ ...check.pack, builtIn: false });
    }
    return valid;
  } catch {
    return [];
  }
}

function loadStoredActiveCourseId(): string {
  if (typeof window === 'undefined') return UNR_COURSE_ID;
  try {
    return window.localStorage.getItem(STORAGE_ACTIVE_COURSE_KEY) || UNR_COURSE_ID;
  } catch {
    return UNR_COURSE_ID;
  }
}

export function CourseProvider({ children }: { children: React.ReactNode }) {
  const builtInCourses = useMemo(() => getBuiltInCoursePacks(), []);
  const [customCourses, setCustomCourses] = useState<CoursePack[]>(() => loadStoredCustomCourses());
  const [activeCourseId, setActiveCourseIdState] = useState<string>(() => loadStoredActiveCourseId());

  const courses = useMemo(() => [...builtInCourses, ...customCourses], [builtInCourses, customCourses]);

  const activeCourse = useMemo(() => {
    return courses.find((c) => c.id === activeCourseId) ?? builtInCourses[0];
  }, [courses, activeCourseId, builtInCourses]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(STORAGE_CUSTOM_COURSES_KEY, JSON.stringify(customCourses));
    } catch {
      // ignore storage quota errors
    }
  }, [customCourses]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(STORAGE_ACTIVE_COURSE_KEY, activeCourse.id);
    } catch {
      // ignore
    }
  }, [activeCourse.id]);

  const setActiveCourseId = useCallback((courseId: string) => {
    setActiveCourseIdState(courseId);
  }, []);

  const saveCustomCourse = useCallback((pack: CoursePack) => {
    const check = validateCoursePack({ ...pack, builtIn: false });
    if (!check.ok) return check;
    const saved = { ...check.pack, builtIn: false };
    setCustomCourses((prev) => {
      const idx = prev.findIndex((c) => c.id === saved.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = saved;
        return next;
      }
      return [saved, ...prev];
    });
    setActiveCourseIdState(saved.id);
    return { ok: true as const, pack: saved };
  }, []);

  const deleteCustomCourse = useCallback((courseId: string) => {
    setCustomCourses((prev) => prev.filter((c) => c.id !== courseId));
    setActiveCourseIdState((current) => (current === courseId ? UNR_COURSE_ID : current));
  }, []);

  const importCourseFromJson = useCallback(
    (rawJson: string) => {
      const parsed = importCoursePackJson(rawJson);
      if (!parsed.ok) return parsed;
      return saveCustomCourse(parsed.pack);
    },
    [saveCustomCourse]
  );

  const exportCourseToJson = useCallback(
    (courseId: string) => {
      const found = courses.find((c) => c.id === courseId);
      return found ? exportCoursePackJson(found) : null;
    },
    [courses]
  );

  const isDefaultUnr = activeCourse.id === UNR_COURSE_ID;

  const activeWorlds = useMemo<World[]>(() => {
    if (isDefaultUnr) return WORLDS;
    return coursePackToWorlds(activeCourse);
  }, [activeCourse, isDefaultUnr]);

  const activeLessons = useMemo<Lesson[]>(() => {
    return activeWorlds.flatMap((w) => w.lessons);
  }, [activeWorlds]);

  const getUnitForLesson = useCallback(
    (lessonId: string): CourseUnit | undefined => {
      if (isDefaultUnr) {
        const world = WORLDS.find((w) => w.lessons.some((l) => l.id === lessonId));
        return world ? activeCourse.units.find((u) => u.id === world.id) : undefined;
      }
      const prefix = `${activeCourse.id}__`;
      const unitId = lessonId.startsWith(prefix) ? lessonId.slice(prefix.length) : lessonId;
      return activeCourse.units.find((u) => u.id === unitId);
    },
    [activeCourse, isDefaultUnr]
  );

  const value = useMemo<CourseContextValue>(
    () => ({
      courses,
      customCourses,
      activeCourse,
      activeCourseId: activeCourse.id,
      isDefaultUnr,
      activeWorlds,
      activeLessons,
      setActiveCourseId,
      saveCustomCourse,
      deleteCustomCourse,
      importCourseFromJson,
      exportCourseToJson,
      getUnitForLesson
    }),
    [
      courses,
      customCourses,
      activeCourse,
      isDefaultUnr,
      activeWorlds,
      activeLessons,
      setActiveCourseId,
      saveCustomCourse,
      deleteCustomCourse,
      importCourseFromJson,
      exportCourseToJson,
      getUnitForLesson
    ]
  );

  return <CourseContext.Provider value={value}>{children}</CourseContext.Provider>;
}

export function useCourse(): CourseContextValue {
  const ctx = useContext(CourseContext);
  if (!ctx) {
    throw new Error('useCourse debe usarse dentro de <CourseProvider>');
  }
  return ctx;
}
