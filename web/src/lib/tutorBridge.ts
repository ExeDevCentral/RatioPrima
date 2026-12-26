import type { Scene3DKind } from '../components/labs/scene3dConfig';
import type { TutorContext } from './tutorAi';

export interface AskTutorEventDetail {
  prompt?: string;
  scene?: Scene3DKind;
  context?: TutorContext;
  tab?: 'tutor' | 'dictionary' | 'symbols';
}

export const ASK_TUTOR_EVENT = 'ratioprima:ask-tutor';

export function openMathTutor(detail: AskTutorEventDetail = {}): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<AskTutorEventDetail>(ASK_TUTOR_EVENT, { detail }));
}
