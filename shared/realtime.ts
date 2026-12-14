/**
 * Shared protocol between the Ember client and the matchmaking server.
 * Both sides import these types so the wire format stays in sync.
 */

export type Mode = "video" | "text";
export type Gender = "woman" | "man" | "nonbinary" | "secret";
export type LookingFor = "everyone" | "women" | "men" | "nonbinary";

export interface Profile {
  name: string;
  age: number;
  gender: Gender;
  lookingFor: LookingFor;
  bio: string;
  interests: string[];
}

export function requiresPremiumPreference(
  profile: Pick<Profile, "gender" | "lookingFor">
): boolean {
  return (
    (profile.gender === "man" && profile.lookingFor === "women") ||
    (profile.gender === "woman" && profile.lookingFor === "men")
  );
}

export const INTERESTS = [
  "Indie films",
  "Live music",
  "Hiking",
  "Cooking",
  "Coffee",
  "Ramen",
  "Anime",
  "Gaming",
  "Books",
  "Poetry",
  "Travel",
  "Photography",
  "Art museums",
  "Dancing",
  "Yoga",
  "Running",
  "Cycling",
  "Surfing",
  "Climbing",
  "Dogs",
  "Cats",
  "Vinyl",
  "Board games",
  "Sci-fi",
  "True crime",
  "Podcasts",
  "Stand-up",
  "Theatre",
  "Wine",
  "Tea",
  "Baking",
  "Gardening",
  "Languages",
  "Astronomy",
  "Chess",
  "Formula 1",
  "Karaoke",
  "Crochet",
  "Street food",
  "Camping",
  "Musicals",
  "History",
  "Fashion",
  "Coding",
] as const;

export const GENDER_LABELS: Record<Gender, string> = {
  woman: "Woman",
  man: "Man",
  nonbinary: "Non-binary",
  secret: "Rather not say",
};

export const LOOKING_LABELS: Record<LookingFor, string> = {
  everyone: "Everyone",
  women: "Women",
  men: "Men",
  nonbinary: "Non-binary people",
};

export type PeerLeftReason = "skip" | "leave" | "disconnect" | "blocked";

export type ClientMessage =
  | {
      type: "queue";
      profile: Profile;
      mode: Mode;
      prioritizeInterests: boolean;
    }
  | { type: "cancel" }
  | { type: "next" }
  | { type: "leave" }
  | { type: "signal"; data: unknown }
  | { type: "chat"; text: string }
  | { type: "typing"; typing: boolean }
  | { type: "like" }
  | { type: "report"; reason: string };

export type ServerMessage =
  | { type: "hello"; clientId: string }
  | {
      type: "presence";
      online: number;
      queuedVideo: number;
      queuedText: number;
      inCalls: number;
    }
  | { type: "queued" }
  | {
      type: "matched";
      roomId: string;
      peer: Profile;
      mode: Mode;
      initiator: boolean;
      sharedInterests: string[];
    }
  | { type: "signal"; data: unknown }
  | { type: "chat"; text: string; at: number }
  | { type: "typing"; typing: boolean }
  | { type: "peer-left"; reason: PeerLeftReason }
  | { type: "peer-liked" }
  | { type: "mutual"; peer: Profile; sharedInterests: string[] }
  | { type: "reported" }
  | { type: "error"; message: string };

export const MAX_CHAT_LENGTH = 500;
export const MIN_INTERESTS = 2;
export const MAX_INTERESTS = 6;

export function sharedInterests(a: string[], b: string[]): string[] {
  const set = new Set(b);
  return a.filter(x => set.has(x));
}

const GENDER_PREF: Record<LookingFor, Gender[]> = {
  everyone: ["woman", "man", "nonbinary", "secret"],
  women: ["woman"],
  men: ["man"],
  nonbinary: ["nonbinary"],
};

export function wantsProfile(lookingFor: LookingFor, gender: Gender): boolean {
  return GENDER_PREF[lookingFor].includes(gender);
}

export function isCompatible(a: Profile, b: Profile): boolean {
  return (
    wantsProfile(a.lookingFor, b.gender) && wantsProfile(b.lookingFor, a.gender)
  );
}

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

const AVATAR_TONES = [
  "#E8705A",
  "#C9683F",
  "#B85C6B",
  "#7C8B6F",
  "#8A6FB0",
  "#D19A3E",
  "#5E8A87",
  "#A4553F",
];

export function avatarTone(seed: string): string {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return AVATAR_TONES[h % AVATAR_TONES.length];
}
