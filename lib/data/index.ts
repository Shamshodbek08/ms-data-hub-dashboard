/**
 * The dashboard's only door to stored data. Pages import from "@/lib/data" and
 * never call Google directly, so moving storage (for example to Supabase) only
 * changes files in this folder.
 */
export { isSheetConfigured } from "./sheets";
export { SHEET_CACHE_TAG } from "./cache";
export { isTestId } from "./parse";
export { getSettings, type Settings } from "./settings";
export { countEvents, getEvent, getEvents, type EventRecord } from "./events";
export {
  EventWriteError,
  createEvent,
  getExistingEventIds,
  wrapUpEvent,
  updateEventDetails,
  type NewEventInput,
  type WrapUpInput,
  type EventDetailsInput,
} from "./event-writes";
export {
  getCheckins,
  getFeedback,
  getLastUpdated,
  getSignups,
  type Checkin,
  type Feedback,
  type Signup,
} from "./responses";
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
export {
  SUGGESTION_STATUSES,
  SuggestionWriteError,
  getSuggestions,
  updateSuggestionStatus,
  type Suggestion,
  type SuggestionStatus,
} from "./suggestions";
export { EXPORT_TABS, isExportTab, readExportTables, type ExportTab } from "./export";
export { checkHealth, getDataHealth, type HealthIssue } from "./health";
