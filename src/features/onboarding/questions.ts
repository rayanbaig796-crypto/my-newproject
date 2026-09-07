import type { AssessmentAnswers } from "@/types";

export interface Option {
  value: string;
  label: string;
  hint?: string;
}

export interface Question {
  key: keyof AssessmentAnswers;
  kind: "multi" | "single" | "cards";
  title: string;
  help?: string;
  options: Option[];
  /** Minimum selections before the user can advance. 0 = skippable. */
  min: number;
  allowOther?: boolean;
}

/**
 * Ten questions, written as conversation rather than form fields.
 * Neutral language throughout: no "addiction", no diagnosis, no judgement
 * of ordinary leisure.
 */
export const QUESTIONS: Question[] = [
  {
    key: "wants",
    kind: "multi",
    min: 1,
    title: "What do you want more of?",
    help: "Pick as many as feel true. This shapes everything that follows.",
    allowOther: true,
    options: [
      { value: "Focus", label: "Focus", hint: "Longer attention on one thing" },
      { value: "Learning", label: "Learning", hint: "Understand things properly" },
      { value: "Creativity", label: "Creativity", hint: "Make things, not just consume" },
      { value: "Reading", label: "Reading", hint: "Get back into books" },
      { value: "Fitness / movement", label: "Fitness / movement", hint: "Move more, at any level" },
      { value: "Hobbies", label: "Hobbies", hint: "Something that is just yours" },
      { value: "Social connection", label: "Social connection", hint: "See people more often" },
      { value: "Career / skills", label: "Career / skills", hint: "Build something useful" },
      { value: "Better routines", label: "Better routines", hint: "Days with a shape" },
      { value: "More meaningful free time", label: "Meaningful free time", hint: "Rest that actually feels like rest" },
    ],
  },
  {
    key: "timeSinks",
    kind: "multi",
    min: 0,
    title: "What usually takes the time?",
    help: "No judgement here — all of these are normal. We just need to know the shape of your day.",
    allowOther: true,
    options: [
      { value: "Short-form content", label: "Short-form video" },
      { value: "Random browsing", label: "Random browsing" },
      { value: "Gaming", label: "Gaming" },
      { value: "Streaming", label: "Streaming" },
      { value: "Social media", label: "Social media" },
      { value: "Constant notifications", label: "Notifications" },
      { value: "Switching between tasks", label: "Task switching" },
      { value: "Procrastination", label: "Putting things off" },
      { value: "Boredom", label: "Boredom" },
      { value: "I don't really know", label: "I honestly don't know" },
    ],
  },
  {
    key: "vulnerableMoments",
    kind: "multi",
    min: 0,
    title: "When does time tend to disappear?",
    help: "Knowing when matters more than knowing how much.",
    options: [
      { value: "Right after waking up", label: "Right after waking up" },
      { value: "During study/work", label: "During study or work" },
      { value: "Afternoon", label: "Afternoon" },
      { value: "Evening", label: "Evening" },
      { value: "Before bed", label: "Before bed" },
      { value: "Whenever I'm bored", label: "Whenever I'm bored" },
      { value: "Whenever something feels difficult", label: "When something feels hard" },
    ],
  },
  {
    key: "lifeStage",
    kind: "single",
    min: 1,
    title: "What does a normal day look like?",
    help: "This only affects timing and tone, nothing else.",
    options: [
      { value: "school", label: "School" },
      { value: "college", label: "College or university" },
      { value: "work", label: "Work" },
      { value: "flexible", label: "Home or flexible schedule" },
      { value: "retired", label: "Retired" },
      { value: "mixed", label: "Mixed or other" },
    ],
  },
  {
    key: "freeTimeMinutes",
    kind: "single",
    min: 1,
    title: "How much free time do you want to put to use?",
    help: "Be realistic rather than ambitious. We will plan under this number, not up to it.",
    options: [
      { value: "15", label: "10–15 minutes", hint: "Small and reliable" },
      { value: "30", label: "20–30 minutes", hint: "The most common answer" },
      { value: "45", label: "30–60 minutes" },
      { value: "90", label: "1–2 hours" },
      { value: "150", label: "More than 2 hours" },
    ],
  },
  {
    key: "preferredModes",
    kind: "multi",
    min: 1,
    title: "How do you like to spend time?",
    help: "Pick the ones you would actually choose on a good day.",
    options: [
      { value: "Reading", label: "Reading" },
      { value: "Watching educational content", label: "Watching and learning" },
      { value: "Listening", label: "Listening" },
      { value: "Building things", label: "Building things" },
      { value: "Coding", label: "Coding" },
      { value: "Writing", label: "Writing" },
      { value: "Drawing/design", label: "Drawing or design" },
      { value: "Exercise/movement", label: "Exercise or movement" },
      { value: "Talking with people", label: "Talking with people" },
      { value: "Learning practical skills", label: "Practical skills" },
      { value: "Going outdoors", label: "Being outdoors" },
      { value: "Puzzles/mental challenges", label: "Puzzles and challenges" },
      { value: "Volunteering/community", label: "Volunteering" },
      { value: "Exploring new topics", label: "Exploring new topics" },
    ],
  },
  {
    key: "interests",
    kind: "cards",
    min: 2,
    title: "What are you interested in?",
    help: "Choose at least two. These decide the actual content of your plan.",
    allowOther: true,
    options: [
      "Technology", "Science", "Business", "Money basics", "History", "Psychology",
      "Philosophy", "Art", "Music", "Books", "Coding", "Sports", "Nature",
      "Languages", "DIY", "Cooking", "Photography", "Writing", "Entrepreneurship", "Culture",
    ].map((v) => ({ value: v, label: v })),
  },
  {
    key: "structure",
    kind: "single",
    min: 1,
    title: "How structured do you want this to be?",
    help: "You can change this at any point.",
    options: [
      { value: "very-flexible", label: "Very flexible", hint: "One or two suggestions a day" },
      { value: "light", label: "Light structure", hint: "A loose shape, easy to ignore" },
      { value: "balanced", label: "Balanced", hint: "A clear plan with room to move" },
      { value: "structured", label: "Highly structured", hint: "Tell me what to do and when" },
    ],
  },
  {
    key: "blockers",
    kind: "multi",
    min: 0,
    title: "What usually gets in the way?",
    help: "This is the most useful question here. It changes how big each step is.",
    allowOther: true,
    options: [
      { value: "I forget", label: "I forget" },
      { value: "I don't know what to do", label: "I don't know what to do" },
      { value: "I get bored", label: "I get bored" },
      { value: "I start too big", label: "I start too big" },
      { value: "I have too little time", label: "Too little time" },
      { value: "I lose motivation", label: "Motivation fades" },
      { value: "I get distracted", label: "I get distracted" },
      { value: "I prefer spontaneous activities", label: "I prefer being spontaneous" },
    ],
  },
  {
    key: "successCriteria",
    kind: "multi",
    min: 1,
    title: "What would make this worth using?",
    help: "Last one. This is what we will measure against.",
    options: [
      { value: "Better focus", label: "Better focus" },
      { value: "Learning something every day", label: "Learning something daily" },
      { value: "Better habits", label: "Better habits" },
      { value: "Discovering hobbies", label: "Discovering hobbies" },
      { value: "Meeting people / communities", label: "Meeting people" },
      { value: "Feeling more productive", label: "Feeling more productive" },
      { value: "Becoming more creative", label: "Becoming more creative" },
      { value: "Spending less time mindlessly browsing", label: "Less unplanned browsing" },
      { value: "Having something interesting to do", label: "Something interesting to do" },
    ],
  },
];

/** Pip reacts to what is being selected, per question. */
export function pipForSelection(questionKey: string, selected: string[]) {
  if (questionKey === "wants") {
    if (selected.includes("Learning")) return "curious" as const;
    if (selected.includes("Creativity")) return "celebrating" as const;
    if (selected.includes("Focus")) return "focused" as const;
  }
  if (questionKey === "timeSinks" && selected.length) return "thinking" as const;
  if (questionKey === "vulnerableMoments" && selected.includes("Before bed")) return "resting" as const;
  if (questionKey === "interests" && selected.length >= 3) return "celebrating" as const;
  if (questionKey === "blockers" && selected.length) return "encouraging" as const;
  return selected.length ? ("curious" as const) : ("calm" as const);
}
