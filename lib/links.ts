/**
 * Builds each event's survey links, matching the Sheet's link formulas:
 *   Sign-up:       <sign-up survey>?event=ID&name=NAME [&family=1] [&paid=1]
 *   Guest sign-up: same as sign-up + &guest=1   (skips HKUST login, for non-HKUST guests)
 *   Check-in:      <check-in survey>?event=ID&name=NAME
 *   Feedback:      <feedback survey>?event=ID [&q=QUESTION]
 * The Sheet's optional &wa=1 is left out on purpose: no survey uses it.
 *
 * Pure module with no imports, so scripts/verify.mjs can import it too.
 */

export type LinkInput = {
  id: string;
  name: string;
  familyGuests: boolean;
  paid: boolean;
  feedbackQuestion: string;
};

export type SurveyBases = {
  signup: string;
  checkin: string;
  feedback: string;
};

export type EventLinks = {
  signup: string | null;
  guestSignup: string | null;
  checkin: string | null;
  feedback: string | null;
};

/** Same encoding as Google Sheets' ENCODEURL: also escapes ! ' ( ) *. */
export function encodeLikeSheets(value: string): string {
  return encodeURIComponent(value).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
}

function withParams(base: string, params: [string, string][]): string | null {
  const b = base.trim();
  if (!b) return null;
  const query = params.map(([k, v]) => `${k}=${v}`).join("&");
  return `${b}${b.includes("?") ? "&" : "?"}${query}`;
}

export function buildEventLinks(event: LinkInput, bases: SurveyBases): EventLinks {
  const id = encodeLikeSheets(event.id);
  const name = encodeLikeSheets(event.name);
  const signupParams: [string, string][] = [
    ["event", id],
    ["name", name],
    ...(event.familyGuests ? ([["family", "1"]] as [string, string][]) : []),
    ...(event.paid ? ([["paid", "1"]] as [string, string][]) : []),
  ];
  const question = event.feedbackQuestion.trim();
  return {
    signup: withParams(bases.signup, signupParams),
    guestSignup: withParams(bases.signup, [...signupParams, ["guest", "1"]]),
    checkin: withParams(bases.checkin, [
      ["event", id],
      ["name", name],
    ]),
    feedback: withParams(bases.feedback, [["event", id], ...(question ? ([["q", encodeLikeSheets(question)]] as [string, string][]) : [])]),
  };
}
