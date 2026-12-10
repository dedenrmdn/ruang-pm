export type UserRole = 'participant' | 'facilitator';

export interface SessionTokenPayload {
  role: UserRole;
  batchId?: string;
  batchCode?: string;
  participantId?: string;
  participantCode?: string;
  actorId?: string;
  iat: number;
  exp: number;
}

export interface MaterialContent {
  lead?: string;
  paragraphs?: string[];
  highlights?: string[];
  steps?: { title: string; text: string }[];
  table?: { headers: string[]; rows: string[][] };
  callout?: { tone?: 'info' | 'warning' | 'danger'; title?: string; text: string };
  visual?: 'risk_matrix_example';
}

export interface FacilitatorNotes {
  tujuan: string;
  durasi: string;
  alurFasilitasi: string[];
  instruksiLatihan: string;
  pertanyaanDiskusi: string[];
  halDiperhatikan: string;
  pokokPembahasan: string;
  pesanUtama: string;
  kaitanPenabulu: string;
}

export interface SessionDef {
  sessionId: string;
  sessionOrder: number;
  sessionTitle: string;
  description: string;
  materialDuration: number;
  practiceDuration: number;
  totalDuration: number;
  sparkQuestion: string;
  objectives: string[];
  discussionQuestions: string[];
  keyTakeaways: string[];
  workplaceApplication: string;
  facilitatorNotes: FacilitatorNotes;
}

export interface MaterialDef {
  materialId: string;
  sessionId: string;
  materialOrder: number;
  title: string;
  contentType: string;
  content: MaterialContent;
  isRequired: boolean;
}

export type ExerciseType =
  | 'percentage_allocation'
  | 'rating_scale'
  | 'single_choice'
  | 'multiple_choice'
  | 'text_reflection'
  | 'classification'
  | 'readiness_checklist'
  | 'case_simulation'
  | 'branching_scenario'
  | 'risk_matrix'
  | 'role_matrix'
  | 'dynamic_table'
  | 'idea_wall'
  | 'commitment_form';

export interface ExerciseDef {
  exerciseId: string;
  sessionId: string;
  exerciseOrder: number;
  exerciseTitle: string;
  exerciseType: ExerciseType;
  responseScope: 'individual' | 'group';
  instructions: string;
  configuration: Record<string, any>;
  analysisRuleId: string;
  privacyLevel: 'private' | 'aggregate' | 'group_shared' | 'moderated_public';
  isRequired: boolean;
  defaultTimerMinutes: number;
}

export interface DeckSlide {
  slideId: string;
  slideIndex: number;
  slideType: 'welcome' | 'session_intro' | 'material' | 'exercise' | 'session_summary' | 'coffee_break' | 'graduation';
  sessionId: string;
  sessionOrder: number;
  sessionTitle: string;
  title: string;
  subtitle?: string;
  description?: string;
  materialDuration?: number;
  practiceDuration?: number;
  totalDuration?: number;
  breakMinutes?: number;
  blockLabel?: string;
  nextBlockLabel?: string;
  sparkQuestion?: string;
  objectives?: string[];
  discussionQuestions?: string[];
  keyTakeaways?: string[];
  workplaceApplication?: string;
  materialId?: string;
  materialOrder?: number;
  materialTotalInSession?: number;
  content?: MaterialContent;
  exerciseId?: string;
  exerciseType?: ExerciseType;
  responseScope?: 'individual' | 'group';
  privacyLevel?: string;
  instructions?: string;
  defaultTimerMinutes?: number;
  facilitatorDiscussion?: string[] | null;
  hasProgressiveCase?: boolean;
  isIdeaWall?: boolean;
  facilitatorNotes?: FacilitatorNotes | null;
}

export interface RiskThresholds {
  lowMax: number;
  mediumMax: number;
  highMin: number;
  note: string;
}

export interface ExerciseControlState {
  sessionId: string;
  exerciseId: string;
  accessStatus: 'locked' | 'open' | 'closed';
  discussionVisible: boolean;
  aggregateVisible: boolean;
  timerEndAt: string | null;
  extraConfig: Record<string, any>;
}
