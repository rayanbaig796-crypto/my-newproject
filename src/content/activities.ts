import type { ActivityKind, Difficulty } from "@/types";

export interface ActivitySeed {
  id: string;
  title: string;
  kind: ActivityKind;
  detail: string;
  minMinutes: number;
  maxMinutes: number;
  difficulty: Difficulty;
  interests?: string[];
  modes?: string[];
  stages?: string[];
  outdoors?: boolean;
}

/** 34 original activity templates used by the deterministic engine. */
export const ACTIVITIES: ActivitySeed[] = [
  { id: "a-learn-concept", title: "Learn one idea properly", kind: "learn", detail: "Read one short explanation and write the takeaway in your own words.", minMinutes: 5, maxMinutes: 15, difficulty: "easy", modes: ["Reading", "Exploring new topics"] },
  { id: "a-learn-video", title: "Watch something with a notebook open", kind: "learn", detail: "Pick one explainer on a topic you chose, and pause twice to write a question.", minMinutes: 10, maxMinutes: 25, difficulty: "easy", modes: ["Watching educational content"] },
  { id: "a-learn-teach", title: "Explain it out loud", kind: "learn", detail: "Take something you half-know and explain it aloud in under two minutes.", minMinutes: 5, maxMinutes: 10, difficulty: "moderate", modes: ["Talking with people", "Exploring new topics"] },
  { id: "a-learn-language", title: "Ten minutes of a language", kind: "learn", detail: "Practise one small set of phrases and say them out loud, not just read them.", minMinutes: 10, maxMinutes: 20, difficulty: "easy", interests: ["Languages"] },
  { id: "a-code-exercise", title: "One small coding exercise", kind: "build", detail: "Solve one short problem end to end, then note what tripped you up.", minMinutes: 15, maxMinutes: 45, difficulty: "moderate", interests: ["Coding", "Technology"], modes: ["Coding", "Building things"] },
  { id: "a-code-project", title: "Move your project forward by one commit", kind: "build", detail: "Pick the smallest next change, make it work, and stop there.", minMinutes: 20, maxMinutes: 60, difficulty: "stretch", interests: ["Coding", "Technology", "Entrepreneurship"], modes: ["Coding", "Building things"] },
  { id: "a-build-thing", title: "Build a tiny physical thing", kind: "build", detail: "Repair, assemble, or make something with your hands. Finishing matters more than quality.", minMinutes: 20, maxMinutes: 60, difficulty: "moderate", interests: ["DIY"], modes: ["Building things"] },
  { id: "a-cook-new", title: "Cook something you have not cooked", kind: "build", detail: "One new dish, one written note about what to change next time.", minMinutes: 30, maxMinutes: 60, difficulty: "moderate", interests: ["Cooking"], modes: ["Building things", "Learning practical skills"] },
  { id: "a-write-short", title: "Write two hundred words", kind: "create", detail: "About anything. Do not edit while writing; edit after, if at all.", minMinutes: 10, maxMinutes: 25, difficulty: "easy", interests: ["Writing", "Books"], modes: ["Writing"] },
  { id: "a-draw-object", title: "Draw one object badly", kind: "create", detail: "Pick something in front of you, spend the time, keep the result.", minMinutes: 10, maxMinutes: 30, difficulty: "easy", interests: ["Art"], modes: ["Drawing/design"] },
  { id: "a-photo-walk", title: "Take five deliberate photographs", kind: "create", detail: "Five frames only. Choosing what not to shoot is the exercise.", minMinutes: 15, maxMinutes: 40, difficulty: "easy", interests: ["Photography", "Nature"], modes: ["Going outdoors", "Drawing/design"], outdoors: true },
  { id: "a-music-practice", title: "Practise one difficult bar", kind: "create", detail: "Not the whole piece. One passage, slowly, until it is reliable.", minMinutes: 10, maxMinutes: 30, difficulty: "moderate", interests: ["Music"], modes: ["Building things"] },
  { id: "a-design-remake", title: "Redesign something you use", kind: "create", detail: "Sketch a better version of an interface or object you find annoying.", minMinutes: 15, maxMinutes: 35, difficulty: "moderate", interests: ["Art", "Technology"], modes: ["Drawing/design"] },
  { id: "a-read-book", title: "Read printed pages", kind: "read", detail: "Ten to twenty pages of something you chose, phone in another room.", minMinutes: 10, maxMinutes: 45, difficulty: "easy", interests: ["Books", "History", "Philosophy"], modes: ["Reading"] },
  { id: "a-read-article", title: "Read one long article properly", kind: "read", detail: "One article, read to the end, followed by two sentences from memory.", minMinutes: 10, maxMinutes: 25, difficulty: "easy", modes: ["Reading"] },
  { id: "a-read-aloud", title: "Read aloud for ten minutes", kind: "read", detail: "Reading aloud slows you down and improves how you speak.", minMinutes: 10, maxMinutes: 15, difficulty: "easy", interests: ["Books", "Culture"], modes: ["Reading"] },
  { id: "a-walk", title: "Walk without headphones", kind: "move", detail: "Take one unresolved question with you and leave the audio at home.", minMinutes: 10, maxMinutes: 40, difficulty: "easy", modes: ["Exercise/movement", "Going outdoors"], outdoors: true },
  { id: "a-mobility", title: "Loosen up", kind: "move", detail: "Simple stretching or mobility work at whatever level suits you.", minMinutes: 5, maxMinutes: 20, difficulty: "easy", modes: ["Exercise/movement"] },
  { id: "a-workout", title: "Short strength session", kind: "move", detail: "A few sets of whatever you can do safely. Stop while it still feels fine.", minMinutes: 15, maxMinutes: 45, difficulty: "moderate", interests: ["Sports"], modes: ["Exercise/movement"] },
  { id: "a-outdoor-sit", title: "Sit outside with nothing on", kind: "outdoors", detail: "Ten minutes outdoors, no audio, no screen. Notice three things.", minMinutes: 10, maxMinutes: 20, difficulty: "easy", interests: ["Nature"], modes: ["Going outdoors"], outdoors: true },
  { id: "a-reflect-note", title: "Write down one thing you learned", kind: "reflect", detail: "Two or three sentences. Enough to find it again in a month.", minMinutes: 3, maxMinutes: 10, difficulty: "easy", modes: ["Writing"] },
  { id: "a-reflect-day", title: "Review the day in five lines", kind: "reflect", detail: "What went well, what did not, one thing to try tomorrow.", minMinutes: 5, maxMinutes: 10, difficulty: "easy", modes: ["Writing"] },
  { id: "a-reflect-questions", title: "Add to your open-questions list", kind: "reflect", detail: "Write down anything you wondered about today but did not chase.", minMinutes: 3, maxMinutes: 10, difficulty: "easy", modes: ["Writing", "Exploring new topics"] },
  { id: "a-connect-message", title: "Send one real message", kind: "connect", detail: "Someone specific, something specific. Not a group chat.", minMinutes: 5, maxMinutes: 15, difficulty: "easy", modes: ["Talking with people"] },
  { id: "a-connect-call", title: "Call someone instead of texting", kind: "connect", detail: "Ten minutes of voice beats a week of messages.", minMinutes: 10, maxMinutes: 30, difficulty: "moderate", modes: ["Talking with people"] },
  { id: "a-connect-plan", title: "Arrange one recurring thing", kind: "connect", detail: "Propose something repeating: a walk, a game, a weekly call.", minMinutes: 10, maxMinutes: 20, difficulty: "moderate", modes: ["Talking with people"] },
  { id: "a-connect-community", title: "Look up one local group", kind: "connect", detail: "Find one public group or class in a category you like. No commitment yet.", minMinutes: 10, maxMinutes: 25, difficulty: "easy", modes: ["Talking with people", "Volunteering/community"] },
  { id: "a-volunteer", title: "Look into one way to help", kind: "connect", detail: "Find one established local organisation and read what they need.", minMinutes: 15, maxMinutes: 40, difficulty: "moderate", modes: ["Volunteering/community"] },
  { id: "a-focus-block", title: "One focused block", kind: "focus", detail: "One task, phone elsewhere, a written list for anything you want to check later.", minMinutes: 20, maxMinutes: 50, difficulty: "moderate", modes: ["Building things", "Coding", "Writing"] },
  { id: "a-focus-study", title: "Recall practice", kind: "focus", detail: "Close the material and write what you remember before checking.", minMinutes: 15, maxMinutes: 35, difficulty: "moderate", stages: ["school", "college"], modes: ["Reading"] },
  { id: "a-focus-inbox", title: "Clear one backlog for good", kind: "focus", detail: "Pick one small pile — messages, files, a drawer — and finish it.", minMinutes: 15, maxMinutes: 30, difficulty: "easy" },
  { id: "a-puzzle", title: "One proper puzzle", kind: "learn", detail: "Chess, crossword, logic problem — something with a definite end.", minMinutes: 10, maxMinutes: 25, difficulty: "easy", modes: ["Puzzles/mental challenges"], interests: ["Sports", "Science"] },
  { id: "a-memory", title: "Memory challenge", kind: "learn", detail: "Memorise something small and useful, then recall it an hour later.", minMinutes: 5, maxMinutes: 12, difficulty: "easy", modes: ["Puzzles/mental challenges"] },
  { id: "a-money-check", title: "Look at one number honestly", kind: "learn", detail: "One recurring cost or subscription. Decide to keep or cancel it.", minMinutes: 10, maxMinutes: 20, difficulty: "easy", interests: ["Money basics", "Business"], modes: ["Learning practical skills"] },
];

export interface HobbySeed {
  id: string;
  name: string;
  blurb: string;
  startCost: "free" | "low" | "medium";
  firstStep: string;
  interests: string[];
}

/** 16 hobby starting points. */
export const HOBBIES: HobbySeed[] = [
  { id: "h-sketching", name: "Sketching", blurb: "Cheap, portable, and improves quickly with short daily attempts.", startCost: "free", firstStep: "Draw the object nearest to you for ten minutes.", interests: ["Art"] },
  { id: "h-chess", name: "Chess", blurb: "A finite game with an ending, which is exactly what a feed is not.", startCost: "free", firstStep: "Play one slow game rather than five fast ones.", interests: ["Sports", "Psychology"] },
  { id: "h-bread", name: "Bread baking", blurb: "Slow, physical, and produces something at the end.", startCost: "low", firstStep: "Make one simple loaf with flour, water, salt and yeast.", interests: ["Cooking", "DIY"] },
  { id: "h-birding", name: "Birdwatching", blurb: "Turns an ordinary walk into a search with a purpose.", startCost: "free", firstStep: "Identify three birds near where you live.", interests: ["Nature", "Science"] },
  { id: "h-electronics", name: "Small electronics", blurb: "Hands-on, cheap to start, and immediately visible when it works.", startCost: "medium", firstStep: "Get a microcontroller kit and make one light blink.", interests: ["Technology", "DIY", "Coding"] },
  { id: "h-writing", name: "Keeping a notebook", blurb: "Not a diary — a place for questions, observations, and half-ideas.", startCost: "free", firstStep: "Write three observations from today.", interests: ["Writing", "Books", "Philosophy"] },
  { id: "h-running", name: "Running", blurb: "No equipment problem, no scheduling problem, endless room to improve.", startCost: "low", firstStep: "Walk ten minutes out and run part of the way back.", interests: ["Sports"] },
  { id: "h-film-photo", name: "Photography", blurb: "Trains you to look at ordinary places more carefully.", startCost: "low", firstStep: "Take five photos on one short walk. Only five.", interests: ["Photography", "Art", "Nature"] },
  { id: "h-language", name: "Learning a language", blurb: "Rewards short daily sessions more than long rare ones.", startCost: "free", firstStep: "Learn ten phrases you would actually say out loud.", interests: ["Languages", "Culture"] },
  { id: "h-gardening", name: "Growing something", blurb: "Works on a windowsill and runs on a timescale that is not yours.", startCost: "low", firstStep: "Plant one herb and put it where you will see it daily.", interests: ["Nature", "Cooking", "DIY"] },
  { id: "h-woodwork", name: "Simple woodwork", blurb: "Measurable skill growth and useful objects at the end.", startCost: "medium", firstStep: "Build one small box or shelf from a plan.", interests: ["DIY", "Art"] },
  { id: "h-instrument", name: "An instrument", blurb: "Fifteen minutes a day genuinely works here.", startCost: "medium", firstStep: "Learn one song's first eight bars.", interests: ["Music"] },
  { id: "h-astronomy", name: "Stargazing", blurb: "Free, outdoors, and the scale is good for perspective.", startCost: "free", firstStep: "Find and name three constellations tonight.", interests: ["Science", "Nature"] },
  { id: "h-history-local", name: "Local history", blurb: "Turns your own streets into something with layers.", startCost: "free", firstStep: "Find out who or what your street is named after.", interests: ["History", "Culture"] },
  { id: "h-boardgames", name: "Board games", blurb: "Social, finite, and easy to make recurring.", startCost: "low", firstStep: "Invite two people to one game this month.", interests: ["Sports", "Culture", "Psychology"] },
  { id: "h-repair", name: "Repair", blurb: "Teaches how things work and saves money as a side effect.", startCost: "low", firstStep: "Open one broken small item and diagnose it.", interests: ["DIY", "Technology", "Money basics"] },
];

export interface CommunitySeed {
  id: string;
  name: string;
  description: string;
  where: string;
  interests: string[];
  minorFriendly: boolean;
  note?: string;
}

/** 16 community categories — discovery guidance, not a social network. */
export const COMMUNITIES: CommunitySeed[] = [
  { id: "c-bookclub", name: "Book clubs", description: "Regular groups reading one book at a time, usually monthly.", where: "Public libraries, bookshops, community centres", interests: ["Books", "Culture", "History"], minorFriendly: true },
  { id: "c-chess", name: "Chess clubs", description: "Drop-in play and rated games for all levels.", where: "Community halls, cafés, school and university clubs", interests: ["Sports", "Psychology"], minorFriendly: true },
  { id: "c-coding", name: "Coding meetups", description: "Language or topic groups with talks and project nights.", where: "Public tech meetup listings, university societies", interests: ["Coding", "Technology", "Entrepreneurship"], minorFriendly: true, note: "Under 18s should check the group's age policy first; many welcome students with a guardian aware." },
  { id: "c-makerspace", name: "Makerspaces", description: "Shared workshops with tools, training and open evenings.", where: "Local makerspaces and repair cafés", interests: ["DIY", "Technology", "Art"], minorFriendly: true, note: "Most require supervision for under 18s and tool inductions for everyone." },
  { id: "c-artgroup", name: "Drawing and painting groups", description: "Casual sessions, life drawing, and community classes.", where: "Art centres, adult education, community studios", interests: ["Art", "Photography"], minorFriendly: true },
  { id: "c-choir", name: "Choirs and music groups", description: "No-audition community singing and playing groups.", where: "Community centres, places of worship, colleges", interests: ["Music", "Culture"], minorFriendly: true },
  { id: "c-walking", name: "Walking and hiking groups", description: "Scheduled group walks graded by distance and pace.", where: "Local walking associations, parks services", interests: ["Nature", "Sports"], minorFriendly: true },
  { id: "c-parkrun", name: "Free timed community runs", description: "Weekly free events, usually welcoming to all paces.", where: "Public parks, community running groups", interests: ["Sports"], minorFriendly: true },
  { id: "c-volunteer", name: "Volunteering", description: "Established organisations with defined, scheduled roles.", where: "Registered charities, volunteer centres", interests: ["Culture", "Nature", "Books"], minorFriendly: true, note: "Established organisations have safeguarding processes; prefer those over informal arrangements." },
  { id: "c-language", name: "Language exchanges", description: "Structured conversation practice in public settings.", where: "Libraries, cultural institutes, university clubs", interests: ["Languages", "Culture"], minorFriendly: false, note: "Adult-oriented. Under 18s should use school or supervised programmes instead." },
  { id: "c-class", name: "Short courses and evening classes", description: "Fixed-length courses with a teacher and a group.", where: "Adult education, colleges, community programmes", interests: ["Languages", "Business", "Art", "Cooking", "Photography"], minorFriendly: true },
  { id: "c-repair-cafe", name: "Repair cafés", description: "Volunteers help you fix your own things, for free.", where: "Community centres, libraries", interests: ["DIY", "Money basics", "Technology"], minorFriendly: true },
  { id: "c-garden", name: "Community gardens", description: "Shared growing space with regular working sessions.", where: "Allotment associations, neighbourhood projects", interests: ["Nature", "Cooking", "DIY"], minorFriendly: true },
  { id: "c-boardgame", name: "Board game nights", description: "Public game nights, usually with loaner games.", where: "Game cafés, libraries, hobby shops", interests: ["Sports", "Culture", "Psychology"], minorFriendly: true },
  { id: "c-photowalk", name: "Photo walks", description: "Group walks with a photographic theme and a route.", where: "Photography clubs, camera shops, local groups", interests: ["Photography", "Nature", "Art"], minorFriendly: true },
  { id: "c-startup", name: "Founder and side-project groups", description: "Regular sessions where people show what they are building.", where: "Coworking spaces, university incubators", interests: ["Entrepreneurship", "Business", "Coding"], minorFriendly: false, note: "Mostly adult professional settings." },
];

export interface ChallengeSeed {
  id: string;
  title: string;
  detail: string;
  minutes: number;
  kind: ActivityKind;
}

/** 12 daily challenges. */
export const CHALLENGES: ChallengeSeed[] = [
  { id: "ch-no-audio-walk", title: "Ten silent minutes outside", detail: "Walk with no audio and notice three things you would normally miss.", minutes: 10, kind: "outdoors" },
  { id: "ch-one-question", title: "Chase one question", detail: "Take something you wondered about this week and spend fifteen minutes on it.", minutes: 15, kind: "learn" },
  { id: "ch-message", title: "One message that is not small talk", detail: "Message someone with something specific you thought of.", minutes: 5, kind: "connect" },
  { id: "ch-hundred-words", title: "One hundred words", detail: "Exactly one hundred, on anything. Count them.", minutes: 12, kind: "create" },
  { id: "ch-phone-room", title: "One task, phone in another room", detail: "Twenty-five minutes with the phone genuinely not present.", minutes: 25, kind: "focus" },
  { id: "ch-recall", title: "Recall without checking", detail: "Write what you remember about something you learned, then verify.", minutes: 10, kind: "learn" },
  { id: "ch-fix-one", title: "Fix one small annoying thing", detail: "The drawer, the setting, the file name. Just one.", minutes: 15, kind: "build" },
  { id: "ch-five-photos", title: "Five frames only", detail: "Five photographs on one walk, then pick the best one.", minutes: 20, kind: "create" },
  { id: "ch-notification-cut", title: "Cut three notifications", detail: "Turn off notifications for three apps that do not deserve them.", minutes: 5, kind: "focus" },
  { id: "ch-read-ten", title: "Ten pages on paper", detail: "Printed pages, phone elsewhere, no target beyond ten.", minutes: 15, kind: "read" },
  { id: "ch-teach", title: "Explain something in two minutes", detail: "Out loud, to a person or to the wall. Note where you stalled.", minutes: 8, kind: "learn" },
  { id: "ch-plan-tomorrow", title: "Decide tomorrow's first hour", detail: "Write down exactly what you will do first, and where.", minutes: 6, kind: "reflect" },
];
