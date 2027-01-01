// ---------- Connection to the database ----------

const IMAGE_BUCKET = "images";
const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5 MB
const MAX_PHOTO_SIDE = 1600; // pixels
const LIKE_COLUMNS = {
  news: "news_id",
  activities: "activity_id",
  stores: "store_id",
  events: "event_id",
};
let db = null;
let currentUser = null; // null = a visitor who is not logged in
let isAdmin = false; // only decides what to show; the database checks it again
let connection = null; // finishes when the database is connected

async function connect() {
  if (typeof SUPABASE_URL === "undefined" || !SUPABASE_URL.startsWith("https://")) {
    throw new Error(t("The database is not connected yet. Fill in supabase-config.js."));
  }
  if (!window.supabase) {
    throw new Error(t("Could not load the database library. Check your internet connection."));
  }
  db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  const { session } = await run(db.auth.getSession());
  currentUser = session ? session.user : null;
}

// Supabase returns errors instead of throwing them. This makes them throw.
async function run(request) {
  const { data, error } = await request;
  if (error) throw error;
  return data;
}

// Changes the errors of Supabase into simple messages.
function explainError(error) {
  const text = error.message;
  if (text.includes("Invalid login credentials")) {
    return t("Wrong email or password. If you do not have an account yet, sign up first.");
  }
  if (text.includes("already registered")) {
    return t("This email already has an account. Log in instead.");
  }
  if (text.includes("Invalid TOTP code")) {
    return t("The code is wrong or too old. Write the new code from the app.");
  }
  if (text.includes("Failed to fetch") || text.includes("NetworkError")) {
    return t("Could not reach the database. Check your internet connection.");
  }
  return text;
}

// ---------- Small helpers ----------

// Text is always added with textContent, so a visitor cannot inject HTML.
function addElement(parent, tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) {
    element.textContent = text;
    element.dir = "auto"; // Arabic goes right to left
  }
  parent.append(element);
  return element;
}

function showMessage(element, text, isError = false) {
  element.textContent = text;
  element.classList.toggle("error", isError);
}

function formatDate(value, withTime = false) {
  // A date without a time must not move to another day in other time zones.
  const date = new Date(value.length === 10 ? value + "T00:00:00" : value);
  const options = { dateStyle: "long" };
  if (withTime) options.timeStyle = "short";
  return date.toLocaleString(isArabic ? "ar-LB-u-nu-latn" : "en-GB", options);
}

// The text in the language of the page. If it was not written, the other language.
function inLanguage(item, column) {
  return (isArabic && item[column + "_ar"]) || item[column];
}

function getTitle(item) {
  return inLanguage(item, "name" in item ? "name" : "title");
}

function getText(item) {
  return inLanguage(item, "content" in item ? "content" : "description");
}

function getImageUrl(item) {
  return db.storage.from(IMAGE_BUCKET).getPublicUrl(item.image_path).data.publicUrl;
}

// ---------- Home page ----------

function getWeatherName(code) {
  if (code === 0) return t("Clear");
  if (code <= 2) return t("Partly cloudy");
  if (code === 3) return t("Cloudy");
  if (code <= 48) return t("Fog");
  if (code >= 95) return t("Storm");
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return t("Snow");
  return t("Rain");
}

// Asks for the weather up to 3 times, because the free service is sometimes busy.
async function getWeather(tries = 3) {
  try {
    const response = await fetch(
      "https://api.open-meteo.com/v1/forecast?latitude=33.82&longitude=35.98" +
        "&current=temperature_2m,weather_code,wind_speed_10m" +
        "&daily=temperature_2m_max,temperature_2m_min&timezone=Asia%2FBeirut&forecast_days=1"
    );
    if (!response.ok) throw new Error("Weather error " + response.status);
    return await response.json();
  } catch (error) {
    if (tries <= 1) throw error;
    await new Promise((resolve) => setTimeout(resolve, 3000)); // wait 3 seconds
    return getWeather(tries - 1);
  }
}

async function loadWeather() {
  const now = document.getElementById("weather-now");
  try {
    const { current, daily } = await getWeather();
    const high = Math.round(daily.temperature_2m_max[0]);
    const low = Math.round(daily.temperature_2m_min[0]);
    const wind = Math.round(current.wind_speed_10m);
    now.textContent = `${Math.round(current.temperature_2m)}° ${getWeatherName(current.weather_code)}`;
    document.getElementById("weather-more").textContent =
      `${t("High")} ${high}° · ${t("Low")} ${low}° · ${t("Wind")} ${wind} ${t("km/h")}`;
  } catch (error) {
    console.warn(error.message);
    now.textContent = t("Not available now");
  }
}

async function loadHomeNews(list) {
  const news = await run(
    db.from("news").select("*").order("created_at", { ascending: false }).limit(3)
  );
  if (news.length === 0) addElement(list, "p", "empty", t("Nothing here yet."));
  news.forEach((item) => {
    const card = addElement(list, "a", "home-card");
    card.href = "news.html#news-" + item.id;
    if (item.image_path) {
      const image = addElement(card, "img", "news-image");
      image.src = getImageUrl(item);
      image.alt = "";
    }
    addElement(card, "h3", "news-title", getTitle(item));
    addElement(card, "p", "news-content short", getText(item));
  });
}

async function loadNextEvent() {
  const events = sortEvents(await run(db.from("events").select("*")));
  const next = events.find((event) => !isPast(event));
  document.getElementById("next-event").textContent = next ? getTitle(next) : t("No events planned yet");
  if (next) {
    document.getElementById("next-event-more").textContent =
      `${formatDate(next.event_at, true)} · ${next.place}`;
  }
}

// ---------- WhatsApp ----------

// Gives 96170123456 for a Lebanese mobile number, or "" for a landline
function getWhatsAppNumber(phone) {
  const local = phone.replace(/\D/g, "").replace(/^(00)?961/, "").replace(/^0/, "");
  return /^(3\d{6}|(7[01689]|81)\d{6})$/.test(local) ? "961" + local : "";
}

// ---------- Gallery ----------

function startGallery(gallery) {
  const dialog = document.getElementById("big-photo");
  let current = 0;

  function show(index) {
    const images = gallery.querySelectorAll(".photo-btn img");
    current = (index + images.length) % images.length; // after the last comes the first
    dialog.querySelector("img").src = images[current].src;
    dialog.querySelector("img").alt = images[current].alt;
  }

  gallery.querySelectorAll("img").forEach((image) => {
    image.alt = t(image.alt); // read aloud for blind visitors, not shown
  });
  gallery.addEventListener("click", (event) => {
    const button = event.target.closest(".photo-btn");
    if (!button) return;
    show([...gallery.querySelectorAll(".photo-btn")].indexOf(button));
    dialog.showModal();
  });
  document.getElementById("previous-photo").addEventListener("click", () => show(current - 1));
  document.getElementById("next-photo").addEventListener("click", () => show(current + 1));
  document.getElementById("close-photo").addEventListener("click", () => dialog.close());
}

// Shows the photos of the users before the photos written in gallery.html.
async function loadUserPhotos(gallery) {
  if (currentUser) isAdmin = await run(db.rpc("is_admin"));
  const photos = await run(db.from("photos").select("*").order("created_at", { ascending: false }));
  gallery.querySelectorAll(".user-photo").forEach((figure) => figure.remove());

  const newFigures = document.createDocumentFragment();
  photos.forEach((photo) => {
    const figure = addElement(newFigures, "figure", "user-photo");
    const button = addElement(figure, "button", "photo-btn");
    button.type = "button";
    const image = addElement(button, "img");
    image.loading = "lazy";
    image.width = photo.width;
    image.height = photo.height;
    image.alt = t("Photo of Terbol");
    image.src = getImageUrl(photo);
    if (isAdmin || (currentUser && photo.user_id === currentUser.id)) {
      addSmallButton(figure, t("Delete"), async () => {
        if (await deleteItem("photos", photo)) await loadUserPhotos(gallery);
      });
    }
  });
  gallery.prepend(newFigures);
}

// Makes the photo smaller, so the page stays fast. The new file also does not
// contain the hidden data of the phone, like the place where it was taken.
async function shrinkPhoto(file) {
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error(t("This photo could not be opened. Use a JPG, PNG or WebP photo."));
  }
  const scale = Math.min(1, MAX_PHOTO_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  context.fillStyle = "white"; // behind transparent PNG photos
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
  return { blob, width: canvas.width, height: canvas.height };
}

async function addPhoto(file) {
  const { blob, width, height } = await shrinkPhoto(file);
  let path;
  try {
    path = await uploadImage(blob, "gallery/" + currentUser.id);
  } catch (error) {
    if (!error.message.includes("row-level security")) throw error;
    throw new Error(t("You can add up to 20 photos per day. Please try again tomorrow."));
  }
  try {
    await run(db.from("photos").insert({ image_path: path, width, height }));
  } catch (error) {
    await db.storage.from(IMAGE_BUCKET).remove([path]); // do not keep a file that is not shown
    throw error;
  }
}

async function sendPhotos(form) {
  const files = [...form.elements.photos.files];
  try {
    for (const file of files) await addPhoto(file);
  } finally {
    // If one photo fails, the photos before it are already saved: show them.
    form.reset();
    await loadUserPhotos(document.querySelector(".gallery"));
  }
  return t("Thank you! Your photos are in the gallery.");
}

// ---------- Public pages ----------

function createCard(list, item, table) {
  const card = addElement(list, "article", "news-container");
  card.id = `${table}-${item.id}`;

  if (item.image_path) {
    const image = addElement(card, "img", "news-image");
    image.src = getImageUrl(item);
    image.alt = getTitle(item);
    image.loading = "lazy";
  }

  const info = addElement(card, "div", "news-info");
  addElement(info, "h2", "news-title", getTitle(item));

  if (table === "news") addElement(info, "span", "card-label", t(item.category));
  if (table === "stores") {
    addElement(info, "span", "card-label", item.type);
    if (item.address) addElement(info, "p", "news-content", item.address);
    if (item.phone) {
      const phone = addElement(info, "a", "card-phone", item.phone);
      phone.href = "tel:" + item.phone.replace(/[^\d+]/g, "");
      phone.dir = "ltr";
      const whatsApp = getWhatsAppNumber(item.phone);
      if (whatsApp) {
        const link = addElement(info, "a", "whatsapp-btn", "WhatsApp");
        link.href = "https://wa.me/" + whatsApp;
        link.target = "_blank";
        link.rel = "noopener";
      }
    }
  }
  if (table === "events") {
    if (isPast(item)) addElement(info, "span", "card-label", t("Past event"));
    addElement(info, "p", "news-content", item.place);
  }

  const text = getText(item);
  if (text) {
    const paragraph = addElement(info, "p", "news-content", text);
    if (text.length > 150) {
      paragraph.classList.add("short");
      const button = addElement(info, "button", "read-more", t("Read more"));
      button.type = "button";
      button.addEventListener("click", () => {
        const isShort = paragraph.classList.toggle("short");
        button.textContent = isShort ? t("Read more") : t("Read less");
      });
    }
  }

  if (table === "news") addElement(info, "span", "news-date", formatDate(item.created_at));
  if (item.activity_date) addElement(info, "span", "news-date", formatDate(item.activity_date));
  if (item.event_at) addElement(info, "span", "news-date", formatDate(item.event_at, true));
  addLikeButton(info, item, table);

  if (isAdmin) {
    const edit = addElement(info, "a", "small-btn", t("Edit"));
    edit.href = `admin.html#edit=${table}-${item.id}`;
    addSmallButton(info, t("Delete"), async () => {
      if (await deleteItem(table, item)) location.reload();
    });
  }
}

// Returns false if the admin changed their mind.
async function deleteItem(table, item) {
  if (!confirm(t("Delete this? You cannot undo it."))) return false;
  await run(db.from(table).delete().eq("id", item.id));
  if (item.image_path) await db.storage.from(IMAGE_BUCKET).remove([item.image_path]);
  return true;
}

function addLikeButton(info, item, table) {
  const button = addElement(info, "button", "like-btn");
  button.type = "button";

  function show() {
    button.textContent = (item.liked ? "♥ " + t("Liked") : "♡ " + t("Like")) + " · " + item.likes;
    button.classList.toggle("liked", item.liked);
    button.setAttribute("aria-pressed", item.liked);
  }

  button.addEventListener("click", async () => {
    if (!currentUser) {
      location.href = "account.html"; // only users can like
      return;
    }
    button.disabled = true;
    try {
      const column = LIKE_COLUMNS[table];
      if (item.liked) {
        await run(db.from("likes").delete().eq(column, item.id).eq("user_id", currentUser.id));
      } else {
        await run(db.from("likes").insert({ [column]: item.id }));
      }
      item.liked = !item.liked;
      item.likes += item.liked ? 1 : -1;
      show();
    } catch (error) {
      alert(explainError(error));
    }
    button.disabled = false;
  });
  show();
}

function isPast(event) {
  // The time of an event is the time in Terbol, wherever the visitor is.
  const nowInTerbol = new Date().toLocaleString("en-US", { timeZone: "Asia/Beirut" });
  return new Date(event.event_at) < new Date(nowInTerbol);
}

// Next events first, then past events with the latest first.
function sortEvents(events) {
  const byDate = (a, b) => new Date(a.event_at) - new Date(b.event_at);
  const next = events.filter((event) => !isPast(event)).sort(byDate);
  const past = events.filter(isPast).sort(byDate).reverse();
  return [...next, ...past];
}

function showCards(list, items, table) {
  list.replaceChildren();
  items.forEach((item) => createCard(list, item, table));
  if (items.length === 0) addElement(list, "p", "empty", t("Nothing here yet."));

  const count = document.querySelector(".news-count");
  if (count) count.textContent = items.length + " " + (items.length === 1 ? t("article") : t("articles"));
}

async function loadPublicList(list) {
  const table = list.dataset.table;
  if (currentUser) isAdmin = await run(db.rpc("is_admin"));
  let items = await run(db.from(table).select("*").order("created_at", { ascending: false }));
  const likes = await run(db.rpc("get_likes", { kind: table }));
  items.forEach((item) => {
    const like = likes.find((row) => row.item_id === item.id);
    item.likes = like ? like.total : 0;
    item.liked = like ? like.mine : false;
  });
  if (table === "events") items = sortEvents(items);
  showCards(list, items, table);
  const linkedCard = document.getElementById(location.hash.slice(1));
  if (linkedCard) linkedCard.scrollIntoView();

  const buttons = document.querySelectorAll(".filter-btn");
  buttons.forEach((button) => {
    button.addEventListener("click", () => {
      buttons.forEach((other) => other.classList.toggle("active", other === button));
      const category = button.dataset.category;
      showCards(list, items.filter((item) => !category || item.category === category), table);
    });
  });
}

async function loadPublicComments(list) {
  const all = await run(db.from("comments").select("*").order("created_at", { ascending: false }));
  const isMine = (comment) => currentUser !== null && comment.user_id === currentUser.id;
  const comments = all.filter((comment) => comment.approved || isMine(comment));
  list.replaceChildren();
  comments.forEach((comment) => {
    const box = createComment(list, comment);
    if (!comment.approved) addElement(box, "p", "card-label", t("Waiting for approval"));
    if (isMine(comment)) {
      addSmallButton(box, t("Delete"), async () => {
        if (!confirm(t("Delete your comment?"))) return;
        await run(db.from("comments").delete().eq("id", comment.id));
        await loadPublicComments(list);
      });
    }
  });
  if (comments.length === 0) addElement(list, "p", "empty", t("No comments yet. Be the first!"));
}

function createComment(list, comment) {
  const box = addElement(list, "article", "comment");
  addElement(box, "strong", "", comment.name);
  addElement(box, "p", "", comment.message);
  addElement(box, "span", "news-date", formatDate(comment.created_at));
  return box;
}

// ---------- Forms ----------

// Runs "action" when the form is sent, and shows if it worked or not.
function handleForm(form, action) {
  const message = form.querySelector(".form-message");
  const button = form.querySelector("button[type=submit]");
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    button.disabled = true;
    showMessage(message, t("Please wait..."));
    try {
      await connection; // if the database is not connected, show why
      showMessage(message, await action(form));
    } catch (error) {
      showMessage(message, explainError(error), true);
    }
    button.disabled = false;
  });
}

async function sendComment(form) {
  const message = form.elements.message.value.trim();
  if (!message) throw new Error(t("Please write your comment."));
  try {
    await run(db.from("comments").insert({ name: getUserName(), message }));
  } catch (error) {
    if (!error.message.includes("row-level security")) throw error;
    throw new Error(t("You can send up to 10 comments per day. Please try again tomorrow."));
  }
  form.reset();
  await loadPublicComments(document.getElementById("comment-list"));
  return t("Thank you! Your comment will appear after an admin approves it.");
}

// ---------- User account page ----------

function getUserName() {
  return (currentUser.user_metadata.name || "User").slice(0, 80);
}

async function signUp(form) {
  const name = form.elements.name.value.trim();
  const email = form.elements.email.value.trim();
  const password = form.elements.password.value;
  if (!name) throw new Error(t("Please write your name."));
  const { session } = await run(db.auth.signUp({ email, password, options: { data: { name } } }));
  form.reset();
  if (!session) return t("Almost done! Open the link we sent to your email, then log in.");
  location.reload();
  return t("Welcome!");
}

async function logInUser(form) {
  const email = form.elements.email.value.trim();
  const password = form.elements.password.value;
  await run(db.auth.signInWithPassword({ email, password }));
  location.reload();
  return t("Welcome!");
}

function setUpLogout() {
  document.querySelectorAll(".logout").forEach((button) => {
    button.addEventListener("click", async () => {
      await db.auth.signOut();
      location.reload();
    });
  });
}

async function startAccountPage() {
  setUpLogout();
  if (!currentUser) return;

  document.getElementById("account-forms").hidden = true;
  document.getElementById("account-info").hidden = false;
  document.getElementById("account-name").textContent = `${getUserName()} (${currentUser.email})`;
  document.getElementById("admin-link").hidden = !(await run(db.rpc("is_admin_account")));
}

// ---------- Admin page ----------

async function uploadImage(file, table) {
  if (file.size > MAX_IMAGE_SIZE) throw new Error(t("The image is too big. The maximum is 5 MB."));
  const extension = file.type.split("/")[1];
  const random = Math.random().toString(36).slice(2, 10);
  const path = `${table}/${Date.now()}-${random}.${extension}`;
  await run(db.storage.from(IMAGE_BUCKET).upload(path, file, { contentType: file.type }));
  return path;
}

// Adds a new row, or saves the changes if the form is editing one (form.editedItem).
async function publish(form) {
  const table = form.dataset.table;
  const oldItem = form.editedItem || null;
  const row = {};
  let file = null;

  // The "name" of each input is the name of its column in the database.
  for (const [column, value] of new FormData(form)) {
    if (value instanceof File) {
      file = value.size > 0 ? value : null;
    } else {
      row[column] = value.trim() || null; // null = empty
      if (row[column] === null && form.elements[column].required) {
        throw new Error(t("Please fill in all the required fields."));
      }
    }
  }

  if (file) row.image_path = await uploadImage(file, table);
  try {
    if (oldItem) await run(db.from(table).update(row).eq("id", oldItem.id));
    else await run(db.from(table).insert(row));
  } catch (error) {
    // Do not keep an image that belongs to nothing.
    if (row.image_path) await db.storage.from(IMAGE_BUCKET).remove([row.image_path]);
    throw error;
  }
  if (file && oldItem && oldItem.image_path) {
    await db.storage.from(IMAGE_BUCKET).remove([oldItem.image_path]);
  }

  stopEditing(form);
  await loadAdminList(table);
  return oldItem ? t("Saved!") : t("Published!");
}

function startEditing(table, item) {
  const form = document.querySelector(`form[data-table="${table}"]`);
  form.editedItem = item;
  for (const input of form.elements) {
    if (!input.name || input.type === "file") continue;
    const value = item[input.name] || "";
    input.value = input.type === "datetime-local" ? value.slice(0, 16) : value;
  }
  form.elements.image.value = "";
  form.elements.image.required = false;
  form.querySelector("button[type=submit]").textContent = t("Save changes");
  form.querySelector(".cancel-edit").hidden = false;
  showMessage(
    form.querySelector(".form-message"),
    t("You are editing. Leave the image empty to keep the old one.")
  );
  form.scrollIntoView();
}

function stopEditing(form) {
  form.editedItem = null;
  form.reset();
  form.elements.image.required = form.dataset.table === "news";
  form.querySelector("button[type=submit]").textContent = form.publishText;
  form.querySelector(".cancel-edit").hidden = true;
  showMessage(form.querySelector(".form-message"), "");
}

function addSmallButton(box, text, action) {
  const button = addElement(box, "button", "small-btn", text);
  button.type = "button";
  button.addEventListener("click", async () => {
    button.disabled = true;
    try {
      await action();
    } catch (error) {
      alert(explainError(error));
    }
    button.disabled = false;
  });
}

async function loadAdminList(table) {
  const list = document.querySelector(`[data-admin-list="${table}"]`);
  const items = await run(db.from(table).select("*").order("created_at", { ascending: false }));
  list.replaceChildren();
  if (items.length === 0) addElement(list, "p", "empty", t("Nothing here yet."));

  items.forEach((item) => {
    let box;
    if (table === "comments") {
      box = createComment(list, item);
      if (!item.approved) {
        addSmallButton(box, t("Approve"), async () => {
          await run(db.from(table).update({ approved: true }).eq("id", item.id));
          await loadAdminList(table);
        });
      }
    } else {
      box = addElement(list, "div", "admin-item");
      addElement(box, "span", "", getTitle(item));
      addSmallButton(box, t("Edit"), async () => startEditing(table, item));
    }

    addSmallButton(box, t("Delete"), async () => {
      if (!(await deleteItem(table, item))) return;
      const form = document.querySelector(`form[data-table="${table}"]`);
      if (form && form.editedItem && form.editedItem.id === item.id) stopEditing(form);
      await loadAdminList(table);
    });
  });
  return items;
}

// ---------- The code from the phone ----------

let phoneAppId = null; // the phone app that gives the codes

// Asks the admin for the code. The first time, it also shows the picture to scan.
async function askForCode() {
  const { all, totp } = await run(db.auth.mfa.listFactors());
  if (totp.length > 0) {
    phoneAppId = totp[0].id;
  } else {
    // Remove an old setup that was never finished, then start a new one.
    for (const old of all) await run(db.auth.mfa.unenroll({ factorId: old.id }));
    const setup = await run(db.auth.mfa.enroll({ factorType: "totp", issuer: "Terbol website" }));
    phoneAppId = setup.id;
    // The picture is SVG text. Encoding it keeps signs like # from breaking it.
    const svg = setup.totp.qr_code.replace(/^data:[^,]*,/, "");
    document.getElementById("code-picture").src = "data:image/svg+xml," + encodeURIComponent(svg);
    document.getElementById("code-key").textContent = setup.totp.secret;
    document.getElementById("code-setup").hidden = false;
  }
  document.getElementById("login-section").hidden = true;
  document.getElementById("code-section").hidden = false;
  document.getElementById("code").focus();
}

async function checkCode(form) {
  const code = form.elements.code.value.replace(/\s/g, "");
  form.reset();
  await run(db.auth.mfa.challengeAndVerify({ factorId: phoneAppId, code }));
  await openDashboard();
  return "";
}

async function openDashboard() {
  // This only decides what to show. The real protection is in database.sql.
  if (!(await run(db.rpc("is_admin_account")))) {
    throw new Error(t("This account is not an admin."));
  }
  if (!(await run(db.rpc("is_admin")))) {
    await askForCode();
    return;
  }
  document.getElementById("login-section").hidden = true;
  document.getElementById("code-section").hidden = true;
  document.getElementById("dashboard").hidden = false;
  for (const list of document.querySelectorAll("[data-admin-list]")) {
    const table = list.dataset.adminList;
    const items = await loadAdminList(table);
    // The Edit button of the public pages opens admin.html#edit=news-5
    const item = items.find((one) => location.hash === `#edit=${table}-${one.id}`);
    if (item) {
      location.hash = "";
      startEditing(table, item);
    }
  }
}

async function logIn(form) {
  const email = form.elements.email.value.trim();
  const password = form.elements.password.value;
  await run(db.auth.signInWithPassword({ email, password }));
  form.reset();
  await openDashboard();
  return "";
}

async function startAdminPage() {
  document.querySelectorAll("form[data-table]").forEach((form) => {
    form.publishText = form.querySelector("button[type=submit]").textContent;
    form.querySelector(".cancel-edit").addEventListener("click", () => stopEditing(form));
    handleForm(form, publish);
  });
  setUpLogout();
  if (currentUser) await openDashboard();
}

// ---------- Start ----------

async function start() {
  const publicList = document.querySelector(".news-list[data-table]");
  const commentList = document.getElementById("comment-list");
  const commentForm = document.getElementById("comment-form");
  const loginForm = document.getElementById("login-form");
  const accountPage = document.getElementById("account-page");
  const homeNews = document.getElementById("home-news");
  if (homeNews) loadWeather();
  const gallery = document.querySelector(".gallery");
  if (gallery) startGallery(gallery);
  if (!publicList && !commentList && !loginForm && !accountPage && !homeNews && !gallery) return; // map and numbers

  // The forms work first, so they can always answer, even without a connection.
  connection = connect();
  if (loginForm) {
    handleForm(loginForm, logIn);
    handleForm(document.getElementById("code-form"), checkCode);
  }
  if (commentForm) handleForm(commentForm, sendComment);
  const photoForm = document.getElementById("photo-form");
  if (photoForm) handleForm(photoForm, sendPhotos);
  if (accountPage) {
    handleForm(document.getElementById("user-login-form"), logInUser);
    handleForm(document.getElementById("signup-form"), signUp);
  }
  const pageCheck = document.getElementById("page-check");
  if (pageCheck) pageCheck.hidden = true;

  try {
    await connection;
    const userForm = commentForm || photoForm;
    if (userForm) {
      userForm.hidden = !currentUser;
      document.getElementById("login-note").hidden = Boolean(currentUser);
    }
    if (accountPage) await startAccountPage();
    if (homeNews) await Promise.all([loadHomeNews(homeNews), loadNextEvent()]);
    if (gallery) await loadUserPhotos(gallery);
    if (publicList) await loadPublicList(publicList);
    if (commentList) await loadPublicComments(commentList);
    if (loginForm) await startAdminPage();
  } catch (error) {
    const place = document.getElementById("gallery-message") || homeNews || publicList || commentList || (loginForm || accountPage).querySelector(".form-message");
    showMessage(place, explainError(error), true);
  }
}

start();
