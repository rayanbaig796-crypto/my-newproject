export type LifeStage =
  | "school"
  | "college"
  | "work"
  | "flexible"
  | "retired"
  | "mixed";

export type StructurePreference =
  | "very-flexible"
  | "light"
  | "balanced"
  | "structured";

export type ActivityKind =
  | "learn"
  | "build"
  | "create"
  | "move"
  | "read"
  | "reflect"
  | "connect"
  | "outdoors"
  | "focus";

export type Difficulty = "easy" | "moderate" | "stretch";

export interface AssessmentAnswers {
  wants: string[];
  timeSinks: string[];
  vulnerableMoments: string[];
  lifeStage: LifeStage | null;
  freeTimeMinutes: number | null;
  preferredModes: string[];
  interests: string[];
  structure: StructurePreference | null;
  blockers: string[];
  successCriteria: string[];
}

export interface Profile {
  title: string;
  summary: string;
  strengths: string[];
  frictionPoints: string[];
  priorities: string[];
  strategy: string;
}

export interface PlanItem {
  id: string;
  title: string;
  kind: ActivityKind;
  minutes: number;
  detail: string;
  rationale: string;
  difficulty: Difficulty;
  optional?: boolean;
  knowledgeId?: string;
}

export interface PlanDay {
  day: number; // 0 = day one of the plan
  label: string;
  items: PlanItem[];
}

export interface WeeklyPlan {
  generatedAt: string;
  source: "ai" | "deterministic";
  note: string;
  days: PlanDay[];
}

export interface ResetSuggestion {
  id: string;
  minutes: number;
  mood: string;
  title: string;
  why: string;
  steps: { minutes: number; kind: ActivityKind; text: string }[];
  source: "ai" | "deterministic";
}

export interface KnowledgeItem {
  id: string;
  title: string;
  category: string;
  minutes: number;
  body: string[];
  takeaway: string;
  reflection: string;
  action: string;
  tags: string[];
}

export interface CompletionRecord {
  id: string;
  itemId: string;
  kind: ActivityKind;
  title: string;
  minutes: number;
  completedAt: string;
  origin: "plan" | "reset" | "knowledge";
}

export interface SkipRecord {
  itemId: string;
  kind: ActivityKind;
  at: string;
}

export interface WeeklyReview {
  weekOf: string;
  completed: number;
  minutes: number;
  knowledge: number;
  favoriteKinds: ActivityKind[];
  skippedKinds: ActivityKind[];
  emergingInterests: string[];
  narrative: string;
  source: "ai" | "deterministic";
}

export interface UserState {
  version: number;
  answers: AssessmentAnswers;
  assessmentCompletedAt: string | null;
  profile: Profile | null;
  plan: WeeklyPlan | null;
  completions: CompletionRecord[];
  skips: SkipRecord[];
  savedKnowledge: string[];
  knowledgeCompleted: string[];
  resetSessions: { at: string; minutes: number; mood: string; completed: boolean }[];
  reviews: WeeklyReview[];
  adjustments: string[];
  displayName?: string | null;
}
