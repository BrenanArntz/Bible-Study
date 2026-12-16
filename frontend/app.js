import {
  apiRequest,
  BIBLE_CHAPTER_COUNTS as bibleChapterCounts,
  dateKeyInNewYork,
  getImageUrl,
  totalChapterCount,
  scheduledDateForIndex,
  formatCadence,
  normalizeChapterSelections,
  setActiveReaderProfile,
} from "./data.js";
import { VAPID_PUBLIC_KEY } from "./supabase-config.js";
import { supabase } from "./supabase-client.js";

// --- Application state, DOM bindings, and shared reference data ---
const state = {
  folders: [],
  activeFolder: null,
  activeNotePath: null,
  noteIndex: [],
  toastTimer: null,
  activeView: "library",
  noteRawContent: "",
  noteTitle: "",
  noteAttachments: [],
  pendingImageReplacement: null,
  imageActionInProgress: false,
  editorSelection: null,
  passageRequestId: 0,
  paneResize: null,
  heightResize: null,
  userId: null,
  userEmail: null,
  displayName: null,
  selectedBookPlanBooks: [],
  // pending plan to continue from archive
  pendingContinuePlan: null,
  noteDirty: false,
  activeProfileId: null,
  readerProfiles: [],
  readingPlanProfiles: [],
  registeredPartners: [],
  registeredPartnerError: "",
  prayers: [],
  prayerCategories: [],
  prayerSelectedCategories: ["General"],
  prayerConclusionTypes: [],
  prayerRequestId: 0,
  reminderEnabled: false,
};

const elements = {
  navLinks: [...document.querySelectorAll(".nav-link[data-view]")],
  appShell: document.querySelector(".app-shell"),
  libraryView: document.querySelector("#library-view"),
  todayView: document.querySelector("#today-view"),
  statsView: document.querySelector("#stats-view"),
  accountView: document.querySelector("#account-view"),
  libraryGreeting: document.querySelector("#library-greeting"),
  statsRefreshButton: document.querySelector("#stats-refresh-button"),
  statsStatus: document.querySelector("#stats-status"),
  statsSummary: document.querySelector("#stats-summary"),
  statsHeatmap: document.querySelector("#stats-heatmap"),
  statsResetAllButton: document.querySelector("#stats-reset-all-button"),
  prayersView: document.querySelector("#prayers-view"),
  prayerAddToggle: document.querySelector("#prayer-add-toggle"),
  prayerCategoriesToggle: document.querySelector("#prayer-categories-toggle"),
  prayerFormPanel: document.querySelector("#prayer-form-panel"),
  prayerForm: document.querySelector("#prayer-form"),
  prayerEditId: document.querySelector("#prayer-edit-id"),
  prayerFormTitle: document.querySelector("#prayer-form-title"),
  prayerTitle: document.querySelector("#prayer-title"),
  prayerDetails: document.querySelector("#prayer-details"),
  prayerCategoryOptions: document.querySelector("#prayer-category-options"),
  prayerNewCategoryToggle: document.querySelector("#prayer-new-category-toggle"),
  prayerNewCategoryField: document.querySelector("#prayer-new-category-field"),
  prayerNewCategory: document.querySelector("#prayer-new-category"),
  prayerScriptureRef: document.querySelector("#prayer-scripture-ref"),
  prayerShareUsers: document.querySelector("#prayer-share-users"),
  prayerShareUsersHelp: document.querySelector("#prayer-share-users-help"),
  prayerSharedEmail: document.querySelector("#prayer-shared-email"),
  prayerPin: document.querySelector("#prayer-pin"),
  prayerSaveButton: document.querySelector("#prayer-save-button"),
  prayerCancelEdit: document.querySelector("#prayer-cancel-edit"),
  prayerFormMessage: document.querySelector("#prayer-form-message"),
  prayerCategoriesPanel: document.querySelector("#prayer-categories-panel"),
  prayerCategoryForm: document.querySelector("#prayer-category-form"),
  prayerCategoryName: document.querySelector("#prayer-category-name"),
  prayerCategoryList: document.querySelector("#prayer-category-list"),
  prayerCategoryMessage: document.querySelector("#prayer-category-message"),
  prayerFilterCategory: document.querySelector("#prayer-filter-category"),
  prayerSearch: document.querySelector("#prayer-search"),
  prayerSort: document.querySelector("#prayer-sort"),
  prayersStatus: document.querySelector("#prayers-status"),
  activePrayerList: document.querySelector("#active-prayer-list"),
  prayerArchiveCount: document.querySelector("#prayer-archive-count"),
  prayerArchiveConclusionFilter: document.querySelector("#prayer-archive-conclusion-filter"),
  prayerArchiveEmpty: document.querySelector("#prayer-archive-empty"),
  prayerArchiveList: document.querySelector("#prayer-archive-list"),
  prayerPassagePreview: document.querySelector("#prayer-passage-preview"),
  prayerPassageTitle: document.querySelector("#prayer-passage-title"),
  prayerPassageResult: document.querySelector("#prayer-passage-result"),
  prayerPassageClose: document.querySelector("#prayer-passage-close"),
  prayerAnsweredDialog: document.querySelector("#prayer-answered-dialog"),
  prayerAnsweredForm: document.querySelector("#prayer-answered-form"),
  prayerAnsweredId: document.querySelector("#prayer-answered-id"),
  prayerAnsweredDate: document.querySelector("#prayer-answered-date"),
  prayerConclusionPicker: document.querySelector("#prayer-conclusion-picker"),
  prayerConclusionType: document.querySelector("#prayer-conclusion-type"),
  prayerConclusionOptions: document.querySelector("#prayer-conclusion-options"),
  prayerAnswerNote: document.querySelector("#prayer-answer-note"),
  prayerStartRelated: document.querySelector("#prayer-start-related"),
  prayerRelatedFields: document.querySelector("#prayer-related-fields"),
  prayerRelatedTitle: document.querySelector("#prayer-related-title"),
  prayerRelatedDetails: document.querySelector("#prayer-related-details"),
  prayerAnswerMessage: document.querySelector("#prayer-answer-message"),
  prayerAnswerSubmit: document.querySelector("#prayer-answer-submit"),
  prayerAnswerCancel: document.querySelector("#prayer-answer-cancel"),
  pinnedPrayersCard: document.querySelector("#pinned-prayers-card"),
  pinnedPrayersList: document.querySelector("#pinned-prayers-list"),
  statsTestamentProgress: document.querySelector("#stats-testament-progress"),
  statsBookList: document.querySelector("#stats-book-list"),
  folderGrid: document.querySelector("#folder-grid"),
  libraryCount: document.querySelector("#library-count"),
  noteBrowser: document.querySelector("#note-browser"),
  fileList: document.querySelector("#file-list"),
  folderLabel: document.querySelector("#current-folder-label"),
  noteTitle: document.querySelector("#note-title"),
  notePath: document.querySelector("#note-path"),
  editor: document.querySelector("#note-editor"),
  formattingToolbar: document.querySelector("#note-formatting-toolbar"),
  headingFormat: document.querySelector("#note-heading-format"),
  textColor: document.querySelector("#note-text-color"),
  noteReferenceTarget: document.querySelector("#note-reference-target"),
  insertNoteReference: document.querySelector("#insert-note-reference"),
  bibleReferenceInput: document.querySelector("#bible-reference-input"),
  insertBibleReference: document.querySelector("#insert-bible-reference"),
  photosToggle: document.querySelector("#photos-toggle"),
  photosPanel: document.querySelector("#photos-panel"),
  notePhotos: document.querySelector("#note-photos"),
  passageToggle: document.querySelector("#passage-toggle"),
  addNoteImageButton: document.querySelector("#add-note-image-button"),
  noteImageInput: document.querySelector("#note-image-input"),
  passagePanel: document.querySelector("#passage-panel"),
  paneResizer: document.querySelector("#pane-resizer"),
  passageHeightResizer: document.querySelector("#passage-height-resizer"),
  noteHeightResizer: document.querySelector("#note-height-resizer"),
  sourceToggle: document.querySelector("#source-toggle"),
  sourcePanel: document.querySelector("#source-panel"),
  noteSource: document.querySelector("#note-source"),
  saveButton: document.querySelector("#save-button"),
  deleteButton: document.querySelector("#delete-button"),
  refreshButton: document.querySelector("#refresh-button"),
  todayRefreshButton: document.querySelector("#today-refresh-button"),
  todayTitle: document.querySelector("#today-title"),
  todayDate: document.querySelector("#today-date"),
  todayReadingStatus: document.querySelector("#today-reading-status"),
  todayReadingStatusIcon: document.querySelector("#today-reading-status-icon"),
  todayReadingStatusText: document.querySelector("#today-reading-status-text"),
  scheduleDate: document.querySelector("#schedule-date"),
  bookPlanTodayEmpty: document.querySelector("#book-plan-today-empty"),
  bookPlanUpcoming: document.querySelector("#book-plan-upcoming"),
  bookPlanTodayList: document.querySelector("#book-plan-today-list"),
  readingLogsList: document.querySelector("#reading-logs-list"),
  readingLogsEmpty: document.querySelector("#reading-logs-empty"),
  readingLogsTitle: document.querySelector("#logged-readings-title"),
  bookPlanOverdueSection: document.querySelector("#book-plan-overdue-section"),
  bookPlanOverdueList: document.querySelector("#book-plan-overdue-list"),
  quickReadingForm: document.querySelector("#quick-reading-form"),
  quickReadingSelections: document.querySelector("#quick-reading-selections"),
  quickReadingSaveButton: document.querySelector("#quick-reading-save-button"),
  bookPlanProgressLabel: document.querySelector("#book-plan-progress-label"),
  bookPlanProgressPercent: document.querySelector("#book-plan-progress-percent"),
  bookPlanProgressBar: document.querySelector("#book-plan-progress-bar"),
  esvForm: document.querySelector("#esv-form"),
  esvQuery: document.querySelector("#esv-query"),
  esvButton: document.querySelector("#esv-button"),
  esvResult: document.querySelector("#esv-result"),
  toast: document.querySelector("#toast"),
  noteSearchForm: document.querySelector("#note-search-form"),
  searchCount: document.querySelector("#search-count"),
  searchResults: document.querySelector("#search-results"),
  authPanel: document.querySelector("#auth-panel"),
  authForm: document.querySelector("#auth-form"),
  authEmail: document.querySelector("#auth-email"),
  authPassword: document.querySelector("#auth-password"),
  authMessage: document.querySelector("#auth-message"),
  signedInEmail: document.querySelector("#signed-in-email"),
  accountForm: document.querySelector("#account-form"),
  accountName: document.querySelector("#account-name"),
  accountEmail: document.querySelector("#account-email"),
  accountMessage: document.querySelector("#account-message"),
  accountSaveButton: document.querySelector("#account-save-button"),
  reminderToggle: document.querySelector("#reminder-toggle"),
  reminderTestButton: document.querySelector("#reminder-test-button"),
  reminderStatus: document.querySelector("#reminder-status"),
  signoutButton: document.querySelector("#signout-button"),
  todayReaderProfile: document.querySelector("#today-reader-profile"),
  statsReaderProfile: document.querySelector("#stats-reader-profile"),
  managedReaderForm: document.querySelector("#managed-reader-form"),
  managedReaderName: document.querySelector("#managed-reader-name"),
  managedReaderEmails: document.querySelector("#managed-reader-emails"),
  managedReaderSave: document.querySelector("#managed-reader-save"),
  managedReaderMessage: document.querySelector("#managed-reader-message"),
  managedReaderList: document.querySelector("#managed-reader-list"),
  taskSettingsButton: document.querySelector("#today-task-settings-button"),
  taskSettings: document.querySelector("#today-task-settings"),
  taskForm: document.querySelector("#today-task-form"),
  taskEditId: document.querySelector("#task-edit-id"),
  taskType: document.querySelector("#task-type"),
  taskTitle: document.querySelector("#task-title"),
  taskDetails: document.querySelector("#task-details"),
  taskCadenceType: document.querySelector("#task-cadence-type"),
  taskInterval: document.querySelector("#task-interval"),
  taskIntervalField: document.querySelector("#task-interval-field"),
  taskWeekdaysField: document.querySelector("#task-weekdays-field"),
  taskStartDate: document.querySelector("#task-start-date"),
  taskPreviewSummary: document.querySelector("#task-preview-summary"),
  taskDaysAll: document.querySelector("#task-days-all"),
  taskDaysWeekdays: document.querySelector("#task-days-weekdays"),
  taskDaysWeekends: document.querySelector("#task-days-weekends"),
  taskSaveButton: document.querySelector("#task-save-button"),
  taskCancelEdit: document.querySelector("#task-cancel-edit"),
  taskSettingsList: document.querySelector("#task-settings-list"),
  todayTaskList: document.querySelector("#today-task-list"),
  todayTasksEmpty: document.querySelector("#today-tasks-empty"),
  todayTasksTitle: document.querySelector("#today-tasks-title"),
  bookPlanSettingsButton: document.querySelector("#book-plan-settings-button"),
  bookPlanSettings: document.querySelector("#book-plan-settings"),
  bookPlanForm: document.querySelector("#book-plan-form"),
  bookPlanEditId: document.querySelector("#book-plan-edit-id"),
  bookPlanTitle: document.querySelector("#book-plan-title"),
  bookPlanMode: document.querySelector("#book-plan-mode"),
  bookPlanBooks: document.querySelector("#book-plan-books"),
  bookPlanBooksField: document.querySelector("#book-plan-books-field"),
  bookPlanBookSelect: document.querySelector("#book-plan-book-select"),
  bookPlanAddBookButton: document.querySelector("#book-plan-add-book-button"),
  bookPlanSelectedBooks: document.querySelector("#book-plan-selected-books"),
  bookPlanSelections: document.querySelector("#book-plan-selections"),
  bookPlanSelectionsField: document.querySelector("#book-plan-selections-field"),
  bookPlanChapters: document.querySelector("#book-plan-chapters"),
  bookPlanCadenceType: document.querySelector("#book-plan-cadence-type"),
  bookPlanInterval: document.querySelector("#book-plan-interval"),
  bookPlanIntervalField: document.querySelector("#book-plan-interval-field"),
  bookPlanWeekdaysField: document.querySelector("#book-plan-weekdays-field"),
  bookPlanStartDate: document.querySelector("#book-plan-start-date"),
  bookPlanPartnerProfiles: document.querySelector("#book-plan-partner-profiles"),
  bookPlanPartnerHelp: document.querySelector("#book-plan-partner-help"),
  bookPlanPreview: document.querySelector("#book-plan-preview"),
  bookPlanPreviewSummary: document.querySelector("#book-plan-preview-summary"),
  bookPlanPreviewFinish: document.querySelector("#book-plan-preview-finish"),
  bookPlanDaysAll: document.querySelector("#book-plan-days-all"),
  bookPlanDaysWeekdays: document.querySelector("#book-plan-days-weekdays"),
  bookPlanDaysWeekends: document.querySelector("#book-plan-days-weekends"),
  bookPlanCancel: document.querySelector("#book-plan-cancel"),
  bookPlanSaveButton: document.querySelector("#book-plan-save-button"),
  bookPlanList: document.querySelector("#book-plan-list"),
  bookPlansEmpty: document.querySelector("#book-plans-empty"),
  completedPlansCount: document.querySelector("#completed-plans-count"),
  completedPlansEmpty: document.querySelector("#completed-plans-empty"),
  completedPlansList: document.querySelector("#completed-plans-list"),
  // Continue plan dialog elements
  continuePlanDialog: document.querySelector("#continue-plan-dialog"),
  continuePlanForm: document.querySelector("#continue-plan-form"),
  continuePlanTitle: document.querySelector("#continue-plan-title"),
  continuePlanScope: document.querySelector("#continue-plan-scope"),
  continuePlanDate: document.querySelector("#continue-plan-date"),
  continuePlanSubmit: document.querySelector("#continue-plan-submit"),
  continuePlanClose: document.querySelector("#continue-plan-close"),
  // End of dialog elements
};

elements.authForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const email = elements.authEmail.value.trim();
  const password = elements.authPassword.value;
  elements.authMessage.textContent = "Signing in…";
  try {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    elements.authForm.reset();
    elements.authMessage.textContent = "Signed in.";
  } catch (error) {
    elements.authMessage.textContent = error.message;
  }
});

elements.accountForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const displayName = elements.accountName.value.trim();
  if (!displayName || displayName.length > 80) {
    elements.accountMessage.textContent = "Enter a name between 1 and 80 characters.";
    return;
  }
  elements.accountSaveButton.disabled = true;
  elements.accountMessage.textContent = "Saving your name…";
  try {
    if (!state.userId) throw new Error("Sign in to update your account name.");
    const { data, error } = await supabase.from("study_user_profiles")
      .upsert({ user_id: state.userId, display_name: displayName }, { onConflict: "user_id" })
      .select("display_name")
      .single();
    if (error) throw error;
    syncAccountProfile(data.display_name, state.userEmail);
    elements.accountMessage.textContent = "Your account name was saved.";
  } catch (error) {
    elements.accountMessage.textContent = `Could not save your name: ${error.message}`;
  } finally {
    elements.accountSaveButton.disabled = false;
  }
});

elements.reminderToggle.addEventListener("click", async () => {
  elements.reminderToggle.disabled = true;
  elements.reminderTestButton.disabled = true;
  try {
    if (state.reminderEnabled) {
      await disableReadingReminder();
    } else {
      await enableReadingReminder();
    }
  } catch (error) {
    elements.reminderStatus.textContent = `Could not update reading reminder: ${error.message}`;
  } finally {
    updateReminderControls();
  }
});

elements.reminderTestButton.addEventListener("click", async () => {
  elements.reminderTestButton.disabled = true;
  elements.reminderStatus.textContent = "Sending a test notification…";
  try {
    const { data, error } = await supabase.functions.invoke("send-reading-reminders", {
      body: { test: true },
    });
    if (error) throw error;
    if (data.failed) throw new Error("The push service could not deliver the test notification.");
    elements.reminderStatus.textContent = data.sent
      ? "Test notification sent."
      : data.expired
        ? "This push subscription expired. Enable the reminder again to subscribe this browser."
        : "No enabled push subscription was found for this browser.";
  } catch (error) {
    elements.reminderStatus.textContent = `Could not send test notification: ${error.message}`;
  } finally {
    updateReminderControls();
  }
});



const folderSymbols = {
  exegesis: "⌕",
  topics: "◇",
  "church-history": "◷",
  daily: "☼",
};

const bibleBookNames = [
  "Song of Solomon", "Song of Songs", "1 Thessalonians", "2 Thessalonians",
  "1 Corinthians", "2 Corinthians", "1 Chronicles", "2 Chronicles",
  "1 Timothy", "2 Timothy", "1 Samuel", "2 Samuel", "1 Kings", "2 Kings",
  "1 Peter", "2 Peter", "1 John", "2 John", "3 John",
  "Genesis", "Gen\\.?", "Exodus", "Exod\\.?", "Ex\\.?", "Leviticus", "Lev\\.?",
  "Numbers", "Num\\.?", "Deuteronomy", "Deut\\.?", "Joshua", "Josh\\.?",
  "Judges", "Judg\\.?", "Ruth", "Ezra", "Nehemiah", "Neh\\.?", "Esther", "Job",
  "Psalms?", "Ps\\.?", "Proverbs", "Prov\\.?", "Ecclesiastes", "Eccl\\.?",
  "Isaiah", "Isa\\.?", "Is\\.?", "Jeremiah", "Jer\\.?", "Lamentations", "Lam\\.?",
  "Ezekiel", "Ezek\\.?", "Daniel", "Dan\\.?", "Hosea", "Hos\\.?", "Joel", "Amos",
  "Obadiah", "Obad\\.?", "Jonah", "Micah", "Mic\\.?", "Nahum", "Nah\\.?",
  "Habakkuk", "Hab\\.?", "Zephaniah", "Zeph\\.?", "Haggai", "Hag\\.?",
  "Zechariah", "Zech\\.?", "Malachi", "Mal\\.?", "Matthew", "Matt?\\.?", "Mark",
  "Mk\\.?", "Luke", "Lk\\.?", "John", "Jn\\.?", "Acts", "Romans", "Rom\\.?",
  "Galatians", "Gal\\.?", "Ephesians", "Eph\\.?", "Philippians", "Phil\\.?",
  "Colossians", "Col\\.?", "Hebrews", "Heb\\.?", "James", "Jas\\.?",
  "Philemon", "Phlm\\.?", "Jude", "Revelation", "Rev\\.?",
  "1\\s*Sam\\.?", "2\\s*Sam\\.?", "1\\s*Kgs\\.?", "2\\s*Kgs\\.?",
  "1\\s*Chr\\.?", "2\\s*Chr\\.?", "1\\s*Cor\\.?", "2\\s*Cor\\.?",
  "1\\s*Thess\\.?", "2\\s*Thess\\.?", "1\\s*Tim\\.?", "2\\s*Tim\\.?",
  "1\\s*Pet\\.?", "2\\s*Pet\\.?", "1\\s*Jn\\.?", "2\\s*Jn\\.?", "3\\s*Jn\\.?",
].sort((left, right) => right.length - left.length);
const bibleReferencePattern = new RegExp(
  `\\b(${bibleBookNames.join("|")})(?![a-z])\\s+(\\d{1,3}(?:\\s*[,/]\\s*\\d{1,3}(?!\\s*:))?(?:\\s*:\\s*\\d+(?:\\s*[-–]\\s*\\d+)?)?)`,
  "i",
);
const bibleBookOnlyPattern = new RegExp(`\\b(${bibleBookNames.join("|")})(?![a-z])`, "i");
const bibleReferenceMatcher = new RegExp(bibleReferencePattern.source, "gi");
const bibleBookDisplayNames = new Map([
  ["gen", "Genesis"],
  ["exod", "Exodus"],
  ["ex", "Exodus"],
  ["lev", "Leviticus"],
  ["num", "Numbers"],
  ["deut", "Deuteronomy"],
  ["josh", "Joshua"],
  ["judg", "Judges"],
  ["neh", "Nehemiah"],
  ["psalm", "Psalms"],
  ["ps", "Psalms"],
  ["prov", "Proverbs"],
  ["eccl", "Ecclesiastes"],
  ["isa", "Isaiah"],
  ["is", "Isaiah"],
  ["jer", "Jeremiah"],
  ["lam", "Lamentations"],
  ["ezek", "Ezekiel"],
  ["dan", "Daniel"],
  ["hos", "Hosea"],
  ["mic", "Micah"],
  ["nah", "Nahum"],
  ["hab", "Habakkuk"],
  ["zeph", "Zephaniah"],
  ["hag", "Haggai"],
  ["zech", "Zechariah"],
  ["mat", "Matthew"],
  ["matt", "Matthew"],
  ["mk", "Mark"],
  ["lk", "Luke"],
  ["rom", "Romans"],
  ["jn", "John"],
  ["john", "John"],
  ["gal", "Galatians"],
  ["eph", "Ephesians"],
  ["ephesians", "Ephesians"],
  ["phil", "Philippians"],
  ["col", "Colossians"],
  ["heb", "Hebrews"],
  ["jas", "James"],
  ["phlm", "Philemon"],
  ["rev", "Revelation"],
  ["1 sam", "1 Samuel"],
  ["2 sam", "2 Samuel"],
  ["1 kgs", "1 Kings"],
  ["2 kgs", "2 Kings"],
  ["1 chr", "1 Chronicles"],
  ["2 chr", "2 Chronicles"],
  ["1 cor", "1 Corinthians"],
  ["2 cor", "2 Corinthians"],
  ["1 thess", "1 Thessalonians"],
  ["2 thess", "2 Thessalonians"],
  ["1 tim", "1 Timothy"],
  ["2 tim", "2 Timothy"],
  ["1 pet", "1 Peter"],
  ["2 pet", "2 Peter"],
  ["1 jn", "1 John"],
  ["2 jn", "2 John"],
  ["3 jn", "3 John"],
]);
// --- Shared notifications, folder browser, and library loading ---
async function requestJson(url, options = {}) {
  return apiRequest(url, options);
}

function showToast(message, isError = false) {
  window.clearTimeout(state.toastTimer);
  elements.toast.textContent = message;
  elements.toast.classList.toggle("error", isError);
  elements.toast.classList.add("visible");
  state.toastTimer = window.setTimeout(() => {
    elements.toast.classList.remove("visible");
  }, 3000);
}

function renderFolderCards() {
  elements.folderGrid.replaceChildren();
  for (const folder of state.folders) {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "folder-card";
    card.dataset.folder = folder.key;
    card.classList.toggle("selected", state.activeFolder === folder.key);

    const symbol = document.createElement("span");
    symbol.className = "folder-symbol";
    symbol.setAttribute("aria-hidden", "true");
    symbol.textContent = folderSymbols[folder.key] || "◇";
    const title = document.createElement("strong");
    title.textContent = folder.name;
    const count = document.createElement("small");
    count.textContent = `${folder.count} ${folder.count === 1 ? "note" : "notes"}`;
    card.append(symbol, title, count);
    card.addEventListener("click", () => selectFolder(folder.key));
    elements.folderGrid.append(card);
  }
  const total = state.folders.reduce((sum, folder) => sum + folder.count, 0);
  elements.libraryCount.textContent = `${total} ${total === 1 ? "note" : "notes"} across ${state.folders.length} folders`;
}

function selectFolder(key) {
  state.activeFolder = key;
  const folder = state.folders.find((item) => item.key === key);
  if (!folder) return;
  state.noteIndex = folder.files || [];
  elements.folderLabel.textContent = folder.name.toUpperCase();
  renderFolderCards();
  renderFileList(folder);
}

function renderFileList(folder) {
  elements.fileList.replaceChildren();
  const heading = document.createElement("p");
  heading.className = "file-list-heading";
  heading.textContent = folder.name;
  elements.fileList.append(heading);

  if (!folder.files?.length) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = "No notes in this folder yet.";
    elements.fileList.append(empty);
    return;
  }

  for (const note of folder.files) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "file-item";
    button.classList.toggle("active", state.activeNotePath === note.path);
    button.textContent = note.name;
    button.title = note.path;
    button.addEventListener("click", () => openNote(note.path));
    elements.fileList.append(button);
  }
}

function renderVault(payload) {
  state.folders = payload.folders || [];
  updateNoteReferenceOptions();
  renderFolderCards();
  if (!state.activeFolder && state.folders.length) {
    selectFolder("exegesis");
  } else if (state.activeFolder) {
    selectFolder(state.activeFolder);
  }
}

function updateNoteReferenceOptions() {
  const selectedPath = elements.noteReferenceTarget.value;
  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = "Choose a note…";
  elements.noteReferenceTarget.replaceChildren(placeholder);

  const notes = state.folders.flatMap((folder) => (
    (folder.files || [])
      .filter((note) => note.path !== state.activeNotePath)
      .map((note) => ({ folder, note }))
  ));
  for (const { folder, note } of notes) {
    const option = document.createElement("option");
    option.value = note.path;
    option.textContent = `${folder.name} · ${note.name.replace(/\.md$/i, "")}`;
    elements.noteReferenceTarget.append(option);
  }
  elements.noteReferenceTarget.value = notes.some(({ note }) => note.path === selectedPath)
    ? selectedPath
    : "";
  elements.noteReferenceTarget.disabled = notes.length === 0;
}

async function loadVault() {
  try {
    renderVault(await requestJson("/api/folders"));
    return true;
  } catch (error) {
    elements.libraryCount.textContent = "Could not load vault";
    showToast(error.message, true);
    return false;
  }
}

async function refreshLibrary() {
  elements.refreshButton.disabled = true;
  elements.refreshButton.textContent = "Refreshing…";
  try {
    if (await loadVault()) showToast("Library refreshed.");
  } catch (error) {
    showToast(error.message, true);
  } finally {
    elements.refreshButton.disabled = false;
    elements.refreshButton.textContent = "Refresh library";
  }
}

async function openNote(path) {
  if (state.noteDirty && state.activeNotePath && state.activeNotePath !== path) {
    if (!window.confirm("Discard unsaved changes and open another note?")) return;
  }
  try {
    const note = await requestJson(`/api/note/${encodePath(path)}`);
    state.activeNotePath = note.path;
    state.editorSelection = null;
    elements.formattingToolbar.hidden = false;
    updateNoteReferenceOptions();
    const title = note.title || path.split("/").at(-1).replace(/\.md$/i, "");
    state.noteRawContent = note.content;
    state.noteTitle = title;
    state.noteAttachments = extractNoteAttachments(note.content);
    elements.notePath.textContent = note.path.split("/").slice(0, -1).join(" / ").toUpperCase();
    elements.noteTitle.value = title;
    elements.noteTitle.disabled = false;
    elements.passageToggle.hidden = false;
    elements.addNoteImageButton.hidden = false;
    const reference = resolveBibleReference(note);
    elements.esvQuery.value = reference;
    elements.esvResult.replaceChildren();
    elements.esvResult.hidden = !reference;
    setPassagePanelVisible(true);
    if (reference) {
      lookupEsvReference(reference);
    } else {
      state.passageRequestId += 1;
      elements.esvButton.disabled = false;
    }
    elements.editor.contentEditable = "true";
    elements.editor.setAttribute("aria-disabled", "false");
    elements.saveButton.disabled = false;
    elements.deleteButton.disabled = false;
    elements.deleteButton.hidden = false;
    renderEditableNote(getEditableMarkdown(note.content));
    await renderPhotos();
    elements.photosToggle.hidden = state.noteAttachments.length === 0;
    elements.photosPanel.hidden = true;
    elements.photosToggle.textContent = `Show photos (${state.noteAttachments.length})`;
    elements.sourceToggle.hidden = false;
    elements.sourcePanel.hidden = true;
    elements.sourceToggle.textContent = "Show note source";
    elements.noteSource.value = note.content;
    state.noteDirty = false;
    const folderKey = note.path.split("/")[0];
    const folder = state.folders.find((item) => item.key === folderKey);
    if (folder) {
      state.activeFolder = folderKey;
      elements.folderLabel.textContent = folder.name.toUpperCase();
      renderFolderCards();
      renderFileList(folder);
    }
  } catch (error) {
    showToast(error.message, true);
  }
}

// --- Bible reference matching and cross-reference navigation ---
function findBibleReference(text) {
  const match = text.match(bibleReferencePattern);
  if (!match) return "";
  const displayName = normalizeBibleBook(match[1]);
  const passageMatch = match[2].match(
    /^(\d{1,3})(?:\s*[,/]\s*(\d{1,3})(?!\s*:))?(?:\s*:\s*(\d+)(?:\s*[-–]\s*(\d+))?)?$/,
  );
  const chapterCount = bibleChapterCounts.get(displayName.toLowerCase());
  if (!passageMatch || !chapterCount) return "";
  const firstChapter = Number(passageMatch[1]);
  const lastChapter = Number(passageMatch[2] || passageMatch[1]);
  if (firstChapter < 1 || lastChapter < firstChapter || lastChapter > chapterCount) return "";
  const firstVerse = Number(passageMatch[3] || 0);
  const lastVerse = Number(passageMatch[4] || passageMatch[3] || 0);
  if (passageMatch[3] && (firstVerse < 1 || lastVerse < firstVerse)) return "";
  const passage = match[2]
    .replace(/\s+/g, " ")
    .replace(/\s*:\s*/g, ":")
    .replace(/\s*[,/]\s*/g, "-")
    .replace(/\s*([–-])\s*/g, "$1")
    .trim();
  return `${displayName} ${passage}`;
}

function normalizeBibleBook(book) {
  const normalized = book.replace(/\s+/g, " ").replace(/\./g, "").trim();
  return bibleBookDisplayNames.get(normalized.toLowerCase()) || normalized;
}

function findBibleBook(text) {
  const match = text.match(bibleBookOnlyPattern);
  return match ? normalizeBibleBook(match[1]) : "";
}

function activeNoteBibleBook() {
  const reference = state.noteRawContent.match(/^reference:\s*(.+)$/m)?.[1] || "";
  for (const candidate of [reference, state.noteTitle]) {
    const passage = findBibleReference(candidate);
    const book = passage.match(/^(.+?)\s+\d/);
    if (book) return book[1];
    const titleBook = findBibleBook(candidate);
    if (titleBook) return titleBook;
  }
  return "";
}

function findAutomaticReferences(text, noteBook = activeNoteBibleBook()) {
  const matches = [];
  for (const match of text.matchAll(new RegExp(bibleReferenceMatcher.source, "gi"))) {
    const reference = findBibleReference(match[0]);
    if (!reference) {
      matches.push({
        start: match.index,
        end: match.index + match[0].length,
        type: "invalid-bible",
      });
      continue;
    }
    matches.push({
      start: match.index,
      end: match.index + match[0].length,
      label: match[0],
      type: "bible",
      target: reference,
    });
  }

  for (const match of text.matchAll(/(?<![\w:])(\d{1,3}\s*:\s*\d+(?:\s*[-–]\s*\d+)?)(?![\d:])/g)) {
    matches.push({
      start: match.index,
      end: match.index + match[0].length,
      label: match[0],
      type: "short-bible",
      target: match[0].replace(/\s+/g, ""),
    });
  }

  const identifiers = new Map();
  for (const note of state.folders.flatMap((folder) => folder.files || [])) {
    const identifier = String(
      note.identifier || note.name.match(/(?<![A-Z0-9])((?:CH|[ET])\d{3})(?!\d)/i)?.[1] || "",
    ).toUpperCase();
    if (!/^(?:CH|[ET])\d{3}$/i.test(identifier)) continue;
    identifiers.set(identifier, identifiers.has(identifier) ? null : note);
  }
  for (const [identifier, note] of identifiers) {
    if (!note || note.path === state.activeNotePath) continue;
    const pattern = new RegExp(`(?<![A-Z0-9])(${identifier})(?![A-Z0-9])`, "gi");
    for (const match of text.matchAll(pattern)) {
      matches.push({
        start: match.index,
        end: match.index + match[0].length,
        label: match[0],
        type: "note",
        target: note.path,
      });
    }
  }

  matches.sort((left, right) => left.start - right.start || right.end - left.end);
  let cursor = 0;
  const references = [];
  for (const match of matches) {
    if (match.start < cursor) continue;
    if (match.type === "invalid-bible") {
      cursor = match.end;
      continue;
    }
    if (match.type === "short-bible") {
      if (!noteBook) continue;
      const reference = findBibleReference(`${noteBook} ${match.target}`);
      if (!reference) continue;
      match.target = reference;
    }
    references.push(match);
    cursor = match.end;
  }
  return references;
}

function resolveBibleReference(note) {
  for (const candidate of [note.reference, note.title, note.content]) {
    if (typeof candidate !== "string") continue;
    const reference = findBibleReference(candidate);
    if (reference) return reference;
  }
  return "";
}

// --- Passage panel and resizable editor panes ---
function setPassagePanelVisible(visible) {
  elements.passagePanel.hidden = !visible;
  elements.paneResizer.hidden = !visible;
  elements.noteBrowser.classList.toggle("passage-open", visible);
  elements.appShell.classList.toggle("passage-open", visible);
  elements.passageToggle.textContent = visible ? "Hide Bible passage" : "Show Bible passage";
  if (visible) updatePaneResizeValue();
}

function paneWidths() {
  const noteWidth = elements.editor.getBoundingClientRect().width;
  const passageWidth = elements.passagePanel.getBoundingClientRect().width;
  return { noteWidth, totalWidth: noteWidth + passageWidth };
}

function resizePanes(noteWidth) {
  const { totalWidth } = paneWidths();
  const narrowLayout = window.matchMedia("(max-width: 820px)").matches;
  const minNoteWidth = narrowLayout ? 220 : 280;
  const minPassageWidth = narrowLayout ? 240 : 270;
  const maxNoteWidth = Math.max(minNoteWidth, totalWidth - minPassageWidth);
  const nextNoteWidth = Math.max(minNoteWidth, Math.min(noteWidth, maxNoteWidth));
  const nextPassageWidth = Math.max(minPassageWidth, totalWidth - nextNoteWidth);

  elements.noteBrowser.style.setProperty("--note-pane-track", `${nextNoteWidth}fr`);
  elements.noteBrowser.style.setProperty("--passage-pane-track", `${nextPassageWidth}fr`);
  elements.paneResizer.setAttribute(
    "aria-valuenow",
    String(Math.round((nextNoteWidth / (nextNoteWidth + nextPassageWidth)) * 100)),
  );
}

function updatePaneResizeValue() {
  const { noteWidth, totalWidth } = paneWidths();
  if (totalWidth > 0) {
    elements.paneResizer.setAttribute("aria-valuenow", String(Math.round((noteWidth / totalWidth) * 100)));
  }
}

function stopPaneResize(event) {
  if (!state.paneResize || state.paneResize.pointerId !== event.pointerId) return;
  elements.paneResizer.classList.remove("dragging");
  if (elements.paneResizer.hasPointerCapture(event.pointerId)) {
    elements.paneResizer.releasePointerCapture(event.pointerId);
  }
  state.paneResize = null;
}

elements.paneResizer.addEventListener("pointerdown", (event) => {
  if (event.pointerType === "mouse" && event.button !== 0) return;
  const { noteWidth } = paneWidths();
  state.paneResize = { pointerId: event.pointerId, startX: event.clientX, startWidth: noteWidth };
  elements.paneResizer.setPointerCapture(event.pointerId);
  elements.paneResizer.classList.add("dragging");
  event.preventDefault();
});
elements.paneResizer.addEventListener("pointermove", (event) => {
  if (!state.paneResize || state.paneResize.pointerId !== event.pointerId) return;
  resizePanes(state.paneResize.startWidth + event.clientX - state.paneResize.startX);
});
elements.paneResizer.addEventListener("pointerup", stopPaneResize);
elements.paneResizer.addEventListener("pointercancel", stopPaneResize);
elements.paneResizer.addEventListener("keydown", (event) => {
  if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
  event.preventDefault();
  const { noteWidth, totalWidth } = paneWidths();
  const minNoteWidth = window.matchMedia("(max-width: 820px)").matches ? 220 : 280;
  const minPassageWidth = window.matchMedia("(max-width: 820px)").matches ? 240 : 270;
  if (event.key === "Home") {
    resizePanes(minNoteWidth);
  } else if (event.key === "End") {
    resizePanes(totalWidth - minPassageWidth);
  } else {
    resizePanes(noteWidth + (event.key === "ArrowRight" ? 24 : -24));
  }
});

function heightResizeElements(target) {
  return target === "note"
    ? { panel: elements.noteBrowser, handle: elements.noteHeightResizer }
    : { panel: elements.passagePanel, handle: elements.passageHeightResizer };
}

function resizeHeight(target, height) {
  const { panel, handle } = heightResizeElements(target);
  const minHeight = target === "note" ? 480 : 280;
  const maxHeight = target === "note"
    ? Math.max(minHeight, Math.floor(window.innerHeight * 0.9))
    : elements.noteBrowser.clientHeight;
  const nextHeight = Math.max(minHeight, Math.min(height, maxHeight));
  panel.style.height = `${nextHeight}px`;
  if (target === "passage") panel.style.alignSelf = "start";
  handle.setAttribute("aria-valuemax", String(maxHeight));
  handle.setAttribute("aria-valuenow", String(Math.round(nextHeight)));
}

function beginHeightResize(event, target) {
  if (event.pointerType === "mouse" && event.button !== 0) return;
  const { panel, handle } = heightResizeElements(target);
  state.heightResize = {
    pointerId: event.pointerId,
    target,
    startY: event.clientY,
    startHeight: panel.getBoundingClientRect().height,
  };
  handle.setPointerCapture(event.pointerId);
  handle.classList.add("dragging");
  event.preventDefault();
}

function moveHeightResize(event) {
  const resize = state.heightResize;
  if (!resize || resize.pointerId !== event.pointerId) return;
  resizeHeight(resize.target, resize.startHeight + event.clientY - resize.startY);
}

function stopHeightResize(event) {
  const resize = state.heightResize;
  if (!resize || resize.pointerId !== event.pointerId) return;
  const { handle } = heightResizeElements(resize.target);
  handle.classList.remove("dragging");
  if (handle.hasPointerCapture(event.pointerId)) {
    handle.releasePointerCapture(event.pointerId);
  }
  state.heightResize = null;
}

function handleHeightResizeKey(event, target) {
  if (!["ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) return;
  event.preventDefault();
  const { panel } = heightResizeElements(target);
  const minHeight = target === "note" ? 480 : 280;
  const maxHeight = target === "note"
    ? Math.max(minHeight, Math.floor(window.innerHeight * 0.9))
    : elements.noteBrowser.clientHeight;
  const currentHeight = panel.getBoundingClientRect().height;
  const nextHeight = event.key === "Home"
    ? minHeight
    : event.key === "End"
      ? maxHeight
      : currentHeight + (event.key === "ArrowDown" ? 24 : -24);
  resizeHeight(target, nextHeight);
}

for (const [handle, target] of [
  [elements.noteHeightResizer, "note"],
  [elements.passageHeightResizer, "passage"],
]) {
  handle.addEventListener("pointerdown", (event) => beginHeightResize(event, target));
  handle.addEventListener("pointermove", moveHeightResize);
  handle.addEventListener("pointerup", stopHeightResize);
  handle.addEventListener("pointercancel", stopHeightResize);
  handle.addEventListener("keydown", (event) => handleHeightResizeKey(event, target));
}

// --- Note search and search-result actions ---
async function searchNotes(event) {
  event.preventDefault();
  const formData = new FormData(elements.noteSearchForm);
  const params = new URLSearchParams();
  for (const [key, value] of formData.entries()) {
    if (value) params.set(key, value);
  }
  elements.searchCount.textContent = "Searching…";
  elements.searchResults.replaceChildren();
  try {
    const payload = await requestJson(`/api/search/notes?${params}`);
    const items = payload.items || [];
    elements.searchCount.textContent = `${payload.total} ${payload.total === 1 ? "note" : "notes"}`;
    if (!items.length) {
      const empty = document.createElement("p");
      empty.className = "empty-state";
      empty.textContent = "No notes match those search terms and filters.";
      elements.searchResults.append(empty);
      return;
    }
    for (const item of items) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "search-result";
      button.dataset.path = item.path;
      const title = document.createElement("strong");
      title.textContent = item.title;
      const details = document.createElement("span");
      const metadata = [item.category_name, item.identifier, formatDate(item.date)].filter(Boolean);
      details.textContent = metadata.join(" · ");
      const snippet = document.createElement("small");
      snippet.textContent = item.snippet;
      button.append(title, details, snippet);
      button.addEventListener("click", () => openNote(item.path));
      elements.searchResults.append(button);
    }
  } catch (error) {
    elements.searchCount.textContent = "Search failed";
    const message = document.createElement("p");
    message.className = "empty-state";
    message.textContent = error.message;
    elements.searchResults.append(message);
  }
}

function removeDeletedSearchResult(path) {
  const result = [...elements.searchResults.querySelectorAll(".search-result")]
    .find((item) => item.dataset.path === path);
  if (!result) return;

  result.remove();
  const count = Number(elements.searchCount.textContent.match(/^\d+/)?.[0]);
  if (Number.isFinite(count)) {
    const remaining = Math.max(0, count - 1);
    elements.searchCount.textContent = `${remaining} ${remaining === 1 ? "note" : "notes"}`;
  }
  if (!elements.searchResults.querySelector(".search-result")) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = "No notes match those search terms and filters.";
    elements.searchResults.replaceChildren(empty);
  }
}

function encodePath(path) {
  return path.split("/").map(encodeURIComponent).join("/");
}

// --- Rich-text editor selection and formatting commands ---
function rememberEditorSelection() {
  const selection = window.getSelection();
  if (
    selection?.rangeCount
    && elements.editor.contains(selection.anchorNode)
    && elements.editor.contains(selection.focusNode)
  ) {
    state.editorSelection = selection.getRangeAt(0).cloneRange();
  }
}

document.addEventListener("selectionchange", rememberEditorSelection);

function restoreEditorSelection() {
  const selection = window.getSelection();
  if (!selection) return null;
  elements.editor.focus();
  if (state.editorSelection && elements.editor.contains(state.editorSelection.commonAncestorContainer)) {
    selection.removeAllRanges();
    selection.addRange(state.editorSelection);
  }
  return selection.rangeCount
    && elements.editor.contains(selection.anchorNode)
    && elements.editor.contains(selection.focusNode)
    ? selection
    : null;
}

function editorBlockFor(node) {
  const element = node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement;
  return element?.closest("p, li, h1, h2, h3, blockquote") || null;
}

function editorBlockAtBoundary(container, offset, isEnd) {
  if (container !== elements.editor) return editorBlockFor(container);
  const child = elements.editor.childNodes[isEnd ? offset - 1 : offset];
  return child instanceof Element && child.matches("p, li, h1, h2, h3, blockquote")
    ? child
    : null;
}

function normalizeInlineRange(range) {
  const startBlock = editorBlockAtBoundary(range.startContainer, range.startOffset, false);
  const endBlock = editorBlockAtBoundary(range.endContainer, range.endOffset, true);
  if (startBlock && endBlock && startBlock !== endBlock) return null;
  const block = startBlock || endBlock;
  if (block && range.startContainer === elements.editor) range.setStart(block, 0);
  if (block && range.endContainer === elements.editor) range.setEnd(block, block.childNodes.length);
  if (range.cloneContents().querySelector("p, li, h1, h2, h3, blockquote, ul, ol, div")) return null;
  return range;
}

function wrapEditorSelection(tagName, color = "") {
  const selection = restoreEditorSelection();
  if (!selection?.rangeCount || selection.isCollapsed) {
    showToast("Select text in the note first.", true);
    return;
  }
  const range = normalizeInlineRange(selection.getRangeAt(0).cloneRange());
  if (!range) {
    showToast("Select text within one paragraph or list item.", true);
    return;
  }
  const wrapper = document.createElement(tagName);
  if (tagName === "span") {
    wrapper.style.color = color;
    wrapper.dataset.textColor = color.toLowerCase();
  }
  wrapper.append(range.extractContents());
  range.insertNode(wrapper);
  const formattedRange = document.createRange();
  formattedRange.selectNodeContents(wrapper);
  selection.removeAllRanges();
  selection.addRange(formattedRange);
  state.editorSelection = formattedRange.cloneRange();
}

function insertEditorReference(target, label, isBibleReference = false) {
  const selection = restoreEditorSelection();
  if (!selection?.rangeCount) {
    showToast("Click in the note where you want to insert the cross-reference.", true);
    return;
  }
  const originalRange = selection.getRangeAt(0);
  const range = originalRange.collapsed
    ? originalRange.cloneRange()
    : normalizeInlineRange(originalRange.cloneRange());
  if (!range) {
    showToast("Select reference text within one paragraph or list item.", true);
    return;
  }
  const selectedLabel = range.toString().replace(/\s+/g, " ").trim();
  const linkLabel = selectedLabel || label;
  const link = document.createElement("span");
  link.className = "wiki-link";
  link.contentEditable = "false";
  link.textContent = linkLabel;
  if (isBibleReference) {
    link.classList.add("bible-link");
    link.dataset.bibleref = target.slice("bible:".length);
    link.title = `Look up ${link.dataset.bibleref}`;
  } else {
    link.dataset.wikilink = `${target}|${linkLabel}`;
    link.title = `Open note ${linkLabel}`;
  }
  link.addEventListener("click", () => followWikilink(target));
  range.deleteContents();
  range.insertNode(link);
  const caret = document.createRange();
  caret.setStartAfter(link);
  caret.collapse(true);
  selection.removeAllRanges();
  selection.addRange(caret);
  state.editorSelection = caret.cloneRange();
}

function applyEditorList(tagName) {
  const selection = restoreEditorSelection();
  if (!selection?.rangeCount) {
    showToast("Click in the note where you want the list.", true);
    return;
  }
  const range = selection.getRangeAt(0);
  const startBlock = editorBlockAtBoundary(range.startContainer, range.startOffset, false);
  const endBlock = editorBlockAtBoundary(range.endContainer, range.endOffset, true);
  if (startBlock && endBlock && startBlock !== endBlock) {
    showToast("Format one paragraph or list item at a time.", true);
    return;
  }
  const block = startBlock || endBlock;
  if (!block) {
    showToast("Click in a paragraph or list item first.", true);
    return;
  }
  if (block.closest("blockquote")) {
    showToast("Lists inside quotations are not supported.", true);
    return;
  }

  const currentList = block.tagName === "LI" ? block.parentElement : null;
  let targetBlock = block;
  if (currentList?.tagName.toLowerCase() === tagName) {
    const paragraphs = [...currentList.children].map((item) => {
      const paragraph = document.createElement("p");
      while (item.firstChild) paragraph.append(item.firstChild);
      return paragraph;
    });
    currentList.replaceWith(...paragraphs);
    targetBlock = paragraphs[0];
  } else if (currentList) {
    const convertedList = document.createElement(tagName);
    while (currentList.firstChild) convertedList.append(currentList.firstChild);
    currentList.replaceWith(convertedList);
  } else {
    const list = document.createElement(tagName);
    const item = document.createElement("li");
    while (block.firstChild) item.append(block.firstChild);
    list.append(item);
    block.replaceWith(list);
    targetBlock = item;
  }

  if (targetBlock) {
    const targetRange = document.createRange();
    targetRange.selectNodeContents(targetBlock);
    selection.removeAllRanges();
    selection.addRange(targetRange);
    state.editorSelection = targetRange.cloneRange();
  }
}

// --- Markdown parsing, rendering, and editor serialization ---
function extractNoteAttachments(content) {
  const attachments = new Map();
  const pattern = /!\[([^\]]*)\]\(([^)]+)\)/g;
  for (const match of content.matchAll(pattern)) {
    const upload = match[2].match(/(?:^|\/)_uploads\/([A-Za-z0-9._-]+)$/);
    if (!upload) continue;
    attachments.set(upload[1], {
      filename: upload[1],
      alt: match[1] || "Uploaded handwritten page",
      markdown: match[0],
    });
  }
  return [...attachments.values()];
}

function getEditableMarkdown(content) {
  let markdown = content.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, "");
  const imageLinks = [...markdown.matchAll(/!\[([^\]]*)\]\(([^)]+)\)/g)];
  const uploadHeadings = [...markdown.matchAll(/^##\s*Image upload\s*[—–-].*$/gm)];
  const markers = [];
  uploadHeadings.forEach((heading, index) => {
    const nextHeading = uploadHeadings[index + 1];
    const image = imageLinks.find((link) => (
      link.index > heading.index && (!nextHeading || link.index < nextHeading.index)
    ));
    const filename = image?.[2].match(/(?:^|\/)_uploads\/([A-Za-z0-9._-]+)$/)?.[1];
    if (filename) {
      markers.push({
        start: heading.index,
        end: heading.index + heading[0].length,
        text: `<!-- image-transcription:${filename} -->`,
      });
    }
  });

  if (imageLinks.length) {
    const firstImage = imageLinks[0];
    const hasUploadHeading = uploadHeadings.some((heading) => heading.index < firstImage.index);
    if (!hasUploadHeading) {
      const filename = firstImage[2].match(/(?:^|\/)_uploads\/([A-Za-z0-9._-]+)$/)?.[1];
      if (filename) {
        const title = markdown.slice(0, firstImage.index).match(/^#\s+.+$/m);
        const insertAt = title ? title.index + title[0].length : 0;
        markers.push({
          start: insertAt,
          end: insertAt,
          text: `\n\n<!-- image-transcription:${filename} -->`,
        });
      }
    }
  }

  markers.sort((left, right) => right.start - left.start);
  for (const marker of markers) {
    markdown = markdown.slice(0, marker.start) + marker.text + markdown.slice(marker.end);
  }

  return markdown
    .replace(/!\[([^\]]*)\]\((?:\.\.\/|\.\/)*_uploads\/[A-Za-z0-9._-]+\)/g, "")
    .replace(/^\s*##\s*Image upload\s*[—–-].*$/gim, "")
    .replace(/^\s*\*\*Reference:\*\*.*$/gim, "")
    .replace(/^\s*WRITING TIME\b.*$/gim, "")
    .replace(/^\s*#\s+.+$/m, "")
    .replace(/\n[ \t]*\n(?:[ \t]*\n)+/g, "\n\n")
    .trim();
}

function appendFormattedInline(parent, text) {
  const pattern = /\[\[([^\]]+)\]\]|\*\*([^*]+)\*\*|~~([\s\S]+?)~~|\*([^*\n]+)\*|`([^`\n]+)`|<u>([\s\S]+?)<\/u>|<mark>([\s\S]+?)<\/mark>|<span style="color:\s*(#[0-9a-f]{6});?">([\s\S]+?)<\/span>/gi;
  let cursor = 0;
  for (const match of text.matchAll(pattern)) {
    appendAutomaticReferences(parent, text.slice(cursor, match.index));
    if (match[1]) {
      const [rawTarget, ...rawLabel] = match[1].split("|");
      const target = rawTarget.trim();
      const label = rawLabel.join("|").trim() || target;
      const link = document.createElement("span");
      link.className = "wiki-link";
      link.contentEditable = "false";
      const bibleReference = target.match(/^bible:(.+)$/i)?.[1]?.trim();
      if (bibleReference) {
        link.classList.add("bible-link");
        link.dataset.bibleref = bibleReference;
        link.textContent = label;
        link.title = `Look up ${bibleReference}`;
      } else {
        link.dataset.wikilink = match[1];
        link.textContent = label;
        link.title = `Open note ${label}`;
      }
      link.addEventListener("click", () => followWikilink(target));
      parent.append(link);
    } else if (match[2] || match[3] || match[4] || match[5] || match[6] || match[7] || match[9]) {
      const tagName = match[2] ? "strong"
        : match[3] ? "del"
          : match[4] ? "em"
            : match[5] ? "code"
              : match[6] ? "u"
                : match[7] ? "mark"
                  : "span";
      const node = document.createElement(tagName);
      if (match[9]) {
        node.style.color = match[8];
        node.dataset.textColor = match[8].toLowerCase();
      }
      appendFormattedInline(node, match[2] || match[3] || match[4] || match[5] || match[6] || match[7] || match[9]);
      parent.append(node);
    }
    cursor = match.index + match[0].length;
  }
  appendAutomaticReferences(parent, text.slice(cursor));
}

function createAutomaticReferenceLink(reference) {
  const link = document.createElement("span");
  link.className = "wiki-link";
  link.contentEditable = "false";
  link.textContent = reference.label;
  if (reference.type === "bible" || reference.type === "short-bible") {
    link.classList.add("bible-link");
    link.dataset.bibleref = reference.target;
    link.title = `Look up ${reference.target}`;
    link.addEventListener("click", () => followWikilink(`bible:${reference.target}`));
  } else {
    link.dataset.wikilink = `${reference.target}|${reference.label}`;
    link.title = `Open note ${reference.label}`;
    link.addEventListener("click", () => followWikilink(reference.target));
  }
  return link;
}

function appendAutomaticReferences(parent, text) {
  let cursor = 0;
  for (const reference of findAutomaticReferences(text)) {
    parent.append(document.createTextNode(text.slice(cursor, reference.start)));
    parent.append(createAutomaticReferenceLink(reference));
    cursor = reference.end;
  }
  parent.append(document.createTextNode(text.slice(cursor)));
}

function renderEditableNote(markdown) {
  elements.editor.replaceChildren();
  const lines = markdown.split(/\r?\n/);
  let paragraph = [];
  let currentList = null;
  let listKind = "";
  const flushParagraph = () => {
    if (!paragraph.length) return;
    const node = document.createElement("p");
    paragraph.forEach((line, index) => {
      appendFormattedInline(node, line);
      if (index < paragraph.length - 1) node.append(document.createElement("br"));
    });
    elements.editor.append(node);
    paragraph = [];
  };

  for (const line of lines) {
    const imageTranscription = line.match(/^<!-- image-transcription:([A-Za-z0-9._-]+) -->$/);
    const heading = line.match(/^(#{1,3})\s+(.+)$/);
    const quote = line.match(/^>\s?(.*)$/);
    const listMatch = line.match(/^\s*(?:([-*])|(\d+)\.)\s+(.+)$/);
    if (imageTranscription) {
      flushParagraph();
      currentList = null;
      const marker = document.createElement("span");
      marker.hidden = true;
      marker.contentEditable = "false";
      marker.dataset.imageTranscription = imageTranscription[1];
      elements.editor.append(marker);
    } else if (!line.trim()) {
      flushParagraph();
      currentList = null;
    } else if (heading) {
      flushParagraph();
      currentList = null;
      const node = document.createElement(`h${heading[1].length}`);
      appendFormattedInline(node, heading[2]);
      elements.editor.append(node);
    } else if (quote) {
      flushParagraph();
      currentList = null;
      const node = document.createElement("p");
      node.className = "preview-quote";
      appendFormattedInline(node, quote[1]);
      const blockquote = document.createElement("blockquote");
      blockquote.append(node);
      elements.editor.append(blockquote);
    } else if (listMatch) {
      flushParagraph();
      const nextListKind = listMatch[2] ? "ol" : "ul";
      if (!currentList || listKind !== nextListKind) {
        currentList = document.createElement(nextListKind);
        listKind = nextListKind;
        elements.editor.append(currentList);
      }
      const item = document.createElement("li");
      appendFormattedInline(item, listMatch[3]);
      currentList.append(item);
    } else {
      currentList = null;
      paragraph.push(line);
    }
  }
  flushParagraph();
}

function linkCompletedReferenceWhileTyping() {
  const selection = window.getSelection();
  if (
    !state.activeNotePath
    || !selection?.isCollapsed
    || selection.anchorNode?.nodeType !== Node.TEXT_NODE
    || !elements.editor.contains(selection.anchorNode)
  ) {
    return;
  }
  const textNode = selection.anchorNode;
  if (textNode.parentElement?.closest(".wiki-link")) return;
  const value = textNode.nodeValue || "";
  const offset = selection.anchorOffset;
  const before = value.slice(0, offset);
  const boundary = before.match(/[\s,;.!?)]*$/)?.[0] || "";
  if (!boundary) return;
  const candidate = before.slice(0, before.length - boundary.length);
  const reference = [...findAutomaticReferences(candidate)]
    .reverse()
    .find((item) => item.end === candidate.length);
  if (!reference) return;

  const parent = textNode.parentNode;
  if (!parent) return;
  const fragment = document.createDocumentFragment();
  const prefix = value.slice(0, reference.start);
  if (prefix) fragment.append(document.createTextNode(prefix));
  fragment.append(createAutomaticReferenceLink(reference));
  const boundaryNode = document.createTextNode(boundary);
  fragment.append(boundaryNode);
  const suffix = value.slice(offset);
  if (suffix) fragment.append(document.createTextNode(suffix));
  parent.replaceChild(fragment, textNode);

  const caret = document.createRange();
  caret.setStart(boundaryNode, boundary.length);
  caret.collapse(true);
  selection.removeAllRanges();
  selection.addRange(caret);
  state.editorSelection = caret.cloneRange();
}

elements.editor.addEventListener("input", linkCompletedReferenceWhileTyping);

function serializeInline(node) {
  if (node.nodeType === Node.TEXT_NODE) return node.nodeValue || "";
  if (node.nodeType !== Node.ELEMENT_NODE) return "";
  if (node.tagName === "BR") return "\n";
  if (node.dataset.bibleref) return `[[bible:${node.dataset.bibleref}|${node.textContent || ""}]]`;
  if (node.dataset.wikilink) return `[[${node.dataset.wikilink}]]`;
  const content = [...node.childNodes].map(serializeInline).join("");
  if (node.tagName === "STRONG" || node.tagName === "B") return `**${content}**`;
  if (node.tagName === "EM" || node.tagName === "I") return `*${content}*`;
  if (node.tagName === "U") return `<u>${content}</u>`;
  if (node.tagName === "MARK") return `<mark>${content}</mark>`;
  if (node.tagName === "DEL" || node.tagName === "S" || node.tagName === "STRIKE") return `~~${content}~~`;
  if (node.tagName === "SPAN" && /^#[0-9a-f]{6}$/i.test(node.dataset.textColor || "")) {
    return `<span style="color: ${node.dataset.textColor.toLowerCase()};">${content}</span>`;
  }
  if (node.tagName === "CODE") return `\`${content}\``;
  return content;
}

function serializeBlock(node) {
  if (node.nodeType === Node.TEXT_NODE) return (node.nodeValue || "").trim();
  if (node.nodeType !== Node.ELEMENT_NODE) return "";
  if (node.dataset.imageTranscription) {
    return `<!-- image-transcription:${node.dataset.imageTranscription} -->`;
  }
  if (/^H[1-3]$/.test(node.tagName)) {
    return `${"#".repeat(Number(node.tagName[1]))} ${serializeInline(node).trim()}`;
  }
  if (node.tagName === "UL" || node.tagName === "OL") {
    return [...node.children]
      .filter((child) => child.tagName === "LI")
      .map((child, index) => `${node.tagName === "OL" ? `${index + 1}.` : "-"} ${serializeInline(child).trim()}`)
      .join("\n");
  }
  if (node.tagName === "BLOCKQUOTE") {
    return serializeInline(node).split("\n").map((line) => `> ${line}`).join("\n");
  }
  return serializeInline(node).trim();
}

function serializeEditableNote() {
  return [...elements.editor.childNodes]
    .map(serializeBlock)
    .filter(Boolean)
    .join("\n\n")
    .trim();
}

// --- Note image attachments: display, upload, replacement, and removal ---
async function renderPhotos() {
  const path = state.activeNotePath;
  const items = await Promise.all(state.noteAttachments.map(async (attachment) => {
    const item = document.createElement("div");
    item.className = "note-photo-item";
    const image = document.createElement("img");
    image.className = "note-image";
    image.src = await getImageUrl(attachment.filename);
    image.alt = attachment.alt;
    const actions = document.createElement("div");
    actions.className = "note-photo-actions";
    const replaceButton = document.createElement("button");
    replaceButton.className = "button button-quiet";
    replaceButton.type = "button";
    replaceButton.textContent = "Replace image";
    replaceButton.addEventListener("click", () => {
      state.pendingImageReplacement = attachment.filename;
      elements.noteImageInput.click();
    });
    const deleteButton = document.createElement("button");
    deleteButton.className = "button button-danger";
    deleteButton.type = "button";
    deleteButton.textContent = "Delete image";
    deleteButton.addEventListener("click", () => deleteNoteImage(attachment.filename));
    actions.append(replaceButton, deleteButton);
    item.append(image, actions);
    return item;
  }));
  if (state.activeNotePath === path) elements.notePhotos.replaceChildren(...items);
}

async function reloadNoteAfterImageAction(path) {
  await openNote(path);
  elements.photosPanel.hidden = false;
  elements.photosToggle.textContent = "Hide photos";
}

async function addNoteImage(file) {
  const path = state.activeNotePath;
  if (!path || state.imageActionInProgress) return;
  state.imageActionInProgress = true;
  elements.addNoteImageButton.disabled = true;
  const formData = new FormData();
  formData.append("file", file);
  try {
    await requestJson(`/api/note-images/${encodePath(path)}`, {
      method: "POST",
      body: formData,
    });
    await reloadNoteAfterImageAction(path);
    showToast("Image added to this note.");
  } catch (error) {
    showToast(error.message, true);
  } finally {
    state.imageActionInProgress = false;
    elements.addNoteImageButton.disabled = false;
  }
}

async function replaceNoteImage(file, oldFilename) {
  const path = state.activeNotePath;
  if (!path || state.imageActionInProgress) return;
  const regenerate = window.confirm(
    "Regenerate the transcription associated with this image? The associated text will be replaced; other note text will be kept.",
  );
  state.imageActionInProgress = true;
  elements.addNoteImageButton.disabled = true;
  const formData = new FormData();
  formData.append("file", file);
  formData.append("regenerate_transcription", String(regenerate));
  try {
    const query = new URLSearchParams({ image_name: oldFilename });
    const result = await requestJson(
      `/api/note-images/${encodePath(path)}?${query.toString()}`,
      { method: "PUT", body: formData },
    );
    await reloadNoteAfterImageAction(path);
    showToast(result.transcription_regenerated
      ? "Image and associated transcription updated."
      : "Image updated.");
  } catch (error) {
    showToast(error.message, true);
  } finally {
    state.imageActionInProgress = false;
    elements.addNoteImageButton.disabled = false;
  }
}

async function deleteNoteImage(filename) {
  const path = state.activeNotePath;
  if (!path || state.imageActionInProgress) return;
  if (!window.confirm("Remove this image from the current note? Other notes that share it will keep their copy.")) {
    return;
  }
  state.imageActionInProgress = true;
  elements.addNoteImageButton.disabled = true;
  try {
    const query = new URLSearchParams({ image_name: filename });
    const result = await requestJson(
      `/api/note-images/${encodePath(path)}?${query.toString()}`,
      { method: "DELETE" },
    );
    await reloadNoteAfterImageAction(path);
    showToast(result.file_kept_for_other_notes
      ? "Image removed from this note; it remains in other notes."
      : "Image deleted from this note.");
  } catch (error) {
    showToast(error.message, true);
  } finally {
    state.imageActionInProgress = false;
    elements.addNoteImageButton.disabled = false;
  }
}

elements.addNoteImageButton.addEventListener("click", () => {
  state.pendingImageReplacement = null;
  elements.noteImageInput.click();
});
elements.noteImageInput.addEventListener("change", () => {
  const file = elements.noteImageInput.files?.[0];
  const replacement = state.pendingImageReplacement;
  state.pendingImageReplacement = null;
  elements.noteImageInput.value = "";
  if (!file) return;
  if (replacement) {
    replaceNoteImage(file, replacement);
  } else {
    addNoteImage(file);
  }
});

// --- Note links, saving, and deletion ---
function updateFrontmatterTitle(frontmatter, title) {
  const titleField = `title: ${JSON.stringify(title)}`;
  if (/^title\s*:/m.test(frontmatter)) {
    return frontmatter.replace(/^title\s*:.*$/m, () => titleField);
  }
  return frontmatter.replace(/^---(\r?\n)/, (_match, newline) => `---${newline}${titleField}${newline}`);
}

function buildSavedNote(title) {
  const frontmatter = state.noteRawContent.match(/^---\r?\n[\s\S]*?\r?\n---(?=\r?\n|$)/);
  const sections = [];
  if (frontmatter) sections.push(updateFrontmatterTitle(frontmatter[0], title));
  sections.push(`# ${title}`);
  const text = serializeEditableNote();
  if (text) sections.push(text);
  if (state.noteAttachments.length) {
    sections.push(state.noteAttachments.map((attachment) => attachment.markdown).join("\n"));
  }
  return `${sections.join("\n\n").trim()}\n`;
}

elements.photosToggle.addEventListener("click", () => {
  elements.photosPanel.hidden = !elements.photosPanel.hidden;
  elements.photosToggle.textContent = elements.photosPanel.hidden
    ? `Show photos (${state.noteAttachments.length})`
    : "Hide photos";
});
elements.sourceToggle.addEventListener("click", () => {
  elements.sourcePanel.hidden = !elements.sourcePanel.hidden;
  elements.sourceToggle.textContent = elements.sourcePanel.hidden ? "Show note source" : "Hide note source";
});

function followWikilink(label) {
  const bibleReference = label.match(/^bible:(.+)$/i)?.[1];
  if (bibleReference) {
    const reference = findBibleReference(bibleReference);
    if (!reference) {
      showToast(`Invalid Bible cross-reference: ${bibleReference}.`, true);
      return;
    }
    elements.esvQuery.value = reference;
    setPassagePanelVisible(true);
    lookupEsvReference(reference);
    return;
  }
  const normalized = label.toLocaleLowerCase();
  const note = state.folders.flatMap((folder) => folder.files || []).find((item) => {
    const targets = [
      item.path,
      item.name,
      typeof item.filename === "string" ? item.filename.replace(/\.md$/i, "") : "",
    ];
    return targets.some((target) => target?.toLocaleLowerCase() === normalized);
  });
  if (!note) {
    showToast(`No note found for [[${label}]].`, true);
    return;
  }
  const owningFolder = state.folders.find((folder) => folder.files.some((item) => item.path === note.path));
  if (owningFolder && owningFolder.key !== state.activeFolder) {
    state.activeFolder = owningFolder.key;
    elements.folderLabel.textContent = owningFolder.name.toUpperCase();
    renderFolderCards();
    renderFileList(owningFolder);
  }
  openNote(note.path);
}

async function saveNote() {
  if (!state.activeNotePath) return;
  const title = elements.noteTitle.value.trim();
  if (!title) {
    showToast("Note title cannot be empty.", true);
    elements.noteTitle.focus();
    return;
  }
  elements.saveButton.disabled = true;
  try {
    const content = buildSavedNote(title);
    const result = await requestJson(`/api/note/${encodePath(state.activeNotePath)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content }),
    });
    state.noteRawContent = result.content || content;
    state.noteTitle = title;
    elements.noteTitle.value = title;
    elements.noteSource.value = state.noteRawContent;
    state.noteDirty = false;
    renderEditableNote(getEditableMarkdown(state.noteRawContent));
    showToast("Note saved to your vault.");
    await loadVault();
  } catch (error) {
    showToast(error.message, true);
  } finally {
    elements.saveButton.disabled = false;
  }
}

async function deleteNote() {
  const path = state.activeNotePath;
  if (!path || !window.confirm(`Delete "${state.noteTitle}"? Images used by another note will stay; unused attached images will be removed from storage.`)) {
    return;
  }

  elements.deleteButton.disabled = true;
  try {
    await requestJson(`/api/note/${encodePath(path)}`, { method: "DELETE" });
    removeDeletedSearchResult(path);
    if (state.activeNotePath === path) {
      state.activeNotePath = null;
      state.noteRawContent = "";
      state.noteTitle = "";
      state.noteAttachments = [];
      elements.notePath.textContent = "NO NOTE OPEN";
      elements.noteTitle.value = "Select a note to begin";
      elements.noteTitle.disabled = true;
      elements.editor.contentEditable = "false";
      elements.editor.setAttribute("aria-disabled", "true");
      elements.editor.innerHTML = '<p class="empty-state">Select a note to read or edit…</p>';
      elements.noteSource.value = "";
      elements.notePhotos.replaceChildren();
      elements.passageToggle.hidden = true;
      elements.addNoteImageButton.hidden = true;
      elements.passagePanel.hidden = true;
      elements.noteBrowser.classList.remove("passage-open");
      elements.appShell.classList.remove("passage-open");
      elements.esvQuery.value = "";
      elements.esvResult.replaceChildren();
      elements.esvResult.hidden = true;
      state.passageRequestId += 1;
      elements.photosToggle.hidden = true;
      elements.photosPanel.hidden = true;
      elements.sourceToggle.hidden = true;
      elements.sourcePanel.hidden = true;
      elements.saveButton.disabled = true;
      elements.deleteButton.hidden = true;
    }
    showToast("Note deleted. Unused attached images were removed from storage.");
    await loadVault();
  } catch (error) {
    showToast(error.message, true);
  } finally {
    elements.deleteButton.disabled = !state.activeNotePath;
  }
}

// --- Today view: dates, schedules, and recurring tasks ---
function formatDate(value) {
  if (!value) return "No date";
  const date = new Date(`${value}T12:00:00Z`);
  return Number.isNaN(date.getTime())
    ? String(value)
    : new Intl.DateTimeFormat(undefined, {
      timeZone: "America/New_York",
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(date);
}

function getSelectedScheduleDate() {
  return (elements.scheduleDate?.value || dateKeyInNewYork()).trim();
}

function isTodayDate(dateValue) {
  return dateValue === dateKeyInNewYork();
}

function setSelectedScheduleDate(date) {
  const value = date || dateKeyInNewYork();
  if (elements.scheduleDate) elements.scheduleDate.value = value;
}

async function loadReadingPlan() {
  const dateValue = getSelectedScheduleDate();
  const date = new Date(`${dateValue}T12:00:00Z`);
  const fullDate = new Intl.DateTimeFormat(undefined, {
    timeZone: "America/New_York",
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(date);
  const isToday = isTodayDate(dateValue);
  elements.todayTitle.textContent = isToday ? "Today" : formatDate(dateValue);
  elements.todayDate.textContent = isToday ? `Daily Study · ${fullDate}` : "Daily Study";
  elements.todayTasksTitle.textContent = isToday ? "Today's tasks" : `Tasks for ${formatDate(dateValue)}`;
  const todayReadingStatusRequest = loadTodayReadingStatus(dateValue);
  try {
    await loadRecurringTasks(dateValue);
  } catch (error) {
    elements.todayTaskList.replaceChildren();
    elements.todayTasksEmpty.hidden = false;
    elements.todayTasksEmpty.textContent = `Could not load recurring tasks: ${error.message}`;
  }
  await loadBookReadingPlans(dateValue);
  await Promise.all([todayReadingStatusRequest, loadReadingLogs(dateValue)]);
}

async function loadTodayReadingStatus(dateValue = getSelectedScheduleDate()) {
  try {
    const status = await requestJson(`/api/reading-status?date=${encodeURIComponent(dateValue)}`);
    elements.todayReadingStatus.dataset.read = String(status.has_read);
    elements.todayReadingStatus.dataset.error = "false";
    elements.todayReadingStatus.setAttribute("aria-busy", "false");
    elements.todayReadingStatusIcon.textContent = status.has_read ? "✔️" : "❌";
    const isToday = isTodayDate(dateValue);
    elements.todayReadingStatusText.textContent = status.has_read
      ? isToday
        ? "At least one chapter read today"
        : `At least one chapter read on ${formatDate(dateValue)}`
      : isToday
        ? "No chapter logged today"
        : `No chapter logged on ${formatDate(dateValue)}`;
  } catch (error) {
    elements.todayReadingStatus.dataset.error = "true";
    elements.todayReadingStatus.setAttribute("aria-busy", "false");
    elements.todayReadingStatusIcon.textContent = "!";
    elements.todayReadingStatusText.textContent = `Could not check the selected date: ${error.message}`;
  }
}

async function loadBookReadingPlans(dateValue = getSelectedScheduleDate()) {
  try {
    const payload = await requestJson(`/api/book-reading-plans?date=${dateValue}`);
    renderCompletedReadingPlans(payload.completed_items || [], "", payload.cancelled_items || []);
    renderBookReadingPlans(
      payload.items || [],
      payload.date || dateValue,
      payload.overdue_readings || [],
      payload.completed_items || [],
    );
  } catch (error) {
    renderCompletedReadingPlans([], `Could not load completed reading plans: ${error.message}`, []);
    elements.bookPlanList.replaceChildren();
    elements.bookPlansEmpty.hidden = false;
    elements.bookPlansEmpty.textContent = `Could not load book reading plans: ${error.message}`;
    elements.bookPlanTodayList.replaceChildren();
    elements.bookPlanTodayEmpty.hidden = false;
    elements.bookPlanTodayEmpty.textContent = `Could not load scheduled readings: ${error.message}`;
    elements.bookPlanUpcoming.hidden = true;
    elements.bookPlanOverdueSection.hidden = true;
    elements.bookPlanOverdueList.replaceChildren();
    elements.bookPlanProgressLabel.textContent = "Reading plan unavailable";
    elements.bookPlanProgressPercent.textContent = "—";
    elements.bookPlanProgressBar.style.width = "0";
  }
}

async function loadReadingLogs(dateValue = getSelectedScheduleDate()) {
  try {
    const logs = await requestJson(`/api/reading-logs?date=${encodeURIComponent(dateValue)}`);
    renderReadingLogs(logs, dateValue);
  } catch (error) {
    elements.readingLogsList.replaceChildren();
    elements.readingLogsEmpty.hidden = false;
    elements.readingLogsEmpty.textContent = `Could not load reading logs: ${error.message}`;
  }
}

function renderReadingLogs(logs, dateValue) {
  elements.readingLogsTitle.textContent = `Logged on ${formatDate(dateValue)}`;
  elements.readingLogsList.replaceChildren();
  elements.readingLogsEmpty.hidden = logs.length > 0;
  elements.readingLogsEmpty.textContent = `No reading logs for ${formatDate(dateValue)}.`;
  logs.forEach((log) => {
    const row = document.createElement("li");
    row.className = "reading-item reading-log-item";
    const description = document.createElement("div");
    description.className = "reading-log-description";
    const source = document.createElement("span");
    source.className = "reading-date";
    source.textContent = log.source_type === "plan" ? "Reading plan" : "Manual reading";
    const reference = document.createElement("span");
    reference.className = "reading-reference";
    reference.textContent = log.reference;
    description.append(source, reference);
    row.append(description);
    if (log.source_type === "manual") {
      const actions = document.createElement("div");
      actions.className = "book-plan-actions";
      const edit = document.createElement("button");
      edit.type = "button";
      edit.className = "button button-quiet";
      edit.textContent = "Edit";
      edit.addEventListener("click", () => editManualReadingLog(row, log));
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "button button-danger";
      remove.textContent = "Delete";
      remove.addEventListener("click", () => deleteManualReadingLog(log));
      actions.append(edit, remove);
      row.append(actions);
    }
    elements.readingLogsList.append(row);
  });
}

function editManualReadingLog(row, log) {
  const form = document.createElement("form");
  form.className = "reading-log-edit";
  const selections = document.createElement("input");
  selections.required = true;
  selections.value = log.reference;
  selections.setAttribute("aria-label", "Chapter selections");
  const date = document.createElement("input");
  date.type = "date";
  date.required = true;
  date.value = log.read_date;
  date.setAttribute("aria-label", "Reading date");
  const save = document.createElement("button");
  save.type = "submit";
  save.className = "button button-primary";
  save.textContent = "Save";
  const cancel = document.createElement("button");
  cancel.type = "button";
  cancel.className = "button button-quiet";
  cancel.textContent = "Cancel";
  cancel.addEventListener("click", () => loadReadingLogs());
  form.append(selections, date, save, cancel);
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    save.disabled = true;
    try {
      await requestJson(`/api/reading-logs/${log.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chapter_selections: selections.value, read_date: date.value }),
      });
      await Promise.all([loadReadingLogs(), loadTodayReadingStatus()]);
      await loadReadingStatisticsIfVisible();
      showToast("Reading log updated.");
    } catch (error) {
      showToast(error.message, true);
      save.disabled = false;
    }
  });
  row.replaceChildren(form);
  selections.focus();
}

async function deleteManualReadingLog(log) {
  if (!window.confirm(`Delete the manual reading log “${log.reference}”?`)) return;
  try {
    await requestJson(`/api/reading-logs/${log.id}`, { method: "DELETE" });
    await Promise.all([loadReadingLogs(), loadTodayReadingStatus()]);
    await loadReadingStatisticsIfVisible();
    showToast("Reading log deleted.");
  } catch (error) {
    showToast(error.message, true);
  }
}

async function loadReadingStatisticsIfVisible() {
  if (state.activeView === "stats") await loadReadingStatistics();
}

const taskTypeLabels = {
  "verse-quiz": "Verse Quiz", greek: "Reviewing Greek",
  "church-history": "Church History Study", other: "Other",
};

async function loadRecurringTasks(dateValue = getSelectedScheduleDate()) {
  const payload = await requestJson(`/api/tasks?date=${dateValue}`);
  renderTodayTasks(payload.items || [], dateValue);
  renderTaskSettings(payload.tasks || []);
}

function renderTodayTasks(items, dateValue = getSelectedScheduleDate()) {
  elements.todayTaskList.replaceChildren();
  elements.todayTasksEmpty.hidden = items.length > 0;
  elements.todayTasksEmpty.textContent = isTodayDate(dateValue)
    ? "No recurring tasks scheduled for today. Use Task settings to set up a routine."
    : `No recurring tasks scheduled for ${formatDate(dateValue)}. Use Task settings to set up a routine.`;
  items.forEach((task, index) => {
    const row = document.createElement("li");
    row.className = "reading-item";
    row.classList.toggle("completed", task.completed);
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = task.completed;
    checkbox.id = `task-${index}`;
    checkbox.addEventListener("change", () => toggleTaskCompletion(task.id));
    const label = document.createElement("label");
    label.htmlFor = checkbox.id;
    const kind = document.createElement("span");
    kind.className = "reading-date";
    kind.textContent = taskTypeLabels[task.task_type] || "Task";
    const title = document.createElement("span");
    title.className = "reading-reference";
    title.textContent = task.title;
    label.append(kind, title);
    if (task.details) {
      const details = document.createElement("span");
      details.className = "task-details-text";
      details.textContent = task.details;
      label.append(details);
    }
    row.append(checkbox, label);
    elements.todayTaskList.append(row);
  });
}

function renderTaskSettings(tasks) {
  elements.taskSettingsList.replaceChildren();
  tasks.forEach((task) => {
    const row = document.createElement("li");
    row.className = "task-setting-item";
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = task.completed;
    checkbox.disabled = !task.scheduled;
    checkbox.id = `task-setting-${task.id}`;
    checkbox.setAttribute("aria-label", `Mark ${task.title} complete for ${formatDate(getSelectedScheduleDate())}`);
    if (task.scheduled) checkbox.addEventListener("change", () => toggleTaskCompletion(task.id));
    const description = document.createElement("label");
    description.htmlFor = checkbox.id;
    description.className = "task-setting-description";
    const title = document.createElement("strong");
    title.textContent = `${taskTypeLabels[task.task_type] || "Task"}: ${task.title}`;
    const schedule = document.createElement("span");
    schedule.textContent = `${formatCadence(task)} · Starts ${formatDate(task.start_date)} · ${task.status}`;
    description.append(title, schedule);
    row.append(checkbox, description);
    const edit = document.createElement("button");
    edit.type = "button"; edit.className = "button button-quiet"; edit.textContent = "Edit";
    edit.addEventListener("click", () => editRecurringTask(task));
    const pause = document.createElement("button");
    pause.type = "button";
    pause.className = "button button-quiet";
    pause.textContent = task.status === "active" ? "Pause" : "Resume";
    pause.disabled = task.status === "archived";
    pause.addEventListener("click", () => updateTaskStatus(task, task.status === "active" ? "paused" : "active"));
    const remove = document.createElement("button");
    remove.type = "button"; remove.className = "button button-danger"; remove.textContent = "Archive";
    remove.disabled = task.status === "archived";
    remove.addEventListener("click", () => deleteRecurringTask(task));
    row.append(edit, pause, remove);
    elements.taskSettingsList.append(row);
  });
}

function resetTaskForm() {
  elements.taskForm.reset();
  elements.taskEditId.value = "";
  elements.taskCadenceType.value = "interval";
  elements.taskInterval.value = "1";
  elements.taskStartDate.value = getSelectedScheduleDate();
  document.querySelectorAll('input[name="task-day"]').forEach((checkbox) => { checkbox.checked = false; });
  elements.taskSaveButton.textContent = "Add recurring task";
  elements.taskCancelEdit.hidden = true;
  updateTaskCadenceUI();
}

function editRecurringTask(task) {
  elements.taskEditId.value = task.id;
  elements.taskType.value = task.task_type;
  elements.taskTitle.value = task.title;
  elements.taskDetails.value = task.details || "";
  elements.taskCadenceType.value = task.cadence_type || "weekdays";
  elements.taskInterval.value = task.interval_days || 1;
  elements.taskStartDate.value = task.start_date || getSelectedScheduleDate();
  document.querySelectorAll('input[name="task-day"]').forEach((checkbox) => {
    checkbox.checked = Array.isArray(task.weekdays) && task.weekdays.includes(Number(checkbox.value));
  });
  elements.taskSaveButton.textContent = "Save changes";
  elements.taskCancelEdit.hidden = false;
  updateTaskCadenceUI();
  elements.taskTitle.focus();
}

function updateTaskCadenceUI() {
  const isWeekdays = elements.taskCadenceType.value === "weekdays";
  elements.taskIntervalField.hidden = isWeekdays;
  elements.taskInterval.required = !isWeekdays;
  elements.taskWeekdaysField.hidden = !isWeekdays;
  updateTaskPreview();
}

function updateTaskPreview() {
  const cadenceType = elements.taskCadenceType.value;
  const weekdays = [...document.querySelectorAll('input[name="task-day"]:checked')]
    .map((checkbox) => Number(checkbox.value))
    .sort((left, right) => left - right);
  if (cadenceType === "weekdays" && !weekdays.length) {
    elements.taskPreviewSummary.textContent = "Select at least one weekday to preview the task schedule.";
    return;
  }
  const startDate = elements.taskStartDate.value || getSelectedScheduleDate();
  const task = {
    cadence_type: cadenceType,
    interval_days: Math.max(1, Number(elements.taskInterval.value) || 1),
    weekdays,
    start_date: startDate,
  };
  const firstDate = scheduledDateForIndex(task, 0);
  elements.taskPreviewSummary.textContent = `Repeats ${formatCadence(task)}, starting ${formatDate(firstDate)}.`;
}

async function toggleTaskCompletion(id) {
  try {
    await requestJson(`/api/tasks/${id}/toggle?date=${getSelectedScheduleDate()}`, { method: "POST" });
    await loadRecurringTasks();
  } catch (error) { showToast(error.message, true); }
}

async function deleteRecurringTask(task) {
  if (!window.confirm(`Archive recurring task “${task.title}”? Its past check-offs will be kept.`)) return;
  try {
    await requestJson(`/api/tasks/${task.id}`, { method: "DELETE" });
    if (elements.taskEditId.value === task.id) resetTaskForm();
    await loadRecurringTasks();
    showToast("Recurring task archived.");
  } catch (error) { showToast(error.message, true); }
}

async function updateTaskStatus(task, status) {
  try {
    await requestJson(`/api/tasks/${task.id}/status`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    await loadRecurringTasks();
    showToast(status === "paused" ? "Recurring task paused." : "Recurring task resumed.");
  } catch (error) { showToast(error.message, true); }
}

async function saveRecurringTask(event) {
  event.preventDefault();
  const id = elements.taskEditId.value;
  const payload = {
    task_type: elements.taskType.value,
    title: elements.taskTitle.value,
    details: elements.taskDetails.value,
    cadence_type: elements.taskCadenceType.value,
    interval_days: Number(elements.taskInterval.value),
    weekdays: [...document.querySelectorAll('input[name="task-day"]:checked')].map((checkbox) => Number(checkbox.value)),
    start_date: elements.taskStartDate.value,
  };
  try {
    await requestJson(id ? `/api/tasks/${id}` : "/api/tasks", {
      method: id ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
    });
    resetTaskForm();
    await loadRecurringTasks();
    showToast(id ? "Recurring task updated." : "Recurring task added.");
  } catch (error) { showToast(error.message, true); }
}

// --- Book-plan editing, selected books, and reading checklists ---
function appendBookReadingItem(list, plan, reading, date, overdue = false) {
  const row = document.createElement("li");
  row.className = "reading-item";
  row.classList.toggle("completed", reading.completed || reading.skipped);
  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.checked = reading.completed;
  checkbox.disabled = !canManageBookPlan(plan) || reading.skipped || plan.status === "paused";
  checkbox.id = `book-reading-${reading.item_id}`;
  checkbox.addEventListener("change", () => toggleBookReadingCompletion(reading.item_id, getSelectedScheduleDate()));
  const label = document.createElement("label");
  label.htmlFor = checkbox.id;
  const planTitle = document.createElement("span");
  planTitle.className = "reading-date";
  let titleText = overdue ? `Overdue · ${formatDate(date)} · ${plan.title}` : plan.title;
  if (plan.collaborator_email || plan.collaborator_profile_ids?.length || plan.collaborator_user_ids?.length) {
    titleText += " · 👥 Shared";
  }
  planTitle.textContent = titleText;
  const reference = document.createElement("span");
  reference.className = "reading-reference";
  reference.textContent = reading.reference;
  label.append(planTitle, reference);
  row.append(checkbox, label);
  list.append(row);
}

function renderBookReadingPlans(plans, date, overdueReadings = [], completedPlans = []) {
  renderBookPlanSettings(plans);
  const scheduled = plans.filter((plan) => ["active", "completed"].includes(plan.status)).flatMap((plan) => (
    (plan.readings || []).map((reading) => ({ plan, reading }))
  ));
  const done = scheduled.filter(({ reading }) => reading.completed).length;
  const percent = scheduled.length ? Math.round((done / scheduled.length) * 100) : 0;
  const dateLabel = date === dateKeyInNewYork() ? "today" : formatDate(date);
  elements.bookPlanProgressLabel.textContent = plans.length
    ? `${done} of ${scheduled.length} readings complete for ${dateLabel}`
    : completedPlans.length ? "All book reading plans complete" : "No book reading plans";
  elements.bookPlanProgressPercent.textContent = `${percent}%`;
  elements.bookPlanProgressBar.style.width = `${percent}%`;
  elements.bookPlanTodayList.replaceChildren();
  elements.bookPlanTodayEmpty.hidden = scheduled.length > 0;
  elements.bookPlanTodayEmpty.textContent = plans.length
    ? `No readings scheduled for ${formatDate(date)}.`
    : completedPlans.length
      ? "All book reading plans are complete. View them in the archive below on the Daily Study tab."
      : "No book reading plans yet. Use Book plan settings to create one.";

  const next = plans.filter((plan) => plan.status === "active")
    .filter((plan) => plan.next_reading)
    .map((plan) => ({ ...plan.next_reading, title: plan.title }))
    .sort((left, right) => left.date.localeCompare(right.date))[0];
  elements.bookPlanUpcoming.hidden = scheduled.length > 0 || !next;
  elements.bookPlanUpcoming.textContent = next
    ? `Next planned: ${formatDate(next.date)} · ${next.reference} (${next.title})`
    : "";

  scheduled.forEach(({ plan, reading }) => appendBookReadingItem(
    elements.bookPlanTodayList,
    plan,
    reading,
    date,
  ));
  plans.forEach((plan) => {
    if (plan.status !== "active" || !canManageBookPlan(plan)) return;
    const pendingItems = [...(plan.plan_items || [])]
      .filter((item) => item.status === "pending")
      .sort((left, right) => left.sort_order - right.sort_order || left.id.localeCompare(right.id));
    const nextItem = pendingItems.find((item) => item.scheduled_date >= date) || pendingItems[0];
    if (!nextItem) return;
    const alreadyShown = (plan.readings || []).some((reading) => reading.item_id === nextItem.id);
    if (!(plan.next_reading?.date > date || !alreadyShown)) return;

    const row = document.createElement("li");
    row.className = "book-plan-read-ahead";
    const description = document.createElement("p");
    const reference = formatSelectedChapters(nextItem.chapter_selections);
    description.textContent = `Read ahead · ${plan.title}: Next up ${formatDate(nextItem.scheduled_date)} · ${reference}`;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "button button-quiet";
    button.textContent = "Read next & shift schedule";
    button.addEventListener("click", () => readAheadBookPlan(plan, nextItem, button));
    row.append(description, button);
    elements.bookPlanTodayList.append(row);
  });
  elements.bookPlanOverdueList.replaceChildren();
  elements.bookPlanOverdueSection.hidden = overdueReadings.length === 0;
  overdueReadings.forEach((reading) => appendBookReadingItem(
    elements.bookPlanOverdueList,
    {
      id: reading.plan_id,
      user_id: reading.user_id,
      title: reading.title,
      collaborator_email: reading.collaborator_email,
      collaborator_profile_ids: reading.collaborator_profile_ids,
      collaborator_user_ids: reading.collaborator_user_ids,
      status: "active",
    },
    { item_id: reading.item_id, reference: reading.reference, completed: false, skipped: false },
    reading.scheduled_date,
    true,
  ));
}

function renderBookPlanSettings(plans) {
  elements.bookPlanList.replaceChildren();
  elements.bookPlansEmpty.hidden = plans.length > 0;
  elements.bookPlansEmpty.textContent = "No active or paused book reading plans. Create one here, or view archived plans in the archive below on the Daily Study tab.";
  plans.forEach((plan) => {
    const canManage = canManageBookPlan(plan);
    const row = document.createElement("li");
    row.className = "book-plan-item";
    const details = document.createElement("div");
    details.className = "book-plan-details";
    const title = document.createElement("h3");
    title.textContent = plan.title;
    const schedule = document.createElement("p");
    schedule.className = "book-plan-schedule";
    const cadence = formatCadence(plan);
    schedule.textContent = `${plan.reading_scope} · ${plan.chapters_per_reading} ${plan.chapters_per_reading === 1 ? "chapter" : "chapters"} ${cadence} · Finishes ${formatDate(plan.finish_date)}`;
    const progress = document.createElement("span");
    progress.className = "book-plan-progress muted";
    progress.textContent = `${plan.completed_readings} of ${plan.total_readings} readings complete`;
    details.append(title, schedule, progress);
    const status = document.createElement("span");
    status.className = `plan-badge ${plan.status === "paused" || plan.status === "archived" ? "cancelled" : "completed"}`;
    status.textContent = plan.status === "paused" ? "Paused" : plan.status === "completed" ? "Completed" : "Active";
    details.append(status);
    if (!canManage) {
      const readOnly = document.createElement("span");
      readOnly.className = "book-plan-progress muted";
      readOnly.textContent = "View only for this account";
      details.append(readOnly);
    }

    const collaboratorNames = (plan.collaborator_profile_ids || [])
      .map((profileId) => state.readingPlanProfiles.find((profile) => profile.id === profileId)?.name || "another profile");
    const accountNames = (plan.collaborator_user_ids || [])
      .map((userId) => state.registeredPartners.find((account) => account.user_id === userId)?.display_name || "registered account");
    collaboratorNames.push(...accountNames);
    if (plan.collaborator_email) collaboratorNames.unshift("partner account");
    if (collaboratorNames.length) {
      const shared = document.createElement("span");
      shared.className = "plan-badge shared";
      const isPartner = (plan.collaborator_user_ids || []).includes(state.userId)
        || (plan.collaborator_email
          && state.userEmail
          && state.userEmail.toLowerCase() === plan.collaborator_email.toLowerCase());
      const ownerName = state.registeredPartners.find((account) => account.user_id === plan.user_id)?.display_name;
      shared.textContent = isPartner
        ? `👥 Shared by ${ownerName || "partner"}`
        : `👥 Shared with ${collaboratorNames.join(", ")}`;
      details.append(shared);
    }

    const actions = document.createElement("div");
    actions.className = "book-plan-actions";
    const edit = document.createElement("button");
    edit.type = "button";
    edit.className = "button button-quiet";
    edit.textContent = "Edit";
    edit.disabled = !canManage || plan.status === "completed";
    edit.title = plan.status === "completed" ? "Add a one-off item to extend this completed plan." : "Edit plan metadata and regenerate pending items.";
    edit.addEventListener("click", () => editBookReadingPlan(plan));

    const pause = document.createElement("button");
    pause.type = "button";
    pause.className = "button button-quiet";
    pause.textContent = plan.status === "paused" ? "Resume" : "Pause";
    pause.disabled = !canManage || plan.status === "completed";
    pause.addEventListener("click", () => updateBookPlanStatus(plan, plan.status === "paused" ? "active" : "paused"));

    const reschedule = document.createElement("form");
    reschedule.className = "plan-reschedule-form";
    const fromDate = document.createElement("input");
    fromDate.type = "date";
    fromDate.required = true;
    fromDate.value = getSelectedScheduleDate();
    fromDate.setAttribute("aria-label", `Reschedule remaining items in ${plan.title} from date`);
    fromDate.disabled = !canManage;
    const rescheduleButton = document.createElement("button");
    rescheduleButton.type = "submit";
    rescheduleButton.className = "button button-quiet";
    rescheduleButton.textContent = "Reschedule remaining from date";
    rescheduleButton.disabled = !canManage;
    reschedule.append(fromDate, rescheduleButton);
    reschedule.addEventListener("submit", (event) => {
      event.preventDefault();
      rescheduleBookPlan(plan, fromDate.value);
    });

    const archive = document.createElement("button");
    archive.type = "button";
    archive.className = "button button-quiet button-warning";
    archive.textContent = "Archive";
    archive.disabled = !canManage || plan.status === "completed";
    archive.title = "Move this plan to the reading plan archive";
    archive.addEventListener("click", () => archiveBookPlan(plan));
    actions.append(edit, pause, archive);
    row.append(details, actions);
    const queueDetails = document.createElement("details");
    queueDetails.className = "plan-queue-details";
    const queueSummary = document.createElement("summary");
    queueSummary.textContent = `Customize queued readings (${plan.plan_items.length})`;
    queueDetails.append(queueSummary, renderPlanQueue(plan));
    row.append(queueDetails);
    row.append(reschedule, renderAddPlanItemForm(plan));
    elements.bookPlanList.append(row);
  });
}

function renderPlanQueue(plan) {
  const canManage = canManageBookPlan(plan);
  const list = document.createElement("ul");
  list.className = "plan-item-editor-list";
  list.setAttribute("aria-label", `${plan.title} queued readings`);
  const pendingItems = plan.plan_items.filter((item) => item.status === "pending");
  plan.plan_items.forEach((item) => {
    const row = document.createElement("li");
    row.className = `plan-item-editor plan-item-${item.status}`;
    const selections = document.createElement("input");
    selections.value = formatSelectedChapters(item.chapter_selections);
    selections.setAttribute("aria-label", "Chapter selections");
    selections.disabled = !canManage;
    const date = document.createElement("input");
    date.type = "date";
    date.value = item.scheduled_date || "";
    date.setAttribute("aria-label", "Scheduled date");
    date.disabled = !canManage;
    const save = document.createElement("button");
    save.type = "button";
    save.className = "button button-quiet";
    save.textContent = "Save";
    save.disabled = !canManage;
    save.addEventListener("click", () => savePlanItem(item, {
      chapter_selections: selections.value,
      scheduled_date: date.value || null,
    }));
    const status = document.createElement("span");
    status.className = "reading-date";
    status.textContent = item.status === "completed"
      ? `Completed ${formatDate(item.completed_date)}`
      : item.status === "skipped" ? "Skipped" : "Pending";
    row.append(selections, date, status, save);
    if (item.status === "pending") {
      const skip = document.createElement("button");
      skip.type = "button";
      skip.className = "button button-quiet";
      skip.textContent = "Skip";
      skip.disabled = !canManage;
      skip.addEventListener("click", () => savePlanItem(item, { status: "skipped" }));
      const up = document.createElement("button");
      up.type = "button";
      up.className = "button button-quiet";
      up.textContent = "↑";
      const pendingIndex = pendingItems.findIndex((candidate) => candidate.id === item.id);
      up.disabled = !canManage || pendingIndex === 0;
      up.setAttribute("aria-label", "Move reading earlier");
      up.addEventListener("click", () => movePlanItem(item, -1, plan.plan_items));
      const down = document.createElement("button");
      down.type = "button";
      down.className = "button button-quiet";
      down.textContent = "↓";
      down.disabled = !canManage || pendingIndex === pendingItems.length - 1;
      down.setAttribute("aria-label", "Move reading later");
      down.addEventListener("click", () => movePlanItem(item, 1, plan.plan_items));
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "button button-danger";
      remove.textContent = "Remove";
      remove.disabled = !canManage;
      remove.addEventListener("click", () => removePlanItem(item));
      row.append(skip, up, down, remove);
    } else if (item.status === "skipped") {
      const restore = document.createElement("button");
      restore.type = "button";
      restore.className = "button button-quiet";
      restore.textContent = "Restore";
      restore.disabled = !canManage;
      restore.addEventListener("click", () => savePlanItem(item, { status: "pending" }));
      row.append(restore);
    }
    list.append(row);
  });
  return list;
}

function renderAddPlanItemForm(plan) {
  const canManage = canManageBookPlan(plan);
  const form = document.createElement("form");
  form.className = "plan-add-item-form";
  const selections = document.createElement("input");
  selections.required = true;
  selections.placeholder = "Genesis 1-2; Psalm 1";
  selections.setAttribute("aria-label", "Custom reading chapters");
  selections.disabled = !canManage;
  const date = document.createElement("input");
  date.type = "date";
  date.setAttribute("aria-label", "Custom reading date");
  date.disabled = !canManage;
  const add = document.createElement("button");
  add.type = "submit";
  add.className = "button button-quiet";
  add.textContent = "Add one-off reading";
  add.disabled = !canManage;
  form.append(selections, date, add);
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    add.disabled = true;
    try {
      await requestJson(`/api/book-reading-plans/${plan.id}/items`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chapter_selections: selections.value, scheduled_date: date.value || null }),
      });
      await loadBookReadingPlans();
      showToast("Custom reading added to the plan.");
    } catch (error) {
      showToast(error.message, true);
      add.disabled = false;
    }
  });
  return form;
}

async function savePlanItem(item, values) {
  try {
    await requestJson(`/api/reading-plan-items/${item.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    await loadBookReadingPlans();
    showToast("Reading plan item updated.");
  } catch (error) {
    showToast(error.message, true);
  }
}

async function movePlanItem(item, direction, items) {
  const pending = items.filter((candidate) => candidate.status === "pending");
  const index = pending.findIndex((candidate) => candidate.id === item.id);
  const target = pending[index + direction];
  if (!target) return;
  try {
    await Promise.all([
      requestJson(`/api/reading-plan-items/${item.id}`, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sort_order: target.sort_order }),
      }),
      requestJson(`/api/reading-plan-items/${target.id}`, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sort_order: item.sort_order }),
      }),
    ]);
    await loadBookReadingPlans();
  } catch (error) { showToast(error.message, true); }
}

async function removePlanItem(item) {
  if (!window.confirm("Remove this pending reading from the plan?")) return;
  try {
    await requestJson(`/api/reading-plan-items/${item.id}`, { method: "DELETE" });
    await loadBookReadingPlans();
  } catch (error) { showToast(error.message, true); }
}

async function rescheduleBookPlan(plan, startDate) {
  try {
    await requestJson(`/api/book-reading-plans/${plan.id}/reschedule`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ start_date: startDate }),
    });
    await loadBookReadingPlans();
    showToast("Remaining readings rescheduled.");
  } catch (error) { showToast(error.message, true); }
}

async function updateBookPlanStatus(plan, status) {
  try {
    await requestJson(`/api/book-reading-plans/${plan.id}/status`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    await loadBookReadingPlans();
    showToast(status === "paused" ? "Reading plan paused." : "Reading plan resumed.");
  } catch (error) { showToast(error.message, true); }
}

function renderCompletedReadingPlans(plans, error = "", cancelledPlans = []) {
  const totalCount = (plans?.length || 0) + (cancelledPlans?.length || 0);
  elements.completedPlansCount.textContent = error ? "Unavailable" : totalCount.toLocaleString();
  elements.completedPlansEmpty.hidden = totalCount > 0 && !error;
  elements.completedPlansEmpty.textContent = error || "No archived reading plans yet.";
  elements.completedPlansList.replaceChildren();

  plans.forEach((plan) => {
    const row = document.createElement("li");
    row.className = "book-plan-item";
    const details = document.createElement("div");
    details.className = "book-plan-details";
    const title = document.createElement("h3");
    title.textContent = plan.title;
    const scope = document.createElement("p");
    scope.className = "book-plan-schedule";
    scope.textContent = plan.reading_scope;
    const progress = document.createElement("p");
    progress.className = "book-plan-progress muted";
    progress.textContent = `Completed ${plan.completed_readings} of ${plan.total_readings} readings · ${plan.completed_chapters} chapters`;
    const badge = document.createElement("span");
    badge.className = "plan-badge completed";
    badge.textContent = "Completed";
    details.append(title, scope, progress, badge);
    const actions = document.createElement("div");
    actions.className = "book-plan-actions";
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "button button-danger";
    remove.textContent = "Delete";
    remove.addEventListener("click", () => deleteBookReadingPlan(plan));
    actions.append(remove);
    row.append(details, actions);
    elements.completedPlansList.append(row);
  });

  (cancelledPlans || []).forEach((plan) => {
    const row = document.createElement("li");
    row.className = "book-plan-item";
    const details = document.createElement("div");
    details.className = "book-plan-details";
    const title = document.createElement("h3");
    title.textContent = plan.title;
    const scope = document.createElement("p");
    scope.className = "book-plan-schedule";
    scope.textContent = plan.reading_scope;
    const progress = document.createElement("p");
    progress.className = "book-plan-progress muted";
    progress.textContent = `Archived · ${plan.completed_readings} of ${plan.total_readings} readings completed (${plan.completed_chapters} chapters)`;
    const badge = document.createElement("span");
    badge.className = "plan-badge cancelled";
    badge.textContent = "Archived";
    details.append(title, scope, progress, badge);

    const actions = document.createElement("div");
    actions.className = "book-plan-actions";
    const continueBtn = document.createElement("button");
    continueBtn.type = "button";
    continueBtn.className = "button button-quiet";
    continueBtn.textContent = "Continue plan";
    continueBtn.title = "Resume this archived plan from where you left off";
    continueBtn.addEventListener("click", () => promptContinueBookPlan(plan));
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "button button-danger";
    remove.textContent = "Delete";
    remove.addEventListener("click", () => deleteBookReadingPlan(plan));
    actions.append(continueBtn, remove);

    row.append(details, actions);
    elements.completedPlansList.append(row);
  });
}

function promptContinueBookPlan(plan) {
  state.pendingContinuePlan = plan;
  if (elements.continuePlanTitle) {
    elements.continuePlanTitle.textContent = plan.title;
  }
  if (elements.continuePlanScope) {
    elements.continuePlanScope.textContent = plan.reading_scope || "";
  }
  if (elements.continuePlanDate) {
    elements.continuePlanDate.value = dateKeyInNewYork();
  }
  if (elements.continuePlanDialog) {
    elements.continuePlanDialog.showModal();
  }
}

if (elements.continuePlanForm) {
  elements.continuePlanForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const plan = state.pendingContinuePlan;
    if (!plan) return;
    const startDate = elements.continuePlanDate?.value || dateKeyInNewYork();
    try {
      if (elements.continuePlanSubmit) elements.continuePlanSubmit.disabled = true;
      await requestJson(`/api/book-reading-plans/${plan.id}/continue`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ start_date: startDate }),
      });
      if (elements.continuePlanDialog) elements.continuePlanDialog.close();
      state.pendingContinuePlan = null;
      await loadBookReadingPlans();
      showToast(`"${plan.title}" has been resumed.`);
    } catch (error) {
      showToast(error.message, true);
    } finally {
      if (elements.continuePlanSubmit) elements.continuePlanSubmit.disabled = false;
    }
  });
}

if (elements.continuePlanClose) {
  elements.continuePlanClose.addEventListener("click", () => {
    state.pendingContinuePlan = null;
    if (elements.continuePlanDialog) elements.continuePlanDialog.close();
  });
}

if (elements.continuePlanDialog) {
  elements.continuePlanDialog.addEventListener("cancel", () => {
    state.pendingContinuePlan = null;
  });
}

function formatSelectedChapters(selections) {
  const books = [];
  for (const selection of selections || []) {
    let group = books.at(-1);
    if (group?.book !== selection.book) group = null;
    if (!group) {
      group = { book: selection.book, ranges: [] };
      books.push(group);
    }
    group.ranges.push(`${selection.start}${selection.start === selection.end ? "" : `-${selection.end}`}`);
  }
  return books.map((group) => `${group.book} ${group.ranges.join(", ")}`).join("; ");
}

function populateBookPlanBookSelect() {
  for (const book of bibleChapterCounts.keys()) {
    if (book === "song of songs") continue;
    const option = document.createElement("option");
    option.value = book.replace(/\b\w/g, (letter) => letter.toUpperCase()).replace(/\b(Of|The)\b/g, (word) => word.toLowerCase());
    option.textContent = option.value;
    elements.bookPlanBookSelect.append(option);
  }
}

function renderBookPlanSelectedBooks() {
  elements.bookPlanBooks.value = state.selectedBookPlanBooks.join(", ");
  elements.bookPlanSelectedBooks.replaceChildren();
  state.selectedBookPlanBooks.forEach((book) => {
    const item = document.createElement("li");
    const name = document.createElement("span");
    name.textContent = book;
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "button button-quiet";
    remove.textContent = "Remove";
    remove.setAttribute("aria-label", `Remove ${book}`);
    remove.addEventListener("click", () => {
      state.selectedBookPlanBooks = state.selectedBookPlanBooks.filter((selected) => selected !== book);
      renderBookPlanSelectedBooks();
    });
    item.append(name, remove);
    elements.bookPlanSelectedBooks.append(item);
  });
  updateBookPlanPreview();
}

function addBookPlanBook() {
  const book = elements.bookPlanBookSelect.value;
  if (!book) return;
  if (state.selectedBookPlanBooks.includes(book)) {
    showToast(`${book} is already in this plan.`, true);
    return;
  }
  state.selectedBookPlanBooks.push(book);
  elements.bookPlanBookSelect.value = "";
  renderBookPlanSelectedBooks();
}

function updateBookPlanMode() {
  const customQueue = elements.bookPlanMode.value === "custom";
  const choosingChapters = elements.bookPlanMode.value === "chapters";
  elements.bookPlanTitle.required = customQueue;
  elements.bookPlanBooksField.hidden = choosingChapters || customQueue;
  elements.bookPlanSelectionsField.hidden = !choosingChapters;
  elements.bookPlanSelections.required = choosingChapters;
  for (const selector of [
    "#book-plan-chapters", "#book-plan-cadence-type", "#book-plan-start-date",
  ]) {
    const field = document.querySelector(selector);
    if (field) field.closest("label") ? field.closest("label").hidden = customQueue : field.hidden = customQueue;
  }
  elements.bookPlanPreview.hidden = customQueue;
  updateBookPlanCadenceUI();
  updateBookPlanPreview();
}

function updateBookPlanCadenceUI() {
  const customQueue = elements.bookPlanMode.value === "custom";
  const isWeekdays = elements.bookPlanCadenceType.value === "weekdays";
  elements.bookPlanIntervalField.hidden = isWeekdays || customQueue;
  elements.bookPlanInterval.required = !isWeekdays;
  elements.bookPlanWeekdaysField.hidden = !isWeekdays || customQueue;
  updateBookPlanPreview();
}

function updateBookPlanPreview() {
  if (!elements.bookPlanPreviewSummary) return;
  if (elements.bookPlanMode.value === "custom") {
    elements.bookPlanPreviewSummary.textContent = "Create an empty plan, then add custom readings and dates from the queue below.";
    elements.bookPlanPreviewFinish.textContent = "";
    return;
  }
  try {
    const mode = elements.bookPlanMode.value;
    let chaptersCount = 0;
    let scopeText = "";
    if (mode === "chapters") {
      const selectionsText = elements.bookPlanSelections.value.trim();
      if (selectionsText) {
        const selections = normalizeChapterSelections(selectionsText);
        chaptersCount = selections.reduce((sum, s) => sum + s.end - s.start + 1, 0);
        scopeText = formatSelectedChapters(selections);
      }
    } else {
      if (state.selectedBookPlanBooks.length) {
        chaptersCount = state.selectedBookPlanBooks.reduce(
          (sum, book) => sum + (bibleChapterCounts.get(book.toLowerCase()) || 0),
          0,
        );
        scopeText = state.selectedBookPlanBooks.join(" + ");
      }
    }

    if (chaptersCount <= 0) {
      elements.bookPlanPreviewSummary.textContent = "Select books or chapters above to preview schedule.";
      elements.bookPlanPreviewFinish.textContent = "";
      return;
    }

    const chaptersPerReading = Math.max(1, Number(elements.bookPlanChapters.value) || 1);
    const totalReadings = Math.ceil(chaptersCount / chaptersPerReading);
    const cadenceType = elements.bookPlanCadenceType.value;
    const weekdays = [...document.querySelectorAll('input[name="book-plan-day"]:checked')]
      .map((cb) => Number(cb.value))
      .sort((a, b) => a - b);
    const intervalDays = Math.max(1, Number(elements.bookPlanInterval.value) || 1);
    const startDate = elements.bookPlanStartDate.value || dateKeyInNewYork();

    if (cadenceType === "weekdays" && !weekdays.length) {
      elements.bookPlanPreviewSummary.textContent = `${chaptersCount} chapters · ${totalReadings} readings · Please select at least one day of the week`;
      elements.bookPlanPreviewFinish.textContent = "";
      return;
    }

    const fakePlan = {
      start_date: startDate,
      cadence_type: cadenceType,
      weekdays,
      interval_days: intervalDays,
    };
    const cadenceText = formatCadence(fakePlan);
    const finishDate = scheduledDateForIndex(fakePlan, totalReadings - 1);

    elements.bookPlanPreviewSummary.textContent = `${scopeText} (${chaptersCount} chapters) · ${totalReadings} ${totalReadings === 1 ? "reading" : "readings"} · ${chaptersPerReading} ${chaptersPerReading === 1 ? "chapter" : "chapters"} ${cadenceText}`;
    elements.bookPlanPreviewFinish.textContent = `Estimated completion: ${formatDate(finishDate)}`;
  } catch {
    elements.bookPlanPreviewSummary.textContent = "Adjust inputs above to update schedule preview.";
    elements.bookPlanPreviewFinish.textContent = "";
  }
}

function bookPlanScheduleValues() {
  const cadenceType = elements.bookPlanCadenceType.value;
  const weekdays = [...document.querySelectorAll('input[name="book-plan-day"]:checked')]
    .map((checkbox) => Number(checkbox.value))
    .sort((a, b) => a - b);
  return {
    reading_mode: elements.bookPlanMode.value,
    books: elements.bookPlanBooks.value.trim(),
    chapter_selections: elements.bookPlanSelections.value.trim(),
    chapters_per_reading: Number(elements.bookPlanChapters.value),
    cadence_type: cadenceType,
    interval_days: cadenceType === "interval" ? Number(elements.bookPlanInterval.value) : 1,
    weekdays: cadenceType === "weekdays" ? weekdays : null,
    collaborator_profile_ids: selectedPlanPartnerIds("profile"),
    collaborator_user_ids: selectedPlanPartnerIds("account"),
    start_date: elements.bookPlanStartDate.value,
  };
}

function canManageBookPlan(plan) {
  if (!state.userId) return false;
  return plan.user_id === state.userId
    || (plan.collaborator_user_ids || []).includes(state.userId)
    || (!plan.profile_id
      && plan.collaborator_email
      && state.userEmail
      && state.userEmail.toLowerCase() === plan.collaborator_email.toLowerCase())
    || (plan.collaborator_profile_ids || []).some((profileId) => (
      state.readerProfiles.some((readerProfile) => readerProfile.id === profileId)
    ));
}

function canEditPlanPartners(plan) {
  if (!canManageBookPlan(plan)) return false;
  if (plan.user_id === state.userId) return true;
  const profile = state.readerProfiles.find((readerProfile) => readerProfile.id === plan.profile_id);
  return profile?.owner_user_id === state.userId;
}

function editBookReadingPlan(plan) {
  elements.bookPlanSettings.hidden = false;
  elements.bookPlanSettingsButton.setAttribute("aria-expanded", "true");
  elements.bookPlanEditId.value = plan.id;
  elements.bookPlanTitle.value = plan.title;
  elements.bookPlanMode.value = plan.chapter_selections?.length ? "chapters" : plan.books?.length ? "books" : "custom";
  state.selectedBookPlanBooks = plan.chapter_selections?.length || !plan.books?.length ? [] : [...plan.books];
  renderBookPlanSelectedBooks();
  elements.bookPlanSelections.value = formatSelectedChapters(plan.chapter_selections);
  elements.bookPlanChapters.value = plan.chapters_per_reading;
  elements.bookPlanCadenceType.value = plan.cadence_type || "interval";
  elements.bookPlanInterval.value = plan.interval_days || 1;
  const planWeekdays = Array.isArray(plan.weekdays) ? plan.weekdays : [];
  document.querySelectorAll('input[name="book-plan-day"]').forEach((checkbox) => {
    checkbox.checked = planWeekdays.includes(Number(checkbox.value));
  });
  elements.bookPlanForm.dataset.planProfileId = plan.profile_id || "";
  elements.bookPlanForm.dataset.planUserId = plan.user_id;
  renderBookPlanPartnerProfiles(
    plan.profile_id,
    plan.collaborator_profile_ids || [],
    plan.collaborator_user_ids || [],
    canEditPlanPartners(plan),
  );
  elements.bookPlanStartDate.value = plan.plan_items.find((item) => item.status === "pending")?.scheduled_date || plan.start_date;
  elements.bookPlanSaveButton.textContent = "Save changes";
  updateBookPlanCadenceUI();
  updateBookPlanMode();
  updateBookPlanPreview();
  elements.bookPlanTitle.focus();
}

function resetBookPlanForm() {
  elements.bookPlanForm.reset();
  elements.bookPlanEditId.value = "";
  delete elements.bookPlanForm.dataset.planProfileId;
  delete elements.bookPlanForm.dataset.planUserId;
  elements.bookPlanSaveButton.textContent = "Create plan";
  elements.bookPlanStartDate.value = dateKeyInNewYork();
  elements.bookPlanCadenceType.value = "interval";
  elements.bookPlanInterval.value = "1";
  document.querySelectorAll('input[name="book-plan-day"]').forEach((checkbox) => {
    checkbox.checked = false;
  });
  renderBookPlanPartnerProfiles(state.activeProfileId, [], []);
  state.selectedBookPlanBooks = [];
  renderBookPlanSelectedBooks();
  updateBookPlanCadenceUI();
  updateBookPlanMode();
  updateBookPlanPreview();
}

async function saveBookReadingPlan(event) {
  event.preventDefault();
  const id = elements.bookPlanEditId.value;
  const schedule = bookPlanScheduleValues();
  const payload = {
    title: elements.bookPlanTitle.value,
    ...schedule,
  };
  try {
    await requestJson(id ? `/api/book-reading-plans/${id}` : "/api/book-reading-plans", {
      method: id ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    resetBookPlanForm();
    await loadBookReadingPlans();
    showToast(id ? "Book reading plan updated." : "Book reading plan created.");
  } catch (error) {
    showToast(error.message, true);
  }
}

async function toggleBookReadingCompletion(itemId, date) {
  try {
    const result = await requestJson(`/api/reading-plan-items/${itemId}/toggle?date=${date}`, { method: "POST" });
    if (result.completed && date < dateKeyInNewYork()) showToast("Overdue reading marked complete.");
    await Promise.all([loadBookReadingPlans(), loadReadingLogs(), loadTodayReadingStatus(), loadReadingStatisticsIfVisible()]);
  } catch (error) {
    showToast(error.message, true);
    await Promise.all([loadBookReadingPlans(), loadReadingLogs(), loadTodayReadingStatus()]);
  }
}

async function readAheadBookPlan(plan, nextItem, button) {
  const reference = formatSelectedChapters(nextItem.chapter_selections);
  const readDate = dateKeyInNewYork();
  if (!window.confirm(`Read ${reference} today (${formatDate(readDate)}) and shift the remaining schedule forward?`)) return;
  button.disabled = true;
  try {
    const result = await requestJson(`/api/book-reading-plans/${plan.id}/read-ahead`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date: readDate }),
    });
    await Promise.all([
      loadBookReadingPlans(),
      loadReadingLogs(),
      loadTodayReadingStatus(),
      loadReadingStatisticsIfVisible(),
    ]);
    showToast(result.next_scheduled_date
      ? `Read ${result.reference}. Next reading is scheduled for ${formatDate(result.next_scheduled_date)}.`
      : `Read ${result.reference}. This reading plan is complete.`);
  } catch (error) {
    showToast(error.message, true);
  } finally {
    button.disabled = false;
  }
}

async function saveQuickChapterReading(event) {
  event.preventDefault();
  elements.quickReadingSaveButton.disabled = true;
  try {
    const result = await requestJson("/api/chapter-readings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chapter_selections: elements.quickReadingSelections.value,
        read_date: getSelectedScheduleDate(),
      }),
    });
    elements.quickReadingForm.reset();
    showToast(`Logged ${result.reference} for ${formatDate(result.read_date)}.`);
    await Promise.all([loadReadingLogs(), loadTodayReadingStatus(), loadReadingStatisticsIfVisible()]);
  } catch (error) {
    showToast(error.message, true);
  } finally {
    elements.quickReadingSaveButton.disabled = false;
  }
}

async function archiveBookPlan(plan) {
  if (!window.confirm(`Archive reading plan “${plan.title}”?\n\nIt will be removed from your daily checklist and kept in the reading plan archive.`)) {
    return;
  }
  try {
    await requestJson(`/api/book-reading-plans/${plan.id}/cancel`, { method: "POST" });
    if (elements.bookPlanEditId.value === plan.id) resetBookPlanForm();
    await loadBookReadingPlans();
    showToast("Book reading plan archived.");
  } catch (error) {
    showToast(error.message, true);
  }
}

async function deleteBookReadingPlan(plan) {
  if (!window.confirm(`Delete archived or completed reading plan “${plan.title}”? Existing reading logs will remain in your statistics.`)) return;
  try {
    await requestJson(`/api/book-reading-plans/${plan.id}`, { method: "DELETE" });
    await loadBookReadingPlans();
    showToast("Archived reading plan deleted.");
  } catch (error) {
    showToast(error.message, true);
  }
}

// --- Prayer lists, categories, updates, and archive ---
function appendPrayerAction(container, label, action, prayerId, className = "button button-quiet") {
  const button = document.createElement("button");
  button.type = "button";
  button.className = className;
  button.dataset.prayerAction = action;
  button.dataset.prayerId = prayerId;
  button.textContent = label;
  container.append(button);
  return button;
}

function renderPrayerUpdates(updates = []) {
  const list = document.createElement("ul");
  list.className = "prayer-updates";
  (Array.isArray(updates) ? updates : []).forEach((update) => {
    const item = document.createElement("li");
    const date = document.createElement("time");
    date.dateTime = update.created_at || "";
    date.textContent = update.created_at ? formatDate(prayerDateKey(update.created_at)) : "Undated";
    const text = document.createElement("p");
    text.textContent = update.text || "";
    item.append(date, text);
    if (update.author_email) {
      const author = document.createElement("small");
      author.textContent = update.author_email;
      item.append(author);
    }
    list.append(item);
  });
  return list;
}

function prayerDateKey(value) {
  const text = String(value || "");
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return text;
  const date = new Date(text);
  return Number.isFinite(date.getTime()) ? dateKeyInNewYork(date) : "";
}

function daysBetween(first, last) {
  const firstKey = prayerDateKey(first);
  const lastKey = prayerDateKey(last);
  const firstDay = Date.parse(`${firstKey}T00:00:00Z`);
  const lastDay = Date.parse(`${lastKey}T00:00:00Z`);
  if (!Number.isFinite(firstDay) || !Number.isFinite(lastDay)) return 0;
  return Math.max(0, Math.floor((lastDay - firstDay) / 86400000));
}

function lastPrayedText(prayer) {
  if (!prayer.last_prayed_at) return `Never prayed · Prayed ${prayer.pray_count || 0} times`;
  const days = daysBetween(prayer.last_prayed_at, new Date());
  const when = days === 0 ? "today" : `${days} ${days === 1 ? "day" : "days"} ago`;
  return `Last prayed ${when} · Prayed ${prayer.pray_count || 0} ${prayer.pray_count === 1 ? "time" : "times"}`;
}

function prayerCategoryNames(prayer) {
  const categories = Array.isArray(prayer.category_names)
    ? prayer.category_names.map((name) => String(name || "").trim()).filter(Boolean)
    : [];
  const uniqueCategories = [...new Map(categories.map((name) => [name.toLocaleLowerCase(), name])).values()];
  return uniqueCategories.length ? uniqueCategories : [prayer.category_name || "General"];
}

function createPrayerSummary(prayer, showRequestedDate = false) {
  const summary = document.createElement("div");
  summary.className = "prayer-meta";
  prayerCategoryNames(prayer).forEach((name) => {
    const category = document.createElement("span");
    category.className = "prayer-badge";
    category.textContent = name;
    summary.append(category);
  });
  const sharedUserIds = Array.isArray(prayer.shared_with_user_ids) ? prayer.shared_with_user_ids : [];
  if (prayer.shared_with_email || sharedUserIds.length) {
    const shared = document.createElement("span");
    shared.className = "prayer-badge shared";
    if (prayer.user_id === state.userId) {
      const accountNames = sharedUserIds.map((userId) => (
        state.registeredPartners.find((account) => account.user_id === userId)?.display_name
        || (userId === state.userId ? "your account" : "registered account")
      ));
      if (prayer.shared_with_email) accountNames.push(prayer.shared_with_email);
      shared.textContent = accountNames.length ? `Shared with ${accountNames.join(", ")}` : "Shared";
    } else {
      shared.textContent = `Shared by ${prayer.owner_email || "a spouse"}`;
    }
    summary.append(shared);
  }
  if (prayer.is_pinned) {
    const pinned = document.createElement("span");
    pinned.className = "prayer-badge pinned";
    pinned.textContent = "Pinned";
    summary.append(pinned);
  }
  if (showRequestedDate) {
    const requested = document.createElement("span");
    requested.className = "prayer-date";
    requested.textContent = `Requested ${formatDate(prayerDateKey(prayer.created_at))}`;
    summary.append(requested);
  }
  return summary;
}

function createPrayerCard(prayer, archived = false) {
  const card = document.createElement("article");
  card.className = archived ? "prayer-card prayer-archive-card" : "prayer-card";
  card.dataset.prayerId = prayer.id;
  card.id = `prayer-${prayer.id}`;
  const heading = document.createElement("div");
  heading.className = "prayer-card-heading";
  const title = document.createElement("h3");
  title.textContent = prayer.title;
  heading.append(title, createPrayerSummary(prayer, archived));
  card.append(heading);

  if (prayer.details) {
    const details = document.createElement("p");
    details.className = "prayer-details";
    details.textContent = prayer.details;
    card.append(details);
  }
  if (prayer.scripture_ref) {
    const reference = document.createElement("button");
    reference.type = "button";
    reference.className = "prayer-scripture-link";
    reference.dataset.prayerReference = prayer.scripture_ref;
    reference.textContent = prayer.scripture_ref;
    card.append(reference);
  }
  if (archived) {
    const answered = document.createElement("p");
    answered.className = "prayer-answered-dates";
    const duration = daysBetween(prayer.created_at, prayer.answered_at);
    answered.textContent = `Answered ${formatDate(prayer.answered_at)} · Prayed for ${duration} ${duration === 1 ? "day" : "days"}`;
    card.append(answered);
    if (prayer.conclusion_type) {
      const conclusion = document.createElement("p");
      conclusion.className = "prayer-conclusion";
      conclusion.textContent = `Conclusion: ${prayer.conclusion_type}`;
      card.append(conclusion);
    }
    if (prayer.answer_note) {
      const praise = document.createElement("p");
      praise.className = "prayer-answer-note";
      praise.textContent = prayer.answer_note;
      card.append(praise);
    }
  } else {
    const prayed = document.createElement("p");
    prayed.className = "prayer-last-prayed";
    prayed.textContent = lastPrayedText(prayer);
    card.append(prayed);
  }

  const relatedPrayer = state.prayers.find((item) => item.id === prayer.related_prayer_id);
  if (relatedPrayer) {
    const relation = document.createElement("p");
    relation.className = "prayer-related-link";
    relation.append(document.createTextNode("Related to: "));
    const link = document.createElement("button");
    link.type = "button";
    link.dataset.prayerRelatedId = relatedPrayer.id;
    link.textContent = relatedPrayer.title;
    relation.append(link);
    card.append(relation);
  }
  state.prayers.filter((item) => item.related_prayer_id === prayer.id).forEach((item) => {
    const relation = document.createElement("p");
    relation.className = "prayer-related-link";
    relation.append(document.createTextNode("Follow-up prayer: "));
    const link = document.createElement("button");
    link.type = "button";
    link.dataset.prayerRelatedId = item.id;
    link.textContent = item.title;
    relation.append(link);
    card.append(relation);
  });

  if (Array.isArray(prayer.updates) && prayer.updates.length) {
    const updateHeading = document.createElement("h4");
    updateHeading.className = "prayer-updates-heading";
    updateHeading.textContent = "Updates";
    card.append(updateHeading, renderPrayerUpdates(prayer.updates));
  }
  const actions = document.createElement("div");
  actions.className = "prayer-card-actions";
  if (archived) {
    appendPrayerAction(actions, "Reopen", "reopen", prayer.id);
    appendPrayerAction(actions, "Delete", "delete", prayer.id, "button button-danger");
  } else {
    appendPrayerAction(actions, "Prayed", "prayed", prayer.id, "button button-primary");
    appendPrayerAction(actions, "Add update", "add-update", prayer.id);
    appendPrayerAction(actions, prayer.is_pinned ? "Unpin" : "Pin", "pin", prayer.id);
    appendPrayerAction(actions, "Edit", "edit", prayer.id);
    appendPrayerAction(actions, "Delete", "delete", prayer.id, "button button-danger");
    appendPrayerAction(actions, "Concluded", "answered", prayer.id);
  }
  card.append(actions);
  return card;
}

function renderPrayerCategoryOptions() {
  const selectedFilter = elements.prayerFilterCategory.value || "all";
  const categoryNames = [...new Map([
    "General",
    ...state.prayerCategories.map((category) => category.name),
    ...state.prayers.flatMap(prayerCategoryNames),
  ].map((name) => [name.toLocaleLowerCase(), name])).values()]
    .sort((left, right) => left.localeCompare(right));
  const selectedCategories = new Set(state.prayerSelectedCategories.map((name) => name.toLocaleLowerCase()));
  elements.prayerCategoryOptions.replaceChildren(...categoryNames.map((name) => {
    const label = document.createElement("label");
    label.className = "prayer-category-option";
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.name = "prayer-categories";
    checkbox.value = name;
    checkbox.checked = selectedCategories.has(name.toLocaleLowerCase());
    label.append(checkbox, document.createTextNode(name));
    return label;
  }));
  state.prayerSelectedCategories = categoryNames.filter((name) => selectedCategories.has(name.toLocaleLowerCase()));

  elements.prayerFilterCategory.replaceChildren(new Option("All", "all"));
  categoryNames.forEach((name) => elements.prayerFilterCategory.append(new Option(name, `category:${name}`)));
  elements.prayerFilterCategory.append(new Option("Shared", "shared"), new Option("Pinned", "pinned"));
  elements.prayerFilterCategory.value = [...elements.prayerFilterCategory.options]
    .some((option) => option.value === selectedFilter) ? selectedFilter : "all";
}

function renderPrayerConclusionOptions() {
  state.prayerConclusionTypes = [...new Set(state.prayers
    .filter((prayer) => prayer.user_id === state.userId)
    .map((prayer) => String(prayer.conclusion_type || "").trim())
    .filter(Boolean))]
    .sort((left, right) => left.localeCompare(right));
  elements.prayerConclusionOptions.replaceChildren();
  elements.prayerConclusionOptions.hidden = true;
  elements.prayerConclusionType.setAttribute("aria-expanded", "false");
}

function showPrayerConclusionOptions() {
  const search = elements.prayerConclusionType.value.trim().toLocaleLowerCase();
  const options = state.prayerConclusionTypes
    .filter((conclusion) => !search || conclusion.toLocaleLowerCase().includes(search))
    .map((conclusion) => {
      const option = document.createElement("button");
      option.type = "button";
      option.className = "prayer-conclusion-option";
      option.setAttribute("role", "option");
      option.dataset.prayerConclusion = conclusion;
      option.textContent = conclusion;
      return option;
    });
  elements.prayerConclusionOptions.replaceChildren(...options);
  elements.prayerConclusionOptions.hidden = options.length === 0;
  elements.prayerConclusionType.setAttribute("aria-expanded", String(options.length > 0));
}

function hidePrayerConclusionOptions() {
  elements.prayerConclusionOptions.hidden = true;
  elements.prayerConclusionType.setAttribute("aria-expanded", "false");
}

function renderPrayerArchiveConclusionFilter(archived) {
  const selectedFilter = elements.prayerArchiveConclusionFilter.value || "all";
  const conclusionTypes = [...new Set(archived
    .map((prayer) => String(prayer.conclusion_type || "").trim())
    .filter(Boolean))]
    .sort((left, right) => left.localeCompare(right));
  const options = [new Option("All conclusions", "all")];
  if (archived.some((prayer) => !String(prayer.conclusion_type || "").trim())) {
    options.push(new Option("No conclusion recorded", "none"));
  }
  conclusionTypes.forEach((conclusion) => options.push(
    new Option(conclusion, `conclusion:${conclusion}`),
  ));
  elements.prayerArchiveConclusionFilter.replaceChildren(...options);
  elements.prayerArchiveConclusionFilter.value = options.some((option) => option.value === selectedFilter)
    ? selectedFilter
    : "all";
  elements.prayerArchiveConclusionFilter.disabled = archived.length === 0;
}

function renderPrayerShareOptions(selectedUserIds, canEdit) {
  const selectedIds = selectedUserIds || [...elements.prayerShareUsers.querySelectorAll("input:checked")]
    .map((checkbox) => checkbox.value);
  const selected = new Set(selectedIds);
  const editingOwnerId = elements.prayerForm.dataset.prayerOwnerUserId;
  const editable = canEdit ?? (!editingOwnerId || editingOwnerId === state.userId);
  const accounts = state.registeredPartners.filter((account) => account.user_id !== state.userId);
  const availableIds = new Set(accounts.map((account) => account.user_id));
  elements.prayerShareUsers.replaceChildren();
  const appendAccount = (userId, name) => {
    const label = document.createElement("label");
    label.className = "prayer-share-user-option";
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.value = userId;
    checkbox.checked = selected.has(userId);
    checkbox.disabled = !editable;
    label.append(checkbox, document.createTextNode(name));
    elements.prayerShareUsers.append(label);
  };
  accounts.forEach((account) => appendAccount(account.user_id, account.display_name));
  [...selected].filter((userId) => !availableIds.has(userId)).forEach((userId) => {
    appendAccount(userId, userId === state.userId ? state.displayName || "Your account" : "Unavailable account");
  });
  if (!accounts.length && !selected.size) {
    const empty = document.createElement("span");
    empty.className = "muted";
    empty.textContent = "No other registered accounts available.";
    elements.prayerShareUsers.append(empty);
  }
  elements.prayerShareUsersHelp.textContent = state.registeredPartnerError
    ? `Could not load registered accounts: ${state.registeredPartnerError}`
    : editable
      ? "Check the name of anyone you want to share this prayer with."
      : "Only the prayer owner can change who this prayer is shared with.";
}

function renderPrayerCategories() {
  elements.prayerCategoryList.replaceChildren();
  if (!state.prayerCategories.length) {
    const empty = document.createElement("li");
    empty.className = "empty-state";
    empty.textContent = "No custom categories yet.";
    elements.prayerCategoryList.append(empty);
    return;
  }
  state.prayerCategories.forEach((category) => {
    const row = document.createElement("li");
    row.className = "prayer-category-item";
    row.dataset.prayerId = category.id;
    const name = document.createElement("span");
    name.className = "prayer-category-label";
    name.textContent = category.name;
    const input = document.createElement("input");
    input.type = "text";
    input.value = category.name;
    input.maxLength = 60;
    input.className = "prayer-category-rename";
    input.hidden = true;
    input.setAttribute("aria-label", `Rename ${category.name}`);
    const actions = document.createElement("div");
    actions.className = "prayer-category-actions";
    appendPrayerAction(actions, "Rename", "rename-category", category.id);
    appendPrayerAction(actions, "Save", "save-category", category.id);
    appendPrayerAction(actions, "Delete", "delete-category", category.id, "button button-danger");
    actions.querySelector('[data-prayer-action="save-category"]').hidden = true;
    row.append(name, input, actions);
    elements.prayerCategoryList.append(row);
  });
}

function renderPrayerList() {
  const active = state.prayers.filter((prayer) => prayer.status === "active");
  const archived = state.prayers.filter((prayer) => prayer.status === "answered")
    .sort((left, right) => String(right.answered_at || "").localeCompare(String(left.answered_at || "")));
  renderPrayerArchiveConclusionFilter(archived);
  const archiveFilter = elements.prayerArchiveConclusionFilter.value || "all";
  const filteredArchived = archived.filter((prayer) => {
    if (archiveFilter === "none") return !String(prayer.conclusion_type || "").trim();
    if (archiveFilter.startsWith("conclusion:")) {
      return String(prayer.conclusion_type || "").trim() === archiveFilter.slice("conclusion:".length);
    }
    return true;
  });
  const filter = elements.prayerFilterCategory.value || "all";
  const search = elements.prayerSearch.value.trim().toLocaleLowerCase();
  const filtered = active.filter((prayer) => {
    if (filter === "pinned" && !prayer.is_pinned) return false;
    if (filter === "shared" && !prayer.shared_with_email && !prayer.shared_with_user_ids?.length) return false;
    if (filter.startsWith("category:") && !prayerCategoryNames(prayer)
      .some((name) => name.toLocaleLowerCase() === filter.slice("category:".length).toLocaleLowerCase())) return false;
    if (search) {
      const haystack = [
        prayer.title,
        prayer.details,
        ...prayerCategoryNames(prayer),
        prayer.scripture_ref,
        ...(Array.isArray(prayer.updates) ? prayer.updates.map((update) => update.text) : []),
      ].join(" ").toLocaleLowerCase();
      if (!haystack.includes(search)) return false;
    }
    return true;
  }).sort((left, right) => {
    if (left.is_pinned !== right.is_pinned) return left.is_pinned ? -1 : 1;
    if (elements.prayerSort.value === "newest") return String(right.created_at).localeCompare(String(left.created_at));
    if (elements.prayerSort.value === "oldest") return String(left.created_at).localeCompare(String(right.created_at));
    if (!left.last_prayed_at || !right.last_prayed_at) {
      if (!left.last_prayed_at && right.last_prayed_at) return -1;
      if (left.last_prayed_at && !right.last_prayed_at) return 1;
    } else {
      const prayedOrder = String(left.last_prayed_at).localeCompare(String(right.last_prayed_at));
      if (prayedOrder) return prayedOrder;
    }
    return String(left.created_at).localeCompare(String(right.created_at));
  });
  elements.activePrayerList.replaceChildren();
  if (!filtered.length) {
    const empty = document.createElement("p");
    empty.className = "empty-state prayer-list-empty";
    empty.textContent = active.length ? "No prayers match these filters." : "No active prayers yet. Add a request to begin.";
    elements.activePrayerList.append(empty);
  } else {
    filtered.forEach((prayer) => elements.activePrayerList.append(createPrayerCard(prayer)));
  }
  elements.prayerArchiveList.replaceChildren();
  if (archived.length && !filteredArchived.length) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = "No archived prayers match this conclusion.";
    elements.prayerArchiveList.append(empty);
  } else {
    filteredArchived.forEach((prayer) => elements.prayerArchiveList.append(createPrayerCard(prayer, true)));
  }
  elements.prayerArchiveCount.textContent = archiveFilter === "all"
    ? `${archived.length} ${archived.length === 1 ? "prayer" : "prayers"}`
    : `${filteredArchived.length} of ${archived.length} prayers`;
  elements.prayerArchiveEmpty.hidden = archived.length > 0;
  elements.prayerArchiveEmpty.textContent = "Answered prayers will appear here.";
  renderPrayerCategoryOptions();
  renderPrayerShareOptions();
  renderPrayerCategories();
  renderPinnedPrayers();
}

function renderPinnedPrayers() {
  const pinned = state.prayers.filter((prayer) => prayer.status === "active" && prayer.is_pinned);
  elements.pinnedPrayersList.replaceChildren();
  elements.pinnedPrayersCard.hidden = pinned.length === 0;
  pinned.forEach((prayer) => {
    const row = document.createElement("li");
    row.className = "pinned-prayer-item";
    const details = document.createElement("div");
    const title = document.createElement("strong");
    title.textContent = prayer.title;
    const category = document.createElement("small");
    category.textContent = prayerCategoryNames(prayer).join(" · ");
    details.append(title, category);
    row.append(details, appendPrayerAction(document.createElement("div"), "Prayed", "prayed", prayer.id, "button button-primary"));
    elements.pinnedPrayersList.append(row);
  });
}

async function loadPrayers() {
  elements.prayersStatus.hidden = false;
  elements.prayersStatus.textContent = "Loading prayers…";
  try {
    const [categories, prayers] = await Promise.all([
      requestJson("/api/prayer-categories"),
      requestJson("/api/prayers"),
    ]);
    state.prayerCategories = categories;
    state.prayers = prayers;
    elements.prayersStatus.hidden = true;
    renderPrayerList();
  } catch (error) {
    elements.prayersStatus.textContent = `Could not load prayers: ${error.message}`;
    elements.prayersStatus.hidden = false;
    state.prayers = [];
    renderPrayerList();
  }
}

function resetPrayerForm() {
  elements.prayerForm.reset();
  elements.prayerEditId.value = "";
  delete elements.prayerForm.dataset.prayerOwnerUserId;
  elements.prayerFormTitle.textContent = "Add a prayer";
  elements.prayerSaveButton.textContent = "Save prayer";
  elements.prayerNewCategoryField.hidden = true;
  elements.prayerNewCategory.required = false;
  elements.prayerNewCategoryToggle.setAttribute("aria-expanded", "false");
  state.prayerSelectedCategories = ["General"];
  if (elements.prayerSharedEmail) elements.prayerSharedEmail.disabled = false;
  elements.prayerFormMessage.textContent = "";
  elements.prayerAddToggle.setAttribute("aria-expanded", "false");
  elements.prayerFormPanel.hidden = true;
  renderPrayerCategoryOptions();
  renderPrayerShareOptions([], true);
}

function editPrayer(prayer) {
  elements.prayerFormPanel.hidden = false;
  elements.prayerAddToggle.setAttribute("aria-expanded", "true");
  elements.prayerNewCategoryField.hidden = true;
  elements.prayerNewCategory.required = false;
  elements.prayerNewCategoryToggle.setAttribute("aria-expanded", "false");
  elements.prayerEditId.value = prayer.id;
  elements.prayerForm.dataset.prayerOwnerUserId = prayer.user_id;
  elements.prayerFormTitle.textContent = "Edit prayer";
  elements.prayerSaveButton.textContent = "Save changes";
  elements.prayerTitle.value = prayer.title;
  elements.prayerDetails.value = prayer.details || "";
  state.prayerSelectedCategories = prayerCategoryNames(prayer);
  renderPrayerCategoryOptions();
  elements.prayerScriptureRef.value = prayer.scripture_ref || "";
  if (elements.prayerSharedEmail) {
    elements.prayerSharedEmail.value = prayer.shared_with_email || "";
    elements.prayerSharedEmail.disabled = prayer.user_id !== state.userId;
  }
  elements.prayerPin.checked = Boolean(prayer.is_pinned);
  renderPrayerShareOptions(prayer.shared_with_user_ids || [], prayer.user_id === state.userId);
  elements.prayerTitle.focus();
}

async function submitPrayerForm(event) {
  event.preventDefault();
  elements.prayerSaveButton.disabled = true;
  elements.prayerFormMessage.textContent = "Saving prayer…";
  try {
    const requiredControls = [
      ["prayer title", elements.prayerTitle],
      ["request notes", elements.prayerDetails],
      ["prayer category options", elements.prayerCategoryOptions],
      ["new category", elements.prayerNewCategory],
      ["Scripture reference", elements.prayerScriptureRef],
      ["prayer ID", elements.prayerEditId],
      ["sharing accounts", elements.prayerShareUsers],
      ["pin option", elements.prayerPin],
    ];
    const missingControl = requiredControls.find(([, control]) => !control);
    if (missingControl) throw new Error(`Prayer form is missing its ${missingControl[0]} field. Reload the page and try again.`);
    if (elements.prayerScriptureRef.value.trim() && !findBibleReference(elements.prayerScriptureRef.value.trim())) {
      throw new Error("Enter a valid Bible reference, such as Philippians 4:6-7.");
    }
    let categoryNames = [...elements.prayerCategoryOptions.querySelectorAll("input:checked")]
      .map((checkbox) => checkbox.value);
    if (!elements.prayerNewCategoryField.hidden) {
      const category = await requestJson("/api/prayer-categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: elements.prayerNewCategory.value }),
      });
      if (!categoryNames.some((name) => name.toLocaleLowerCase() === category.name.toLocaleLowerCase())) {
        categoryNames.push(category.name);
      }
    }
    if (!categoryNames.length) throw new Error("Choose at least one prayer category.");
    const id = elements.prayerEditId.value;
    await requestJson(id ? `/api/prayers/${id}` : "/api/prayers", {
      method: id ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: elements.prayerTitle.value,
        details: elements.prayerDetails.value,
        category_names: categoryNames,
        scripture_ref: elements.prayerScriptureRef.value,
        shared_with_user_ids: [...elements.prayerShareUsers.querySelectorAll("input:checked")]
          .map((checkbox) => checkbox.value),
        ...(elements.prayerSharedEmail ? { shared_with_email: elements.prayerSharedEmail.value } : {}),
        is_pinned: elements.prayerPin.checked,
      }),
    });
    resetPrayerForm();
    await loadPrayers();
    showToast(id ? "Prayer updated." : "Prayer added.");
  } catch (error) {
    elements.prayerFormMessage.textContent = error.message;
  } finally {
    elements.prayerSaveButton.disabled = false;
  }
}

async function performPrayerAction(action, prayerId) {
  const prayer = state.prayers.find((item) => item.id === prayerId);
  if (!prayer && action !== "delete-category" && action !== "save-category" && action !== "rename-category") return;
  try {
    if (action === "prayed") {
      await requestJson(`/api/prayers/${prayerId}/prayed`, { method: "POST" });
      await loadPrayers();
      showToast("Prayer marked as prayed.");
    } else if (action === "pin") {
      await requestJson(`/api/prayers/${prayerId}/pin`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_pinned: !prayer.is_pinned }),
      });
      await loadPrayers();
    } else if (action === "edit") {
      editPrayer(prayer);
    } else if (action === "delete") {
      if (!window.confirm(`Delete the prayer “${prayer.title}”?`)) return;
      await requestJson(`/api/prayers/${prayerId}`, { method: "DELETE" });
      await loadPrayers();
      await loadReadingStatisticsIfVisible();
      showToast("Prayer deleted.");
    } else if (action === "answered") {
      elements.prayerAnsweredForm.reset();
      elements.prayerRelatedFields.hidden = true;
      elements.prayerRelatedTitle.required = false;
      elements.prayerAnswerSubmit.textContent = "Move to archive";
      elements.prayerAnsweredId.value = prayerId;
      elements.prayerAnsweredDate.value = dateKeyInNewYork();
      renderPrayerConclusionOptions();
      elements.prayerAnswerMessage.textContent = "";
      elements.prayerAnsweredDialog.showModal();
    } else if (action === "reopen") {
      await requestJson(`/api/prayers/${prayerId}/reopen`, { method: "POST" });
      await loadPrayers();
      await loadReadingStatisticsIfVisible();
      showToast("Prayer reopened.");
    } else if (action === "add-update") {
      showPrayerUpdateForm(prayerId);
    } else if (action === "delete-category") {
      const category = state.prayerCategories.find((item) => item.id === prayerId);
      if (!category || !window.confirm(`Delete the “${category.name}” category?`)) return;
      await requestJson(`/api/prayer-categories/${prayerId}`, { method: "DELETE" });
      await loadPrayers();
      elements.prayerCategoryMessage.textContent = "Category deleted.";
    } else if (action === "rename-category") {
      const row = elements.prayerCategoryList.querySelector(`[data-prayer-id="${prayerId}"]`);
      if (!row) return;
      row.querySelector(".prayer-category-label").setAttribute("hidden", "");
      row.querySelector(".prayer-category-rename").removeAttribute("hidden");
      row.querySelector('[data-prayer-action="rename-category"]').hidden = true;
      row.querySelector('[data-prayer-action="save-category"]').hidden = false;
      row.querySelector(".prayer-category-rename").focus();
    } else if (action === "save-category") {
      const row = elements.prayerCategoryList.querySelector(`[data-prayer-id="${prayerId}"]`);
      const name = row?.querySelector(".prayer-category-rename").value || "";
      await requestJson(`/api/prayer-categories/${prayerId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      await loadPrayers();
      elements.prayerCategoryMessage.textContent = "Category updated.";
    }
  } catch (error) {
    if (action === "answered") elements.prayerAnswerMessage.textContent = error.message;
    else showToast(error.message, true);
  }
}

function showPrayerUpdateForm(prayerId) {
  const card = elements.activePrayerList.querySelector(`[data-prayer-id="${prayerId}"]`);
  if (!card || card.querySelector(".prayer-update-form")) return;
  const form = document.createElement("form");
  form.className = "prayer-update-form";
  form.dataset.prayerId = prayerId;
  const input = document.createElement("textarea");
  input.rows = 2;
  input.maxLength = 2000;
  input.required = true;
  input.placeholder = "Add a progress update…";
  input.setAttribute("aria-label", "Prayer update");
  const submit = document.createElement("button");
  submit.type = "submit";
  submit.className = "button button-primary";
  submit.textContent = "Save update";
  form.append(input, submit);
  card.append(form);
  input.focus();
}

async function submitPrayerUpdate(event) {
  event.preventDefault();
  const form = event.target;
  const submit = form.querySelector('button[type="submit"]');
  submit.disabled = true;
  try {
    await requestJson(`/api/prayers/${form.dataset.prayerId}/updates`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: form.querySelector("textarea").value }),
    });
    await loadPrayers();
    showToast("Prayer update added.");
  } catch (error) {
    showToast(error.message, true);
    submit.disabled = false;
  }
}

async function showPrayerPassage(reference) {
  const normalizedReference = findBibleReference(reference);
  if (!normalizedReference) {
    showToast("This prayer has an invalid Scripture reference.", true);
    return;
  }
  const requestId = ++state.prayerRequestId;
  elements.prayerPassagePreview.hidden = false;
  elements.prayerPassageTitle.textContent = normalizedReference;
  elements.prayerPassageResult.replaceChildren();
  const loading = document.createElement("p");
  loading.className = "muted";
  loading.textContent = "Loading passage…";
  elements.prayerPassageResult.append(loading);
  try {
    const payload = await requestJson(`/api/esv?q=${encodeURIComponent(normalizedReference)}`);
    if (requestId !== state.prayerRequestId) return;
    elements.prayerPassageTitle.textContent = payload.reference;
    elements.prayerPassageResult.replaceChildren();
    renderPassageVerses(payload.text, elements.prayerPassageResult);
  } catch (error) {
    if (requestId !== state.prayerRequestId) return;
    const message = document.createElement("p");
    message.className = "muted";
    message.textContent = error.message;
    elements.prayerPassageResult.replaceChildren(message);
  }
}

// --- Reading statistics and scripture coverage ---
function appendStatCard(title, value, description) {
  const card = document.createElement("article");
  card.className = "stats-card panel-card";
  if (title === "ANSWERED PRAYERS") card.classList.add("stats-card-quiet");
  const label = document.createElement("p");
  label.className = "eyebrow";
  label.textContent = title;
  const number = document.createElement("strong");
  number.className = "stats-value";
  number.textContent = value;
  const hint = document.createElement("p");
  hint.className = "muted";
  hint.textContent = description;
  card.append(label, number, hint);
  elements.statsSummary.append(card);
}

function renderReadingHeatmap(dailyCounts = {}) {
  const heatmap = elements.statsHeatmap;
  if (!heatmap) return;
  heatmap.replaceChildren();

  const grid = document.createElement("div");
  grid.className = "stats-heatmap-grid";
  grid.setAttribute("role", "group");
  grid.setAttribute("aria-label", "Daily chapters read over the last 26 weeks");
  const today = dateKeyInNewYork();
  const todayNumber = Math.floor(Date.parse(`${today}T00:00:00Z`) / 86400000);
  const todayWeekday = new Date(`${today}T12:00:00Z`).getUTCDay();
  const firstDayNumber = todayNumber - todayWeekday - (25 * 7);
  const dateFormatter = new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  for (let dayNumber = firstDayNumber; dayNumber <= todayNumber; dayNumber += 1) {
    const date = new Date(dayNumber * 86400000);
    const dateKey = date.toISOString().slice(0, 10);
    const weekday = date.getUTCDay();
    const week = Math.floor((dayNumber - firstDayNumber) / 7);
    const count = dailyCounts[dateKey] || 0;
    const level = count === 0 ? 0 : count === 1 ? 1 : count <= 3 ? 2 : 3;
    const cell = document.createElement("span");
    const description = `${dateFormatter.format(date)}: ${count ? `${count} ${count === 1 ? "chapter" : "chapters"} read` : "No chapters logged"}`;
    cell.className = "heatmap-cell";
    cell.dataset.level = String(level);
    cell.title = description;
    cell.setAttribute("aria-label", description);
    cell.setAttribute("role", "img");
    cell.style.gridColumn = String(week + 1);
    cell.style.gridRow = String(weekday + 1);
    grid.append(cell);
  }
  heatmap.append(grid);
}

function renderReadingStatistics(stats, answeredPrayerTotal = null) {
  elements.statsStatus.hidden = true;
  elements.statsSummary.replaceChildren();
  renderReadingHeatmap(stats.daily_counts);
  elements.statsTestamentProgress.replaceChildren();
  elements.statsBookList.replaceChildren();
  elements.statsResetAllButton.hidden = false;
  elements.statsResetAllButton.dataset.resetBookKeys = JSON.stringify(stats.books.map((book) => book.key));
  if (!state.activeProfileId) {
    appendStatCard("NOTES TAKEN", stats.note_count.toLocaleString(), "Notes in your study library");
    if (Number.isInteger(answeredPrayerTotal)) {
      appendStatCard("ANSWERED PRAYERS", answeredPrayerTotal.toLocaleString(), "Prayers moved to your archive");
    }
  }
  appendStatCard("CHAPTERS READ", stats.chapter_reads.toLocaleString(), "Includes rereading the same chapter");
  appendStatCard("BIBLE READ-THROUGHS", stats.bible_read_throughs.toLocaleString(), "How many times you've read the entire Bible");
  appendStatCard(
    "CHAPTERS COVERED",
    `${stats.unique_chapters_read.toLocaleString()} / ${stats.total_chapters.toLocaleString()}`,
    "Distinct chapters logged or checked off in Daily Study",
  );
  appendStatCard("BOOKS COMPLETED", `${stats.completed_books} / ${stats.books.length}`, "Every chapter read at least once");
  appendStatCard("READING DAYS", stats.reading_days.toLocaleString(), "Days with at least one chapter read");
  appendStatCard(
    "CURRENT STREAK",
    `${stats.reading_streak.toLocaleString()} ${stats.reading_streak === 1 ? "day" : "days"}`,
    stats.reading_streak ? "Read at least one chapter each day" : "Read a chapter today to start a streak",
  );

  stats.testaments.forEach((testament) => {
    const row = document.createElement("div");
    row.className = "testament-row";
    const label = document.createElement("div");
    label.className = "testament-label";
    const name = document.createElement("strong");
    name.textContent = testament.name;
    const count = document.createElement("span");
    count.textContent = `${testament.unique_chapters_read} of ${testament.total_chapters} chapters`;
    label.append(name, count);
    const resetButton = document.createElement("button");
    resetButton.className = "button button-quiet stats-testament-reset";
    resetButton.type = "button";
    resetButton.dataset.resetBookKeys = JSON.stringify(
      stats.books.filter((book) => book.testament === testament.name).map((book) => book.key),
    );
    resetButton.dataset.resetDescription = testament.name;
    resetButton.textContent = `Reset ${testament.name}`;
    label.append(resetButton);
    const progress = document.createElement("div");
    progress.className = "progress-track";
    const bar = document.createElement("span");
    const percent = testament.total_chapters
      ? Math.round((testament.unique_chapters_read / testament.total_chapters) * 100)
      : 0;
    bar.style.width = `${percent}%`;
    progress.append(bar);
    row.append(label, progress);
    elements.statsTestamentProgress.append(row);
  });

  stats.books.forEach((book) => {
    const entry = document.createElement("div");
    entry.className = "stats-book-entry";
    const details = document.createElement("details");
    details.className = "stats-book";
    const summary = document.createElement("summary");
    const heading = document.createElement("span");
    heading.className = "stats-book-heading";
    const name = document.createElement("strong");
    name.textContent = book.name;
    const count = document.createElement("span");
    count.textContent = `${book.unique_chapters_read} / ${book.total_chapters} chapters · ${book.read_throughs} whole-book ${book.read_throughs === 1 ? "read" : "reads"}`;
    heading.append(name, count);
    summary.append(heading);
    const progress = document.createElement("span");
    progress.className = "progress-track stats-book-progress";
    const bar = document.createElement("span");
    bar.style.width = `${Math.round((book.unique_chapters_read / book.total_chapters) * 100)}%`;
    progress.append(bar);
    summary.append(progress);
    const chapters = document.createElement("div");
    chapters.className = "stats-chapters";
    book.chapters.forEach((chapter) => {
      const item = document.createElement("span");
      item.className = "stats-chapter";
      item.classList.toggle("read", chapter.progress_reads > 0);
      item.title = `${book.name} ${chapter.chapter}: read ${chapter.reads} ${chapter.reads === 1 ? "time" : "times"}`;
      item.setAttribute("aria-label", item.title);
      const chapterNumber = document.createElement("span");
      chapterNumber.textContent = chapter.chapter;
      const readCount = document.createElement("small");
      readCount.textContent = chapter.reads ? `${chapter.reads}×` : "—";
      item.append(chapterNumber, readCount);
      chapters.append(item);
    });
    details.append(summary, chapters);
    const resetButton = document.createElement("button");
    resetButton.className = "button button-quiet stats-book-reset";
    resetButton.type = "button";
    resetButton.dataset.resetBookKey = book.key;
    resetButton.dataset.resetBookName = book.name;
    resetButton.textContent = `Reset ${book.name} progress`;
    details.append(resetButton);
    entry.append(details);
    elements.statsBookList.append(entry);
  });
}

async function resetReadingProgress(bookKeys, bookDescription, button) {
  if (!window.confirm(`Reset progress through ${bookDescription}? Reading history and read counts will be kept.`)) return;
  button.disabled = true;
  try {
    await requestJson("/api/reading-progress-resets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ book_keys: bookKeys }),
    });
    const refreshed = await loadReadingStatistics();
    showToast(
      refreshed
        ? `${bookDescription} progress reset. Reading history was kept.`
        : `${bookDescription} progress reset, but stats could not be refreshed.`,
      !refreshed,
    );
  } catch (error) {
    showToast(error.message, true);
  } finally {
    button.disabled = false;
  }
}

async function loadReadingStatistics() {
  elements.statsRefreshButton.disabled = true;
  elements.statsStatus.hidden = false;
  elements.statsStatus.textContent = "Loading your reading stats…";
  try {
    const stats = await requestJson("/api/reading-statistics");
    let answeredPrayerTotal = null;
    let prayerCountError = "";
    if (!state.activeProfileId) {
      try {
        answeredPrayerTotal = (await requestJson("/api/prayers/answered-count")).count;
      } catch (error) {
        prayerCountError = error.message;
      }
    }
    renderReadingStatistics(stats, answeredPrayerTotal);
    if (prayerCountError) {
      elements.statsStatus.hidden = false;
      elements.statsStatus.textContent = `Could not load answered prayer count: ${prayerCountError}`;
    }
    return true;
  } catch (error) {
    elements.statsSummary.replaceChildren();
    elements.statsHeatmap?.replaceChildren();
    elements.statsTestamentProgress.replaceChildren();
    elements.statsBookList.replaceChildren();
    elements.statsStatus.textContent = `Could not load reading stats: ${error.message}`;
    return false;
  } finally {
    elements.statsRefreshButton.disabled = false;
  }
}

// --- View switching and Bible passage lookup ---
function setActiveView(view) {
  const nextView = ["today", "prayers", "stats", "account"].includes(view) ? view : "library";
  if (state.noteDirty && state.activeView !== nextView) {
    if (!window.confirm("Discard unsaved note changes and switch views?")) return false;
    state.noteDirty = false;
  }
  state.activeView = nextView;
  const showingToday = state.activeView === "today";
  elements.libraryView.hidden = state.activeView !== "library";
  elements.todayView.hidden = !showingToday;
  elements.prayersView.hidden = state.activeView !== "prayers";
  elements.statsView.hidden = state.activeView !== "stats";
  elements.accountView.hidden = state.activeView !== "account";
  elements.navLinks.forEach((link) => {
    const active = link.dataset.view === state.activeView;
    link.classList.toggle("active", active);
    if (active) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });
  return true;
}

async function lookupEsv(event) {
  event.preventDefault();
  const reference = elements.esvQuery.value.trim();
  if (!reference) return;
  await lookupEsvReference(reference);
}

async function lookupEsvReference(reference) {
  const requestId = ++state.passageRequestId;
  const normalizedReference = findBibleReference(reference);
  if (!normalizedReference) {
    elements.esvButton.disabled = false;
    elements.esvResult.hidden = false;
    elements.esvResult.replaceChildren();
    const message = document.createElement("p");
    message.className = "muted";
    message.textContent = `Invalid Bible reference: ${reference}.`;
    elements.esvResult.append(message);
    return;
  }
  reference = normalizedReference;
  elements.esvButton.disabled = true;
  elements.esvResult.hidden = false;
  elements.esvResult.textContent = "Looking up passage…";
  try {
    const payload = await requestJson(`/api/esv?q=${encodeURIComponent(reference)}`);
    if (requestId !== state.passageRequestId) return;
    elements.esvResult.replaceChildren();
    const heading = document.createElement("p");
    heading.className = "esv-reference";
    heading.textContent = payload.reference;
    elements.esvResult.append(heading);
    renderPassageVerses(payload.text);
  } catch (error) {
    if (requestId !== state.passageRequestId) return;
    elements.esvResult.replaceChildren();
    const message = document.createElement("p");
    message.className = "muted";
    message.textContent = error.message;
    elements.esvResult.append(message);
  } finally {
    if (requestId === state.passageRequestId) {
      elements.esvButton.disabled = false;
    }
  }
}

function renderPassageVerses(text, container = elements.esvResult) {
  const markers = [...text.matchAll(/\[(\d+)\]\s*/g)];
  if (!markers.length) {
    const paragraph = document.createElement("p");
    paragraph.className = "esv-unmarked-text";
    paragraph.textContent = text;
    container.append(paragraph);
    return;
  }

  const introduction = text.slice(0, markers[0].index).trim();
  if (introduction) {
    const paragraph = document.createElement("p");
    paragraph.className = "esv-unmarked-text";
    paragraph.textContent = introduction;
    container.append(paragraph);
  }

  const verses = document.createElement("div");
  verses.className = "esv-verses";
  markers.forEach((marker, index) => {
    const start = marker.index + marker[0].length;
    const end = markers[index + 1]?.index ?? text.length;
    const verse = document.createElement("p");
    verse.className = "esv-verse";
    const number = document.createElement("span");
    number.className = "esv-verse-number";
    number.textContent = marker[1];
    verse.append(number, document.createTextNode(` ${text.slice(start, end).trim()}`));
    verses.append(verse);
  });
  container.append(verses);
}

// --- UI event wiring ---
elements.passageToggle.addEventListener("click", () => {
  setPassagePanelVisible(elements.passagePanel.hidden);
});
elements.saveButton.addEventListener("click", saveNote);
elements.deleteButton.addEventListener("click", deleteNote);
elements.refreshButton.addEventListener("click", refreshLibrary);
elements.todayRefreshButton.addEventListener("click", loadReadingPlan);
elements.quickReadingForm.addEventListener("submit", saveQuickChapterReading);
setSelectedScheduleDate(dateKeyInNewYork());
elements.bookPlanStartDate.value = dateKeyInNewYork();
elements.taskStartDate.value = dateKeyInNewYork();
updateTaskCadenceUI();
if (elements.scheduleDate) {
  elements.scheduleDate.addEventListener("change", () => {
    setSelectedScheduleDate(elements.scheduleDate.value);
    loadReadingPlan();
  });
}
elements.bookPlanMode.addEventListener("change", updateBookPlanMode);
populateBookPlanBookSelect();
elements.bookPlanAddBookButton.addEventListener("click", addBookPlanBook);
if (elements.bookPlanCadenceType) {
  elements.bookPlanCadenceType.addEventListener("change", updateBookPlanCadenceUI);
}
if (elements.bookPlanInterval) {
  elements.bookPlanInterval.addEventListener("input", updateBookPlanPreview);
}
if (elements.bookPlanChapters) {
  elements.bookPlanChapters.addEventListener("input", updateBookPlanPreview);
}
if (elements.bookPlanStartDate) {
  elements.bookPlanStartDate.addEventListener("input", updateBookPlanPreview);
}
if (elements.bookPlanSelections) {
  elements.bookPlanSelections.addEventListener("input", updateBookPlanPreview);
}
document.querySelectorAll('input[name="book-plan-day"]').forEach((cb) => {
  cb.addEventListener("change", updateBookPlanPreview);
});
if (elements.bookPlanDaysAll) {
  elements.bookPlanDaysAll.addEventListener("click", () => {
    document.querySelectorAll('input[name="book-plan-day"]').forEach((cb) => { cb.checked = true; });
    updateBookPlanPreview();
  });
}
if (elements.bookPlanDaysWeekdays) {
  elements.bookPlanDaysWeekdays.addEventListener("click", () => {
    document.querySelectorAll('input[name="book-plan-day"]').forEach((cb) => {
      cb.checked = [1, 2, 3, 4, 5].includes(Number(cb.value));
    });
    updateBookPlanPreview();
  });
}
if (elements.bookPlanDaysWeekends) {
  elements.bookPlanDaysWeekends.addEventListener("click", () => {
    document.querySelectorAll('input[name="book-plan-day"]').forEach((cb) => {
      cb.checked = [0, 6].includes(Number(cb.value));
    });
    updateBookPlanPreview();
  });
}
updateBookPlanCadenceUI();
updateBookPlanMode();
updateBookPlanPreview();
elements.bookPlanSettingsButton.addEventListener("click", () => {
  const open = elements.bookPlanSettings.hidden;
  elements.bookPlanSettings.hidden = !open;
  elements.bookPlanSettingsButton.setAttribute("aria-expanded", String(open));
  if (open) elements.bookPlanTitle.focus();
});
elements.bookPlanForm.addEventListener("submit", saveBookReadingPlan);
elements.bookPlanCancel.addEventListener("click", resetBookPlanForm);
elements.taskSettingsButton.addEventListener("click", () => {
  const open = elements.taskSettings.hidden;
  elements.taskSettings.hidden = !open;
  elements.taskSettingsButton.setAttribute("aria-expanded", String(open));
  if (open) loadRecurringTasks().catch((error) => showToast(error.message, true));
});
elements.taskForm.addEventListener("submit", saveRecurringTask);
elements.taskCancelEdit.addEventListener("click", resetTaskForm);
elements.taskCadenceType.addEventListener("change", updateTaskCadenceUI);
elements.taskInterval.addEventListener("input", updateTaskPreview);
elements.taskStartDate.addEventListener("input", updateTaskPreview);
document.querySelectorAll('input[name="task-day"]').forEach((checkbox) => {
  checkbox.addEventListener("change", updateTaskPreview);
});
elements.taskDaysAll.addEventListener("click", () => {
  document.querySelectorAll('input[name="task-day"]').forEach((checkbox) => { checkbox.checked = true; });
  updateTaskPreview();
});
elements.taskDaysWeekdays.addEventListener("click", () => {
  document.querySelectorAll('input[name="task-day"]').forEach((checkbox) => {
    checkbox.checked = [1, 2, 3, 4, 5].includes(Number(checkbox.value));
  });
  updateTaskPreview();
});
elements.taskDaysWeekends.addEventListener("click", () => {
  document.querySelectorAll('input[name="task-day"]').forEach((checkbox) => {
    checkbox.checked = [0, 6].includes(Number(checkbox.value));
  });
  updateTaskPreview();
});
elements.formattingToolbar.addEventListener("mousedown", (event) => {
  rememberEditorSelection();
  if (event.target instanceof Element && event.target.closest("button")) event.preventDefault();
});
elements.formattingToolbar.addEventListener("click", (event) => {
  const button = event.target instanceof Element
    ? event.target.closest("[data-editor-command], [data-editor-wrap]")
    : null;
  if (!button) return;
  if (button.dataset.editorCommand) {
    if (button.dataset.editorCommand === "insertUnorderedList") {
      applyEditorList("ul");
      return;
    }
    if (button.dataset.editorCommand === "insertOrderedList") {
      applyEditorList("ol");
      return;
    }
    const selection = restoreEditorSelection();
    if (!selection) {
      showToast("Click in the note where you want to format text.", true);
      return;
    }
    document.execCommand(button.dataset.editorCommand, false, null);
    rememberEditorSelection();
  } else if (button.dataset.editorWrap === "underline") {
    wrapEditorSelection("u");
  } else if (button.dataset.editorWrap === "highlight") {
    wrapEditorSelection("mark");
  }
});
elements.headingFormat.addEventListener("change", () => {
  const selection = restoreEditorSelection();
  if (!selection) {
    showToast("Click in the note where you want to format text.", true);
    elements.headingFormat.value = "P";
    return;
  }
  const range = selection.getRangeAt(0);
  const block = editorBlockAtBoundary(range.startContainer, range.startOffset, false)
    || editorBlockAtBoundary(range.endContainer, range.endOffset, true);
  if (block?.closest("blockquote")) {
    showToast("Formatting inside quotations is not supported.", true);
    elements.headingFormat.value = "P";
    return;
  }
  document.execCommand("formatBlock", false, elements.headingFormat.value);
  elements.headingFormat.value = "P";
  rememberEditorSelection();
});
elements.textColor.addEventListener("pointerdown", rememberEditorSelection);
elements.textColor.addEventListener("change", () => {
  wrapEditorSelection("span", elements.textColor.value);
});
elements.insertNoteReference.addEventListener("click", () => {
  const path = elements.noteReferenceTarget.value;
  const note = state.folders
    .flatMap((folder) => folder.files || [])
    .find((item) => item.path === path);
  if (!note) {
    showToast("Choose a note to cross-reference.", true);
    return;
  }
  insertEditorReference(path, note.name.replace(/\.md$/i, ""));
});
elements.insertBibleReference.addEventListener("click", () => {
  const reference = findBibleReference(elements.bibleReferenceInput.value.trim());
  if (!reference) {
    showToast("Enter a Bible passage reference, such as John 3:16.", true);
    return;
  }
  insertEditorReference(`bible:${reference}`, reference, true);
  elements.bibleReferenceInput.value = "";
});
elements.navLinks.forEach((link) => {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    if (window.location.hash !== link.hash) {
      window.history.pushState(null, "", link.hash);
    }
    setActiveView(link.dataset.view);
    if (link.dataset.view === "today") loadReadingPlan();
    if (link.dataset.view === "prayers") loadPrayers();
    if (link.dataset.view === "stats") loadReadingStatistics();
  });
});
window.addEventListener("popstate", () => {
  const targetView = !window.location.hash || window.location.hash === "#today"
    ? "today"
    : window.location.hash === "#prayers" ? "prayers"
      : window.location.hash === "#stats" ? "stats"
        : window.location.hash === "#account" ? "account" : "library";
  setActiveView(targetView);
  if (targetView === "today") loadReadingPlan();
  if (targetView === "prayers") loadPrayers();
  if (targetView === "stats") loadReadingStatistics();
});
elements.esvForm.addEventListener("submit", lookupEsv);
elements.noteSearchForm.addEventListener("submit", searchNotes);
elements.statsRefreshButton.addEventListener("click", loadReadingStatistics);
elements.statsResetAllButton.addEventListener("click", () => {
  const bookKeys = JSON.parse(elements.statsResetAllButton.dataset.resetBookKeys || "[]");
  void resetReadingProgress(bookKeys, "all Bible books", elements.statsResetAllButton);
});
elements.statsTestamentProgress.addEventListener("click", (event) => {
  const button = event.target.closest("[data-reset-description]");
  if (!button) return;
  void resetReadingProgress(
    JSON.parse(button.dataset.resetBookKeys || "[]"),
    button.dataset.resetDescription,
    button,
  );
});
elements.statsBookList.addEventListener("click", (event) => {
  const button = event.target.closest("[data-reset-book-key]");
  if (!button) return;
  void resetReadingProgress(
    [button.dataset.resetBookKey],
    button.dataset.resetBookName,
    button,
  );
});
elements.prayerAddToggle.addEventListener("click", () => {
  const open = elements.prayerFormPanel.hidden;
  elements.prayerFormPanel.hidden = !open;
  elements.prayerAddToggle.setAttribute("aria-expanded", String(open));
  if (open) elements.prayerTitle.focus();
});
elements.prayerCategoriesToggle.addEventListener("click", () => {
  const open = elements.prayerCategoriesPanel.hidden;
  elements.prayerCategoriesPanel.hidden = !open;
  elements.prayerCategoriesToggle.setAttribute("aria-expanded", String(open));
  if (open) elements.prayerCategoryName.focus();
});
elements.prayerCategoryOptions.addEventListener("change", () => {
  state.prayerSelectedCategories = [...elements.prayerCategoryOptions.querySelectorAll("input:checked")]
    .map((checkbox) => checkbox.value);
});
elements.prayerNewCategoryToggle.addEventListener("click", () => {
  const creating = elements.prayerNewCategoryField.hidden;
  elements.prayerNewCategoryField.hidden = !creating;
  elements.prayerNewCategory.required = creating;
  elements.prayerNewCategoryToggle.setAttribute("aria-expanded", String(creating));
  if (creating) elements.prayerNewCategory.focus();
});
elements.prayerForm.addEventListener("submit", submitPrayerForm);
elements.prayerCancelEdit.addEventListener("click", resetPrayerForm);
elements.prayerFilterCategory.addEventListener("change", renderPrayerList);
elements.prayerArchiveConclusionFilter.addEventListener("change", renderPrayerList);
elements.prayerSearch.addEventListener("input", renderPrayerList);
elements.prayerSort.addEventListener("change", renderPrayerList);
elements.prayerCategoryForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    await requestJson("/api/prayer-categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: elements.prayerCategoryName.value }),
    });
    elements.prayerCategoryForm.reset();
    await loadPrayers();
    elements.prayerCategoryMessage.textContent = "Category added.";
  } catch (error) {
    elements.prayerCategoryMessage.textContent = error.message;
  }
});
for (const list of [elements.activePrayerList, elements.prayerArchiveList, elements.pinnedPrayersList, elements.prayerCategoryList]) {
  list.addEventListener("click", (event) => {
    const related = event.target instanceof Element ? event.target.closest("[data-prayer-related-id]") : null;
    if (related) {
      let target = document.getElementById(`prayer-${related.dataset.prayerRelatedId}`);
      if (!target) {
        elements.prayerArchiveConclusionFilter.value = "all";
        elements.prayerFilterCategory.value = "all";
        elements.prayerSearch.value = "";
        renderPrayerList();
        target = document.getElementById(`prayer-${related.dataset.prayerRelatedId}`);
      }
      if (target) {
        const archive = target.closest(".prayer-archive");
        if (archive instanceof HTMLDetailsElement) archive.open = true;
        target.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      return;
    }
    const button = event.target instanceof Element ? event.target.closest("[data-prayer-action]") : null;
    if (button) performPrayerAction(button.dataset.prayerAction, button.dataset.prayerId);
  });
  list.addEventListener("submit", submitPrayerUpdate);
}
for (const list of [elements.activePrayerList, elements.prayerArchiveList]) {
  list.addEventListener("click", (event) => {
    const reference = event.target instanceof Element ? event.target.closest("[data-prayer-reference]") : null;
    if (reference) showPrayerPassage(reference.dataset.prayerReference);
  });
}
elements.prayerPassageClose.addEventListener("click", () => {
  state.prayerRequestId += 1;
  elements.prayerPassagePreview.hidden = true;
});
elements.prayerStartRelated.addEventListener("change", () => {
  const enabled = elements.prayerStartRelated.checked;
  elements.prayerRelatedFields.hidden = !enabled;
  elements.prayerRelatedTitle.required = enabled;
  elements.prayerAnswerSubmit.textContent = enabled
    ? "Archive and start related prayer"
    : "Move to archive";
});
elements.prayerAnsweredForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  elements.prayerAnswerSubmit.disabled = true;
  elements.prayerAnswerMessage.textContent = "Saving answered prayer…";
  const startRelatedPrayer = elements.prayerStartRelated.checked;
  try {
    await requestJson(`/api/prayers/${elements.prayerAnsweredId.value}/answered`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        answered_at: elements.prayerAnsweredDate.value,
        conclusion_type: elements.prayerConclusionType.value,
        answer_note: elements.prayerAnswerNote.value,
        ...(startRelatedPrayer ? {
          related_prayer: {
            title: elements.prayerRelatedTitle.value,
            details: elements.prayerRelatedDetails.value,
          },
        } : {}),
      }),
    });
    elements.prayerAnsweredDialog.close();
    await loadPrayers();
    await loadReadingStatisticsIfVisible();
    showToast(startRelatedPrayer ? "Prayer archived and related prayer started." : "Prayer moved to the archive.");
  } catch (error) {
    elements.prayerAnswerMessage.textContent = error.message;
  } finally {
    elements.prayerAnswerSubmit.disabled = false;
  }
});
elements.prayerConclusionType.addEventListener("focus", showPrayerConclusionOptions);
elements.prayerConclusionType.addEventListener("click", showPrayerConclusionOptions);
elements.prayerConclusionType.addEventListener("input", showPrayerConclusionOptions);
elements.prayerConclusionOptions.addEventListener("click", (event) => {
  const option = event.target instanceof Element ? event.target.closest("[data-prayer-conclusion]") : null;
  if (!option) return;
  elements.prayerConclusionType.value = option.dataset.prayerConclusion;
  hidePrayerConclusionOptions();
});
document.addEventListener("focusin", (event) => {
  if (event.target instanceof Node && !elements.prayerConclusionPicker.contains(event.target)) {
    hidePrayerConclusionOptions();
  }
});
document.addEventListener("click", (event) => {
  if (event.target instanceof Node && !elements.prayerConclusionPicker.contains(event.target)) {
    hidePrayerConclusionOptions();
  }
});
elements.prayerAnswerCancel.addEventListener("click", () => elements.prayerAnsweredDialog.close());

// --- Initial route and authenticated-session lifecycle ---
const initialView = !window.location.hash || window.location.hash === "#today"
  ? "today"
  : window.location.hash === "#prayers" ? "prayers"
    : window.location.hash === "#stats" ? "stats"
      : window.location.hash === "#account" ? "account" : "library";
if (!window.location.hash) {
  window.history.replaceState(null, "", "#today");
}
setActiveView(initialView);

elements.noteTitle.addEventListener("input", () => {
  state.noteDirty = true;
});
elements.editor.addEventListener("input", () => {
  state.noteDirty = true;
});
document.addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
    if (state.activeView !== "library" || !state.activeNotePath) return;
    event.preventDefault();
    saveNote();
  }
});
window.addEventListener("beforeunload", (event) => {
  if (!state.noteDirty) return;
  event.preventDefault();
  event.returnValue = "";
});

function reminderPushSupportError() {
  if (!window.isSecureContext) return "Web Push reminders require a secure HTTPS connection.";
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || typeof Notification === "undefined") {
    return "This browser does not support Web Push notifications. On iOS, add the app to your Home Screen and open it there.";
  }
  return "";
}

function updateReminderControls() {
  const supportError = reminderPushSupportError();
  const configured = Boolean(VAPID_PUBLIC_KEY.trim());
  const notificationsAvailable = typeof Notification !== "undefined";
  elements.reminderToggle.textContent = state.reminderEnabled
    ? "Disable reminder"
    : "Enable 9:00 PM reminder";
  elements.reminderToggle.setAttribute("aria-pressed", String(state.reminderEnabled));
  elements.reminderToggle.disabled = !state.userId
    || Boolean(supportError)
    || (!configured && !state.reminderEnabled);
  elements.reminderTestButton.disabled = !state.userId
    || !state.reminderEnabled
    || Boolean(supportError)
    || !configured
    || !notificationsAvailable
    || Notification.permission !== "granted";
}

function decodeVapidPublicKey(value) {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
  return Uint8Array.from(window.atob(padded), (character) => character.charCodeAt(0));
}

async function readyPushRegistration() {
  const supportError = reminderPushSupportError();
  if (supportError) throw new Error(supportError);
  await navigator.serviceWorker.register("./sw.js");
  return navigator.serviceWorker.ready;
}

async function loadReadingReminderSettings() {
  state.reminderEnabled = false;
  if (!state.userId) {
    elements.reminderStatus.textContent = "Sign in to manage your reading reminder.";
    updateReminderControls();
    return;
  }
  const supportError = reminderPushSupportError();
  if (supportError) {
    elements.reminderStatus.textContent = supportError;
    updateReminderControls();
    return;
  }

  try {
    const registration = await readyPushRegistration();
    const subscription = await registration.pushManager.getSubscription();
    if (subscription) {
      const { data, error } = await supabase.from("push_subscriptions")
        .select("enabled")
        .eq("user_id", state.userId)
        .eq("endpoint", subscription.endpoint)
        .maybeSingle();
      if (error) throw error;
      state.reminderEnabled = Boolean(data?.enabled);
    }

    if (!VAPID_PUBLIC_KEY.trim()) {
      elements.reminderStatus.textContent = "Push reminders are not configured yet. Add the public VAPID key in supabase-config.js.";
    } else if (Notification.permission === "denied") {
      elements.reminderStatus.textContent = "Notifications are blocked for this site. Allow them in browser settings to receive reminders.";
    } else {
      elements.reminderStatus.textContent = state.reminderEnabled
        ? "The daily reading reminder is enabled for this browser."
        : "No daily reading reminder is enabled for this browser.";
    }
  } catch (error) {
    elements.reminderStatus.textContent = `Could not load reminder settings: ${error.message}`;
  }
  updateReminderControls();
}

async function enableReadingReminder() {
  if (!state.userId) throw new Error("Sign in to enable a reading reminder.");
  if (!VAPID_PUBLIC_KEY.trim()) throw new Error("Push reminders are not configured yet. Add the public VAPID key in supabase-config.js.");
  const supportError = reminderPushSupportError();
  if (supportError) throw new Error(supportError);
  if (Notification.permission === "denied") {
    throw new Error("Notifications are blocked for this site. Allow them in browser settings.");
  }
  if (Notification.permission === "default" && await Notification.requestPermission() !== "granted") {
    throw new Error("Notification permission was not granted.");
  }

  const registration = await readyPushRegistration();
  let subscription = await registration.pushManager.getSubscription();
  if (!subscription) {
    try {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: decodeVapidPublicKey(VAPID_PUBLIC_KEY),
      });
    } catch (error) {
      throw new Error(`Could not subscribe to Web Push. On iOS, add this app to your Home Screen and open it there. ${error.message}`);
    }
  }
  const keys = subscription.toJSON().keys;
  if (!keys?.p256dh || !keys.auth) throw new Error("The browser returned an incomplete push subscription.");
  const { error } = await supabase.from("push_subscriptions").upsert({
    user_id: state.userId,
    endpoint: subscription.endpoint,
    p256dh: keys.p256dh,
    auth: keys.auth,
    enabled: true,
  }, { onConflict: "endpoint" });
  if (error) throw error;
  state.reminderEnabled = true;
  elements.reminderStatus.textContent = "Daily reading reminder enabled for this browser.";
}

async function disableReadingReminder() {
  if (!state.userId) throw new Error("Sign in to update your reading reminder.");
  const registration = await readyPushRegistration();
  const subscription = await registration.pushManager.getSubscription();
  if (!subscription) {
    state.reminderEnabled = false;
    elements.reminderStatus.textContent = "This browser has no active push subscription.";
    return;
  }
  const { error } = await supabase.from("push_subscriptions")
    .update({ enabled: false })
    .eq("user_id", state.userId)
    .eq("endpoint", subscription.endpoint);
  if (error) throw error;
  state.reminderEnabled = false;
  await subscription.unsubscribe();
  elements.reminderStatus.textContent = "Daily reading reminder disabled for this browser.";
}

async function showSession(session) {
  const authenticated = Boolean(session?.user);
  elements.authPanel.hidden = authenticated;
  elements.appShell.hidden = !authenticated;
  if (!authenticated) {
    clearSignedOutState();
    elements.signedInEmail.textContent = "Supabase";
    elements.signedInEmail.removeAttribute("title");
    return;
  }
  const userChanged = state.userId !== session.user.id;
  if (state.userId && userChanged) clearSignedOutState();
  state.userId = session.user.id;
  state.userEmail = session.user.email || null;
  if (!userChanged) return;
  elements.accountName.value = "";
  elements.accountEmail.textContent = state.userEmail || "Email unavailable";
  elements.accountMessage.textContent = "Loading your account name…";
  elements.signedInEmail.textContent = state.userEmail || "Signed in";
  if (state.userEmail) elements.signedInEmail.title = state.userEmail;
  const requests = [
    loadVault(),
    loadReadingPlan(),
    loadPrayers(),
    loadAccountProfile(session.user),
    loadManagedReaderProfiles(),
    loadRegisteredReadingPartners(),
    loadReadingReminderSettings(),
  ];
  if (state.activeView === "stats") requests.push(loadReadingStatistics());
  await Promise.all(requests);
}

async function loadManagedReaderProfiles() {
  try {
    const [profiles, planProfiles] = await Promise.all([
      requestJson("/api/reader-profiles"),
      requestJson("/api/reading-plan-profiles"),
    ]);
    state.readerProfiles = profiles;
    state.readingPlanProfiles = planProfiles;
    renderManagedReaderProfiles();
    renderReaderProfileSelectors();
  } catch (error) {
    elements.managedReaderMessage.textContent = error.message;
  }
}

async function loadRegisteredReadingPartners() {
  try {
    state.registeredPartners = await requestJson("/api/reading-plan-partners");
    state.registeredPartnerError = "";
  } catch (error) {
    state.registeredPartners = [];
    state.registeredPartnerError = error.message;
  }
  renderReaderProfileSelectors();
  renderPrayerShareOptions();
  if (state.prayers.length) renderPrayerList();
}

function renderReaderProfileSelectors() {
  for (const select of [elements.todayReaderProfile, elements.statsReaderProfile]) {
    if (!select) continue;
    select.replaceChildren(new Option("My Reading", ""));
    state.readingPlanProfiles.forEach((profile) => select.append(new Option(profile.name, profile.id)));
    select.value = state.activeProfileId || "";
  }
  const editingPlan = Boolean(elements.bookPlanEditId.value);
  const canEditPartners = !editingPlan || canEditPlanPartners({
    profile_id: elements.bookPlanForm.dataset.planProfileId || null,
    user_id: elements.bookPlanForm.dataset.planUserId,
  });
  renderBookPlanPartnerProfiles(
    editingPlan ? elements.bookPlanForm.dataset.planProfileId || null : state.activeProfileId,
    undefined,
    undefined,
    canEditPartners,
  );
}

function renderBookPlanPartnerProfiles(
  excludedProfileId,
  selectedProfileIds = selectedPlanPartnerIds("profile"),
  selectedUserIds = selectedPlanPartnerIds("account"),
  canEdit = true,
) {
  const selectedProfiles = new Set(selectedProfileIds.filter((profileId) => profileId && profileId !== excludedProfileId));
  const selectedUsers = new Set(selectedUserIds.filter(Boolean));
  const profiles = state.readingPlanProfiles.filter((profile) => profile.id !== excludedProfileId);
  const accounts = state.registeredPartners.filter((account) => account.user_id !== state.userId);
  elements.bookPlanPartnerProfiles.replaceChildren();
  const appendPartnerGroup = (title, items, idKey, nameKey, type, selectedIds, missingIds = []) => {
    if (!items.length && !missingIds.length) return;
    const group = document.createElement("div");
    group.className = "book-plan-partner-group";
    const heading = document.createElement("span");
    heading.className = "book-plan-partner-heading";
    heading.textContent = title;
    group.append(heading);
    const appendCheckbox = (name, id) => {
      const label = document.createElement("label");
      label.className = "book-plan-partner-option";
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.value = id;
      checkbox.dataset.partnerType = type;
      checkbox.checked = selectedIds.has(id);
      checkbox.disabled = !canEdit;
      label.append(checkbox, document.createTextNode(name));
      group.append(label);
    };
    items.forEach((item) => appendCheckbox(item[nameKey], item[idKey]));
    missingIds.forEach((id) => appendCheckbox(
      type === "profile"
        ? "Unavailable profile"
        : id === state.userId ? state.displayName || "Your account" : "Unavailable account",
      id,
    ));
    elements.bookPlanPartnerProfiles.append(group);
  };
  const availableProfileIds = new Set(profiles.map((profile) => profile.id));
  const availableAccountIds = new Set(accounts.map((account) => account.user_id));
  appendPartnerGroup(
    "Reader profiles",
    profiles,
    "id",
    "name",
    "profile",
    selectedProfiles,
    [...selectedProfiles].filter((profileId) => !availableProfileIds.has(profileId)),
  );
  appendPartnerGroup(
    "Registered accounts",
    accounts,
    "user_id",
    "display_name",
    "account",
    selectedUsers,
    [...selectedUsers].filter((userId) => !availableAccountIds.has(userId)),
  );
  if (!profiles.length && !accounts.length && !selectedProfiles.size && !selectedUsers.size) {
    const empty = document.createElement("span");
    empty.className = "muted";
    empty.textContent = "No other profiles or registered accounts available.";
    elements.bookPlanPartnerProfiles.append(empty);
  }
  elements.bookPlanPartnerHelp.textContent = state.registeredPartnerError
    ? `Could not load registered accounts: ${state.registeredPartnerError}`
    : canEdit
      ? "Select any profiles or registered accounts to share this plan with."
      : "Only the plan creator or profile owner can change who this plan is shared with.";
}

function selectedPlanPartnerIds(type) {
  return [...elements.bookPlanPartnerProfiles.querySelectorAll(`input[data-partner-type="${type}"]:checked`)]
    .map((checkbox) => checkbox.value);
}

function renderManagedReaderProfiles() {
  elements.managedReaderList.replaceChildren();
  if (!state.readerProfiles.length) {
    const empty = document.createElement("li");
    empty.className = "empty-state";
    empty.textContent = "No managed reader profiles yet.";
    elements.managedReaderList.append(empty);
    return;
  }
  state.readerProfiles.forEach((profile) => {
    const row = document.createElement("li");
    row.className = "managed-reader-item";
    const details = document.createElement("div");
    const name = document.createElement("strong");
    name.textContent = profile.name;
    const emails = document.createElement("small");
    emails.textContent = profile.shared_emails?.length ? profile.shared_emails.join(", ") : "Not shared";
    details.append(name, emails);
    const actions = document.createElement("div");
    actions.className = "managed-reader-actions";
    const edit = document.createElement("button");
    edit.type = "button";
    edit.className = "button button-quiet";
    edit.textContent = "Edit";
    edit.addEventListener("click", () => editManagedReaderProfile(profile));
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "button button-danger";
    remove.textContent = "Remove";
    remove.addEventListener("click", async () => {
      if (!window.confirm(`Remove the ${profile.name} reader profile and its plans/tasks/stats?`)) return;
      try {
        await requestJson(`/api/reader-profiles/${profile.id}`, { method: "DELETE" });
        if (state.activeProfileId === profile.id) setActiveReaderProfileId(null);
        await loadManagedReaderProfiles();
        await loadReadingPlan();
        await loadReadingStatisticsIfVisible();
        showToast("Managed reader profile removed.");
      } catch (error) {
        elements.managedReaderMessage.textContent = error.message;
      }
    });
    actions.append(edit, remove);
    row.append(details, actions);
    elements.managedReaderList.append(row);
  });
}

function editManagedReaderProfile(profile) {
  elements.managedReaderName.value = profile.name;
  elements.managedReaderEmails.value = (profile.shared_emails || []).join(", ");
  elements.managedReaderSave.textContent = "Save profile";
  elements.managedReaderForm.dataset.profileId = profile.id;
  elements.managedReaderName.focus();
}

async function setActiveReaderProfileId(profileId) {
  state.activeProfileId = profileId || null;
  setActiveReaderProfile(state.activeProfileId);
  renderReaderProfileSelectors();
  if (state.activeView === "today") await loadReadingPlan();
  if (state.activeView === "stats") await loadReadingStatistics();
}

elements.managedReaderForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = elements.managedReaderName.value.trim();
  const sharedEmails = elements.managedReaderEmails.value.split(",").map((email) => email.trim()).filter(Boolean);
  if (!name) {
    elements.managedReaderMessage.textContent = "Enter a reader name.";
    return;
  }
  const id = elements.managedReaderForm.dataset.profileId;
  elements.managedReaderSave.disabled = true;
  try {
    if (id) {
      await requestJson(`/api/reader-profiles/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, shared_emails: sharedEmails }),
      });
      elements.managedReaderMessage.textContent = "Reader profile updated.";
    } else {
      await requestJson("/api/reader-profiles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, shared_emails: sharedEmails }),
      });
      elements.managedReaderMessage.textContent = "Reader profile added.";
    }
    elements.managedReaderForm.reset();
    delete elements.managedReaderForm.dataset.profileId;
    elements.managedReaderSave.textContent = "Add profile";
    await loadManagedReaderProfiles();
  } catch (error) {
    elements.managedReaderMessage.textContent = error.message;
  } finally {
    elements.managedReaderSave.disabled = false;
  }
});

elements.todayReaderProfile.addEventListener("change", () => setActiveReaderProfileId(elements.todayReaderProfile.value || null));
elements.statsReaderProfile.addEventListener("change", () => setActiveReaderProfileId(elements.statsReaderProfile.value || null));

async function loadAccountProfile(user) {
  const { data, error } = await supabase.from("study_user_profiles")
    .select("display_name")
    .eq("user_id", user.id)
    .maybeSingle();
  if (state.userId !== user.id) return;
  if (error) {
    elements.accountMessage.textContent = `Could not load your account name: ${error.message}`;
    return;
  }
  const savedName = data?.display_name
    || (typeof user.user_metadata?.display_name === "string" ? user.user_metadata.display_name.trim() : "");
  syncAccountProfile(savedName, user.email);
}

function syncAccountProfile(displayName, email) {
  displayName = typeof displayName === "string" ? displayName.trim() : "";
  const savedName = displayName || null;
  const nameChanged = state.displayName !== savedName;
  state.displayName = savedName;
  if (nameChanged || document.activeElement !== elements.accountName) {
    elements.accountName.value = displayName;
  }
  elements.accountEmail.textContent = email || "Email unavailable";
  elements.accountMessage.textContent = displayName
    ? "Your account name is saved."
    : "Choose a name to personalize your account.";
  elements.signedInEmail.textContent = displayName || email || "Signed in";
  if (email) elements.signedInEmail.title = email;
  elements.libraryGreeting.textContent = `Good morning, ${displayName || "reader"}.`;
}

function clearSignedOutState() {
  state.userId = null;
  state.userEmail = null;
  state.displayName = null;
  state.activeProfileId = null;
  setActiveReaderProfile(null);
  state.registeredPartners = [];
  state.registeredPartnerError = "";
  state.readerProfiles = [];
  state.readingPlanProfiles = [];
  state.prayers = [];
  state.prayerCategories = [];
  state.prayerRequestId += 1;
  elements.prayersStatus.hidden = false;
  elements.prayersStatus.textContent = "Sign in to load prayers.";
  elements.activePrayerList.replaceChildren();
  elements.prayerArchiveList.replaceChildren();
  elements.prayerCategoryList.replaceChildren();
  elements.prayerArchiveCount.textContent = "0 prayers";
  elements.prayerArchiveEmpty.hidden = false;
  elements.prayerArchiveEmpty.textContent = "Sign in to load your prayer archive.";
  elements.pinnedPrayersCard.hidden = true;
  elements.prayerPassagePreview.hidden = true;
  elements.prayerPassageResult.replaceChildren();
  elements.prayerFormPanel.hidden = true;
  elements.prayerCategoriesPanel.hidden = true;
  elements.prayerAddToggle.setAttribute("aria-expanded", "false");
  elements.prayerCategoriesToggle.setAttribute("aria-expanded", "false");
  elements.prayerForm.reset();
  delete elements.prayerForm.dataset.prayerOwnerUserId;
  elements.prayerShareUsers.replaceChildren();
  elements.prayerShareUsersHelp.textContent = "Sign in to load registered accounts.";
  elements.prayerNewCategoryField.hidden = true;
  elements.prayerNewCategory.required = false;
  if (elements.prayerSharedEmail) elements.prayerSharedEmail.disabled = false;
  elements.prayerFormMessage.textContent = "";
  elements.prayerAnsweredForm.reset();
  if (elements.prayerAnsweredDialog.open) elements.prayerAnsweredDialog.close();
  elements.accountName.value = "";
  elements.accountEmail.textContent = "";
  elements.accountMessage.textContent = "";
  state.reminderEnabled = false;
  elements.reminderStatus.textContent = "Sign in to manage your reading reminder.";
  updateReminderControls();
  elements.libraryGreeting.textContent = "Good morning, reader.";
  state.selectedBookPlanBooks = [];
  state.editorSelection = null;
  state.folders = [];
  state.activeFolder = null;
  state.activeNotePath = null;
  state.noteIndex = [];
  state.noteRawContent = "";
  state.noteTitle = "";
  state.noteAttachments = [];
  state.pendingImageReplacement = null;
  elements.folderGrid.replaceChildren();
  elements.fileList.innerHTML = '<p class="empty-state">Choose a study folder to browse notes.</p>';
  elements.libraryCount.textContent = "Sign in to load your notes.";
  elements.folderLabel.textContent = "SELECT A FOLDER";
  elements.searchResults.replaceChildren();
  elements.searchCount.textContent = "";
  elements.bookPlanBooks.value = "";
  elements.bookPlanSelectedBooks.replaceChildren();
  elements.bookPlanPartnerProfiles.replaceChildren();
  elements.completedPlansCount.textContent = "0";
  elements.completedPlansEmpty.hidden = false;
  elements.completedPlansEmpty.textContent = "Sign in to load completed reading plans.";
  elements.completedPlansList.replaceChildren();
  elements.statsSummary.replaceChildren();
  elements.statsHeatmap?.replaceChildren();
  elements.statsTestamentProgress.replaceChildren();
  elements.statsBookList.replaceChildren();
  elements.statsStatus.hidden = true;
  elements.notePath.textContent = "NO NOTE OPEN";
  elements.noteTitle.value = "Select a note to begin";
  elements.noteTitle.disabled = true;
  elements.editor.replaceChildren();
  elements.editor.contentEditable = "false";
  elements.editor.setAttribute("aria-disabled", "true");
  elements.editor.innerHTML = '<p class="empty-state">Select a note to read or edit…</p>';
  elements.formattingToolbar.hidden = true;
  elements.noteSource.value = "";
  elements.notePhotos.replaceChildren();
  elements.passageToggle.hidden = true;
  elements.addNoteImageButton.hidden = true;
  elements.photosToggle.hidden = true;
  elements.sourceToggle.hidden = true;
  elements.passagePanel.hidden = true;
  elements.photosPanel.hidden = true;
  elements.sourcePanel.hidden = true;
  elements.noteBrowser.classList.remove("passage-open");
  elements.appShell.classList.remove("passage-open");
  elements.esvQuery.value = "";
  elements.esvResult.replaceChildren();
  elements.esvResult.hidden = true;
  state.passageRequestId += 1;
  elements.saveButton.disabled = true;
  elements.deleteButton.disabled = true;
  elements.deleteButton.hidden = true;
}

elements.signoutButton.addEventListener("click", async () => {
  const { error } = await supabase.auth.signOut();
  if (error) showToast(error.message, true);
});

supabase.auth.onAuthStateChange((_event, session) => {
  showSession(session).catch((error) => showToast(error.message, true));
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
if (sessionError) {
  elements.authMessage.textContent = `Could not check your sign-in: ${sessionError.message}`;
} else {
  await showSession(sessionData.session);
}

function notePathFromHash() {
  const match = window.location.hash.match(/^#note=(.+)$/);
  if (!match) return "";
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return "";
  }
}

async function openHashNote() {
  const path = notePathFromHash();
  if (!path) return;
  setActiveView("library");
  await loadVault();
  await openNote(path);
}

window.addEventListener("hashchange", () => {
  const path = notePathFromHash();
  if (path) openHashNote();
});

if (sessionData?.session && notePathFromHash()) {
  openHashNote();
}
