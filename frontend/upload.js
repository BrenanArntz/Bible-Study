import { apiRequest } from "./data.js";
import { supabase } from "./supabase-client.js";

const form = document.querySelector("#upload-form");
const destination = document.querySelector("#upload-destination");
const existingNoteField = document.querySelector("#existing-note-field");
const existingNote = document.querySelector("#existing-note");
const cameraPhoto = document.querySelector("#camera-photo");
const galleryPhotos = document.querySelector("#gallery-photos");
const previews = document.querySelector("#photo-previews");
const uploadButton = document.querySelector("#upload-button");
const statusMessage = document.querySelector("#upload-status");
const reviewDialog = document.querySelector("#upload-review-dialog");
const reviewForm = document.querySelector("#upload-review-form");
const reviewItems = document.querySelector("#upload-review-items");
const reviewCancel = document.querySelector("#upload-review-cancel");
let previewUrls = [];
let selectedFiles = [];

function reviewUncertainUploads(files) {
  return new Promise(async (resolve) => {
    const uncertainItems = [];
    try {
      for (let index = 0; index < files.length; index += 1) {
        setStatus(`Checking page ${index + 1} of ${files.length} for categorization…`);
        const formData = new FormData();
        formData.append("files", files[index]);
        formData.append("preview", "true");
        const result = await apiRequest("/api/uploads", { method: "POST", body: formData });
        const item = result.items?.[0];
        if (item?.needs_review) uncertainItems.push({ index, ...item });
      }
    } catch (error) {
      resolve({ cancelled: true, error });
      return;
    }

    if (!uncertainItems.length) {
      resolve({ cancelled: false, overrides: new Map() });
      return;
    }

    reviewItems.replaceChildren();
    uncertainItems.forEach((item) => {
      const card = document.createElement("div");
      card.className = "upload-review-item";
      card.dataset.index = String(item.index);

      const categoryLabel = document.createElement("label");
      categoryLabel.textContent = "Category";
      const category = document.createElement("select");
      category.className = "review-category";
      ["exegesis", "topics", "church-history"].forEach((value) => {
        category.append(new Option(value === "church-history" ? "Church History" : value[0].toUpperCase() + value.slice(1), value));
      });
      category.value = ["exegesis", "topics", "church-history"].includes(item.category) ? item.category : "topics";
      categoryLabel.append(category);

      const titleLabel = document.createElement("label");
      titleLabel.textContent = `Title for ${item.original_filename}`;
      const title = document.createElement("input");
      title.className = "review-title";
      title.type = "text";
      title.required = true;
      title.maxLength = 200;
      title.value = item.suggested_title || "Handwritten note";
      titleLabel.append(title);

      card.append(categoryLabel, titleLabel);
      reviewItems.append(card);
    });

    const finish = (cancelled) => {
      if (cancelled) {
        resolve({ cancelled: true });
        return;
      }
      const overrides = new Map();
      reviewItems.querySelectorAll(".upload-review-item").forEach((card) => {
        overrides.set(Number(card.dataset.index), {
          category: card.querySelector(".review-category").value,
          title: card.querySelector(".review-title").value.trim(),
        });
      });
      resolve({ cancelled: false, overrides });
    };

    reviewForm.onsubmit = (event) => {
      event.preventDefault();
      reviewDialog.close();
      finish(false);
    };
    reviewCancel.onclick = () => {
      reviewDialog.close();
      finish(true);
    };
    reviewDialog.showModal();
  });
}

function lastUploadedNote() {
  try {
    return JSON.parse(sessionStorage.getItem("scripture-study:last-uploaded-note") || "null");
  } catch {
    return null;
  }
}

function renderLastUploadOption() {
  const last = lastUploadedNote();
  const option = document.querySelector("#last-upload-option");
  if (!last?.path) {
    option.hidden = true;
    return;
  }
  option.hidden = false;
  option.textContent = `Append to last uploaded note: ${last.title}`;
  option.value = "last";
}

renderLastUploadOption();

function setStatus(message, isError = false) {
  statusMessage.textContent = message;
  statusMessage.classList.toggle("error", isError);
}

function clearPreviews() {
  previewUrls.forEach((url) => URL.revokeObjectURL(url));
  previewUrls = [];
  previews.replaceChildren();
}

function renderPreviews() {
  clearPreviews();
  selectedFiles.forEach((file) => {
    const url = URL.createObjectURL(file);
    previewUrls.push(url);
    const image = document.createElement("img");
    image.className = "upload-preview";
    image.src = url;
    image.alt = `Preview of ${file.name}`;
    image.title = file.name;
    previews.append(image);
  });
}

function addSelectedPhotos(input) {
  const addedFiles = Array.from(input.files || []);
  if (addedFiles.length) {
    selectedFiles.push(...addedFiles);
    renderPreviews();
    setStatus(`${selectedFiles.length} image(s) selected.`);
  }
  input.value = "";
}

async function loadExistingNotes() {
  const payload = await apiRequest("/api/folders");
  existingNote.replaceChildren(new Option("Choose a note", ""));
  payload.folders.forEach((folder) => {
    if (!folder.files.length) return;
    const group = document.createElement("optgroup");
    group.label = folder.name;
    folder.files.forEach((note) => {
      group.append(new Option(note.name, note.path));
    });
    existingNote.append(group);
  });
}

destination.addEventListener("change", () => {
  const selectingExisting = destination.value === "existing";
  existingNoteField.hidden = !selectingExisting;
  existingNote.required = selectingExisting;
});

cameraPhoto.addEventListener("change", () => addSelectedPhotos(cameraPhoto));
galleryPhotos.addEventListener("change", () => addSelectedPhotos(galleryPhotos));

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const files = [...selectedFiles];
  if (!files.length) {
    setStatus("Choose or take at least one photo first.", true);
    return;
  }
  if (destination.value === "existing" && !existingNote.value) {
    setStatus("Choose the note to add these images to.", true);
    return;
  }

  const targetNote = destination.value === "existing"
    ? existingNote.value
    : destination.value === "last"
      ? lastUploadedNote()?.path
      : "";
  let overrides = new Map();
  if (!targetNote) {
    uploadButton.disabled = true;
    const review = await reviewUncertainUploads(files);
    uploadButton.disabled = false;
    if (review.error) {
      setStatus(review.error.message, true);
      return;
    }
    if (review.cancelled) {
      setStatus("Upload canceled. No pages were saved.", true);
      return;
    }
    overrides = review.overrides;
  }

  uploadButton.disabled = true;
  uploadButton.textContent = "Uploading…";
  setStatus(`Transcribing and saving ${files.length} image(s)…`);

  try {
    const completed = [];
    let continuationNote = "";
    for (let index = 0; index < files.length; index += 1) {
      setStatus(`Transcribing page ${index + 1} of ${files.length}…`);
      const formData = new FormData();
      formData.append("files", files[index]);
      if (targetNote) formData.append("target_note", targetNote);
      else if (continuationNote) formData.append("continuation_note", continuationNote);
      const override = overrides.get(index);
      if (override) {
        formData.append("manual_category", override.category);
        formData.append("manual_title", override.title);
      }
      const result = await apiRequest("/api/uploads", { method: "POST", body: formData });
      completed.push(...(result.items || []));
      if (!targetNote) {
        const latestItem = result.items?.at(-1);
        continuationNote = latestItem?.note_paths?.at(-1) || latestItem?.note_path || continuationNote;
      }
    }

    const uniquePaths = [...new Map(completed.flatMap((item) => (
      item.note_paths?.length ? item.note_paths : [item.note_path]
    ).filter(Boolean).map((path) => [path, item]))).entries()];
    statusMessage.replaceChildren();
    const intro = document.createTextNode(`Uploaded ${files.length} page(s). `);
    statusMessage.append(intro);
    uniquePaths.forEach(([path, item], index) => {
      if (index) statusMessage.append(document.createTextNode(" "));
      const link = document.createElement("a");
      link.className = "upload-open-link";
      link.href = `./index.html#note=${encodeURIComponent(path)}`;
      link.textContent = `Open ${item.note_title || path.split("/").at(-1).replace(/\.md$/i, "")}`;
      statusMessage.append(link);
    });
    renderLastUploadOption();
    form.reset();
    selectedFiles = [];
    existingNoteField.hidden = true;
    existingNote.required = false;
    clearPreviews();
  } catch (error) {
    setStatus(error.message, true);
  } finally {
    uploadButton.disabled = false;
    uploadButton.textContent = "Upload photo";
  }
});

const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
if (sessionError) {
  window.location.replace("./index.html");
} else if (!sessionData.session) {
  window.location.replace("./index.html");
} else {
  document.querySelector(".upload-shell").hidden = false;
  loadExistingNotes().catch((error) => setStatus(error.message, true));
}

window.addEventListener("beforeunload", () => {
  previewUrls.forEach((url) => URL.revokeObjectURL(url));
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}
