/**
 * The dashboard's only door to stored data. Pages import from "@/lib/data" and
 * never call Google directly, so moving storage (for example to Supabase) only
 * changes files in this folder.
 *
 * Milestone 2 adds: getEvents, getEvent, getSignups, getCheckins, getFeedback, getSuggestions.
 * Milestone 4 adds: createEvent, wrapUpEvent. Milestone 5: updateSuggestionStatus.
 */
export { isSheetConfigured } from "./sheets";
export { SHEET_CACHE_TAG } from "./cache";
export {
  ROLES,
  addUser,
  getUsers,
  normaliseEmail,
  removeUser,
  updateUserRole,
  type AppUser,
  type Role,
} from "./users";
