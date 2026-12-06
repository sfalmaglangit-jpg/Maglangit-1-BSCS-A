/* ========================================
   DEARDIARY - MAIN JAVASCRIPT
======================================== */


/* ========================================
   1. GENERAL FUNCTIONS
======================================== */

function getElement(id) {
    return document.getElementById(id);
}

function getCurrentUser() {
    return localStorage.getItem("dearDiaryCurrentUser");
}

function getEntryStorageKey() {
    const username = getCurrentUser();

    if (!username) return null;

    return "dearDiaryEntries_" + username.toLowerCase();
}

function getAccounts() {
    return JSON.parse(localStorage.getItem("dearDiaryAccounts")) || {};
}

function saveAccounts(accounts) {
    localStorage.setItem("dearDiaryAccounts", JSON.stringify(accounts));
}

function getEntries() {
    const key = getEntryStorageKey();

    if (!key) return [];

    return JSON.parse(localStorage.getItem(key)) || [];
}

function saveEntries(entries) {
    const key = getEntryStorageKey();

    if (key) {
        localStorage.setItem(key, JSON.stringify(entries));
    }
}

function generateId() {
    return Date.now().toString() +
        Math.random().toString(36).slice(2);
}

function getToday() {
    const today = new Date();

    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function formatDate(dateString) {
    if (!dateString) return "No date";

    const date = new Date(dateString + "T00:00:00");

    if (isNaN(date.getTime())) return dateString;

    return date.toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric"
    });
}


/* ========================================
   2. TOAST NOTIFICATIONS
======================================== */

function showToast(message) {
    const container = getElement("toastContainer");
    const settingsToast = getElement("toast");

    if (container) {
        const toast = document.createElement("div");
        toast.className = "toast";
        toast.textContent = message;

        container.appendChild(toast);

        setTimeout(function () {
            toast.remove();
        }, 3000);

        return;
    }

    if (settingsToast) {
        settingsToast.textContent = message;
        settingsToast.style.display = "block";

        clearTimeout(settingsToast.hideTimer);

        settingsToast.hideTimer = setTimeout(function () {
            settingsToast.style.display = "none";
        }, 3000);
    }
}


/* ========================================
   3. PASSWORD HASHING
======================================== */

function createSalt() {
    const values = new Uint8Array(16);

    crypto.getRandomValues(values);

    return Array.from(values)
        .map(value => value.toString(16).padStart(2, "0"))
        .join("");
}

async function hashPassword(password, salt) {
    if (!window.crypto || !window.crypto.subtle) {
        throw new Error("Secure password hashing is unavailable.");
    }

    const data = new TextEncoder().encode(salt + password);
    const hash = await crypto.subtle.digest("SHA-256", data);

    return Array.from(new Uint8Array(hash))
        .map(value => value.toString(16).padStart(2, "0"))
        .join("");
}


/* ========================================
   4. LOGIN AND REGISTRATION
======================================== */

function setupAuthentication() {
    const loginForm = getElement("loginForm");
    const registerForm = getElement("registerForm");

    const showRegister = getElement("showRegister");
    const showLogin = getElement("showLogin");

    const authTitle = getElement("authTitle");
    const authDescription = getElement("authDescription");

    if (showRegister && loginForm && registerForm) {
        showRegister.addEventListener("click", function () {
            loginForm.hidden = true;
            registerForm.hidden = false;

            if (authTitle) {
                authTitle.textContent = "Create your account!";
            }

            if (authDescription) {
                authDescription.textContent =
                    "Start your own little collection of memories.";
            }
        });
    }

    if (showLogin && loginForm && registerForm) {
        showLogin.addEventListener("click", function () {
            registerForm.hidden = true;
            loginForm.hidden = false;

            if (authTitle) {
                authTitle.textContent = "Welcome back!";
            }

            if (authDescription) {
                authDescription.textContent =
                    "Sign in to continue writing your story.";
            }
        });
    }

    // REGISTRATION
    if (registerForm) {
        registerForm.addEventListener("submit", async function (event) {
            event.preventDefault();

            const username = getElement("registerUsername").value.trim();
            const password = getElement("registerPassword").value;
            const confirmPassword = getElement("confirmPassword").value;

            if (username.length < 3) {
                showToast("Username must have at least 3 characters.");
                return;
            }

            if (password.length < 6) {
                showToast("Password must have at least 6 characters.");
                return;
            }

            if (password !== confirmPassword) {
                showToast("Passwords do not match.");
                return;
            }

            const accounts = getAccounts();
            const usernameKey = username.toLowerCase();

            if (accounts[usernameKey]) {
                showToast("That username is already registered.");
                return;
            }

            try {
                const salt = createSalt();
                const passwordHash = await hashPassword(password, salt);

                accounts[usernameKey] = {
                    username: username,
                    salt: salt,
                    passwordHash: passwordHash
                };

                saveAccounts(accounts);

                localStorage.setItem("dearDiaryCurrentUser", username);

                registerForm.reset();

                showToast("Account created successfully!");

                setTimeout(function () {
                    window.location.href = "home.html";
                }, 700);

            } catch (error) {
                showToast("Unable to create account. Please use Live Server.");
            }
        });
    }

    // LOGIN
    if (loginForm) {
        loginForm.addEventListener("submit", async function (event) {
            event.preventDefault();

            const username = getElement("loginUsername").value.trim();
            const password = getElement("loginPassword").value;

            const accounts = getAccounts();
            const usernameKey = username.toLowerCase();
            const account = accounts[usernameKey];

            if (!account) {
                showToast("Account not found. Please register first.");
                return;
            }

            try {
                const enteredHash = await hashPassword(password, account.salt);

                if (enteredHash !== account.passwordHash) {
                    showToast("Incorrect password. Please try again.");
                    return;
                }

                localStorage.setItem(
                    "dearDiaryCurrentUser",
                    account.username
                );

                loginForm.reset();

                showToast("Welcome back!");

                setTimeout(function () {
                    window.location.href = "home.html";
                }, 700);

            } catch (error) {
                showToast("Unable to sign in. Please use Live Server.");
            }
        });
    }
}


/* ========================================
   5. SHOW AND HIDE PASSWORD
======================================== */

function setupPasswordToggle() {
    const toggleButtons = document.querySelectorAll(
        "[data-toggle-password]"
    );

    toggleButtons.forEach(function (button) {
        button.addEventListener("click", function () {
            const inputId = button.dataset.togglePassword;
            const passwordInput = getElement(inputId);

            if (!passwordInput) return;

            if (passwordInput.type === "password") {
                passwordInput.type = "text";
                button.textContent = "Hide";
                button.setAttribute("aria-label", "Hide password");
            } else {
                passwordInput.type = "password";
                button.textContent = "Show";
                button.setAttribute("aria-label", "Show password");
            }
        });
    });
}


/* ========================================
   6. LOGIN PROTECTION
======================================== */

function protectPages() {
    const currentPage = window.location.pathname
        .split("/")
        .pop()
        .toLowerCase();

    const publicPage =
        currentPage === "" ||
        currentPage === "index.html";

    const username = getCurrentUser();

    if (!username && !publicPage) {
        window.location.replace("index.html");
        return;
    }

    if (username && publicPage) {
        window.location.replace("home.html");
    }
}


/* ========================================
   7. CREATE DIARY ENTRY CARDS
======================================== */

function createEntryCard(entry, showActions = true) {
    const card = document.createElement("article");
    card.className = "diary-entry";

    const meta = document.createElement("div");
    meta.className = "entry-meta";

    const date = document.createElement("span");
    date.textContent = formatDate(entry.date);

    const mood = document.createElement("span");
    mood.className = "entry-mood";
    mood.textContent = entry.mood || "No mood";

    meta.append(date, mood);

    const title = document.createElement("h3");
    title.textContent = entry.title;

    const content = document.createElement("p");
    content.className = "entry-content";
    content.textContent = entry.content;

    card.append(meta, title, content);

    if (showActions) {
        const actions = document.createElement("div");
        actions.className = "entry-actions";

        const copyButton = document.createElement("button");
        copyButton.className = "entry-action";
        copyButton.textContent = "Copy";
        copyButton.type = "button";

        copyButton.addEventListener("click", function () {
            copyEntry(entry);
        });

        const editButton = document.createElement("button");
        editButton.className = "entry-action";
        editButton.textContent = "Edit";
        editButton.type = "button";

        editButton.addEventListener("click", function () {
            window.location.href =
                "write.html?id=" + encodeURIComponent(entry.id);
        });

        const deleteButton = document.createElement("button");
        deleteButton.className = "entry-action";
        deleteButton.textContent = "Delete";
        deleteButton.type = "button";

        deleteButton.addEventListener("click", function () {
            deleteEntry(entry.id);
        });

        actions.append(copyButton, editButton, deleteButton);
        card.appendChild(actions);
    }

    return card;
}


/* ========================================
   8. COPY DIARY ENTRY
======================================== */

async function copyEntry(entry) {
    const text =
        "DearDiary - " + entry.title + "\n\n" +
        "Date: " + formatDate(entry.date) + "\n" +
        "Mood: " + entry.mood + "\n\n" +
        entry.content;

    try {
        if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(text);
        } else {
            const temporaryText = document.createElement("textarea");

            temporaryText.value = text;
            temporaryText.style.position = "fixed";
            temporaryText.style.opacity = "0";

            document.body.appendChild(temporaryText);
            temporaryText.select();

            const copied = document.execCommand("copy");
            temporaryText.remove();

            if (!copied) throw new Error("Copy failed.");
        }

        showToast("Diary entry copied!");

    } catch (error) {
        showToast("Unable to copy this entry.");
    }
}


/* ========================================
   9. SAVE AND EDIT DIARY ENTRIES
======================================== */

function setupDiaryForm() {
    const diaryForm = getElement("diaryForm");

    if (!diaryForm) return;

    const entryId = getElement("entryId");
    const entryTitle = getElement("entryTitle");
    const entryDate = getElement("entryDate");
    const entryMood = getElement("entryMood");
    const entryContent = getElement("entryContent");

    const editorHeading = getElement("editorHeading");
    const saveButton = getElement("saveEntryButton");
    const clearButton = getElement("clearDiaryForm");
    const characterCount = getElement("characterCount");

    if (!entryDate.value) {
        entryDate.value = getToday();
    }

    const urlParameters = new URLSearchParams(window.location.search);
    const editingId = urlParameters.get("id");

    if (editingId) {
        const entries = getEntries();

        const existingEntry = entries.find(function (entry) {
            return entry.id === editingId;
        });

        if (existingEntry) {
            entryId.value = existingEntry.id;
            entryTitle.value = existingEntry.title;
            entryDate.value = existingEntry.date;
            entryMood.value = existingEntry.mood;
            entryContent.value = existingEntry.content;

            if (editorHeading) {
                editorHeading.textContent = "Edit Your Entry";
            }

            if (saveButton) {
                saveButton.textContent = "Update Entry ♡";
            }
        } else {
            showToast("Diary entry could not be found.");
        }
    }

    function updateCharacterCount() {
        if (characterCount) {
            characterCount.textContent =
                entryContent.value.length + " / 5000";
        }
    }

    if (entryContent) {
        entryContent.addEventListener("input", updateCharacterCount);
        updateCharacterCount();
    }

    diaryForm.addEventListener("submit", function (event) {
        event.preventDefault();

        const title = entryTitle.value.trim();
        const date = entryDate.value;
        const mood = entryMood.value;
        const content = entryContent.value.trim();

        if (!title || !date || !mood || !content) {
            showToast("Please complete all fields.");
            return;
        }

        const entries = getEntries();

        if (entryId.value) {
            const entryIndex = entries.findIndex(function (entry) {
                return entry.id === entryId.value;
            });

            if (entryIndex === -1) {
                showToast("Entry could not be updated.");
                return;
            }

            entries[entryIndex] = {
                ...entries[entryIndex],
                title: title,
                date: date,
                mood: mood,
                content: content,
                updatedAt: new Date().toISOString()
            };

            saveEntries(entries);
            showToast("Diary entry updated!");

        } else {
            const newEntry = {
                id: generateId(),
                title: title,
                date: date,
                mood: mood,
                content: content,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            };

            entries.push(newEntry);
            saveEntries(entries);

            showToast("Your memory has been saved!");
        }

        diaryForm.reset();

        entryId.value = "";
        entryDate.value = getToday();

        if (editorHeading) {
            editorHeading.textContent = "Write a New Entry";
        }

        if (saveButton) {
            saveButton.textContent = "Save Entry ♡";
        }

        updateCharacterCount();

        setTimeout(function () {
            window.location.href = "memories.html";
        }, 700);
    });

    if (clearButton) {
        clearButton.addEventListener("click", function () {
            const hasContent =
                entryTitle.value ||
                entryContent.value ||
                entryMood.value;

            if (hasContent && !confirm("Clear all fields?")) return;

            diaryForm.reset();

            entryId.value = "";
            entryDate.value = getToday();

            if (editorHeading) {
                editorHeading.textContent = "Write a New Entry";
            }

            if (saveButton) {
                saveButton.textContent = "Save Entry ♡";
            }

            updateCharacterCount();
            showToast("Form cleared.");
        });
    }
}


/* ========================================
   10. DELETE DIARY ENTRY
======================================== */

function deleteEntry(id) {
    const confirmed = confirm(
        "Are you sure you want to delete this diary entry?"
    );

    if (!confirmed) return;

    const entries = getEntries();

    const updatedEntries = entries.filter(function (entry) {
        return entry.id !== id;
    });

    saveEntries(updatedEntries);

    showToast("Diary entry deleted.");

    renderMemories();
    renderDashboard();
    setupSettingsDisplay();
}


/* ========================================
   11. DASHBOARD
======================================== */

function renderDashboard() {
    const username = getCurrentUser();
    const entries = getEntries();

    const usernameDisplay = getElement("dashboardUsername");
    const totalEntries = getElement("totalEntries");
    const totalMemories = getElement("totalMemories");
    const writingDays = getElement("writingDays");
    const recentEntries = getElement("recentEntries");

    if (usernameDisplay) {
        usernameDisplay.textContent = username || "Dear Friend";
    }

    if (totalEntries) {
        totalEntries.textContent = entries.length;
    }

    if (totalMemories) {
        totalMemories.textContent = entries.length;
    }

    if (writingDays) {
        const uniqueDates = new Set(
            entries.map(entry => entry.date)
        );

        writingDays.textContent = uniqueDates.size;
    }

    if (recentEntries) {
        recentEntries.replaceChildren();

        if (entries.length === 0) {
            const emptyState = document.createElement("div");
            emptyState.className = "empty-state";

            const icon = document.createElement("span");
            icon.className = "empty-icon";
            icon.textContent = "♡";

            const heading = document.createElement("h3");
            heading.textContent = "No diary entries yet";

            const paragraph = document.createElement("p");
            paragraph.textContent =
                "Your story starts with one little entry. Write something today!";

            const link = document.createElement("a");
            link.href = "write.html";
            link.className = "btn btn-secondary";
            link.textContent = "Create Your First Entry";

            emptyState.append(icon, heading, paragraph, link);
            recentEntries.appendChild(emptyState);

        } else {
            const latestEntries = [...entries]
                .sort((a, b) => new Date(b.date) - new Date(a.date))
                .slice(0, 4);

            latestEntries.forEach(function (entry) {
                recentEntries.appendChild(
                    createEntryCard(entry, false)
                );
            });
        }
    }
}


/* ========================================
   12. MEMORIES PAGE
======================================== */

function renderMemories() {
    const memoryEntries = getElement("memoryEntries");

    if (!memoryEntries) return;

    const entries = getEntries();

    const total = getElement("memoriesTotal");
    const count = getElement("memoriesCount");

    if (total) total.textContent = entries.length;
    if (count) count.textContent = entries.length;

    const searchInput = getElement("searchEntries");
    const moodFilter = getElement("filterMood");
    const sortSelect = getElement("sortEntries");

    const searchTerm = searchInput
        ? searchInput.value.toLowerCase().trim()
        : "";

    const selectedMood = moodFilter ? moodFilter.value : "";
    const selectedSort = sortSelect ? sortSelect.value : "newest";

    let filteredEntries = entries.filter(function (entry) {
        const matchesSearch =
            (entry.title || "").toLowerCase().includes(searchTerm) ||
            (entry.content || "").toLowerCase().includes(searchTerm) ||
            (entry.mood || "").toLowerCase().includes(searchTerm);

        const matchesMood =
            !selectedMood || entry.mood === selectedMood;

        return matchesSearch && matchesMood;
    });

    if (selectedSort === "newest") {
        filteredEntries.sort((a, b) =>
            new Date(b.date) - new Date(a.date)
        );
    } else if (selectedSort === "oldest") {
        filteredEntries.sort((a, b) =>
            new Date(a.date) - new Date(b.date)
        );
    } else if (selectedSort === "title") {
        filteredEntries.sort((a, b) =>
            a.title.localeCompare(b.title)
        );
    }

    memoryEntries.replaceChildren();

    const noSearchResults = getElement("noSearchResults");

    if (filteredEntries.length === 0) {
        if (noSearchResults) {
            noSearchResults.hidden = false;
        }

        if (entries.length === 0) {
            const emptyState = document.createElement("div");
            emptyState.className = "empty-state";

            const icon = document.createElement("span");
            icon.className = "empty-icon";
            icon.textContent = "♡";

            const heading = document.createElement("h3");
            heading.textContent = "Your memories are waiting";

            const paragraph = document.createElement("p");
            paragraph.textContent =
                "You haven't saved any diary entries yet. Start writing and your memories will appear here.";

            const link = document.createElement("a");
            link.href = "write.html";
            link.className = "btn btn-secondary";
            link.textContent = "Write Your First Memory";

            emptyState.append(icon, heading, paragraph, link);
            memoryEntries.appendChild(emptyState);

            if (noSearchResults) {
                noSearchResults.hidden = true;
            }
        }

        return;
    }

    if (noSearchResults) {
        noSearchResults.hidden = true;
    }

    filteredEntries.forEach(function (entry) {
        memoryEntries.appendChild(createEntryCard(entry, true));
    });
}


/* ========================================
   13. SEARCH AND FILTER EVENTS
======================================== */

function setupMemoryFilters() {
    const searchInput = getElement("searchEntries");
    const moodFilter = getElement("filterMood");
    const sortSelect = getElement("sortEntries");

    if (searchInput) {
        searchInput.addEventListener("input", renderMemories);
    }

    if (moodFilter) {
        moodFilter.addEventListener("change", renderMemories);
    }

    if (sortSelect) {
        sortSelect.addEventListener("change", renderMemories);
    }
}


/* ========================================
   14. DARK MODE
======================================== */

function setupDarkMode() {
    const themeToggle = getElement("themeToggle");
    const savedTheme = localStorage.getItem("dearDiaryTheme");

    // Apply saved theme on every page
    document.body.classList.toggle(
        "dark-mode",
        savedTheme === "dark"
    );

    function updateThemeButton() {
        if (!themeToggle) return;

        const isDark = document.body.classList.contains("dark-mode");

        themeToggle.textContent = isDark
            ? "☀ Turn on light mode"
            : "☾ Turn on dark mode";

        themeToggle.setAttribute(
            "aria-pressed",
            isDark ? "true" : "false"
        );
    }

    updateThemeButton();

    if (!themeToggle) return;

    if (themeToggle.dataset.initialized === "true") return;

    themeToggle.dataset.initialized = "true";

    themeToggle.addEventListener("click", function () {
        document.body.classList.toggle("dark-mode");

        const isDark = document.body.classList.contains("dark-mode");

        localStorage.setItem(
            "dearDiaryTheme",
            isDark ? "dark" : "light"
        );

        updateThemeButton();

        showToast(
            isDark
                ? "Dark mode enabled. ♡"
                : "Light mode enabled. ♡"
        );
    });
}


/* ========================================
   15. SETTINGS PAGE
======================================== */

// Update username, entry count, welcome message and year
function setupSettingsDisplay() {
    const username = getCurrentUser();
    const entries = getEntries();

    const usernameDisplay = getElement("settingsUsername");
    const entryCountDisplay = getElement("settingsEntryCount");
    const welcomeText = getElement("welcomeText");
    const currentYear = getElement("currentYear");

    if (usernameDisplay) {
        usernameDisplay.textContent = username || "Dear Friend";
    }

    if (entryCountDisplay) {
        const total = entries.length;

        entryCountDisplay.textContent =
            total + (total === 1 ? " entry saved" : " entries saved");
    }

    if (welcomeText) {
        welcomeText.textContent = username
            ? "Welcome, " + username + "!"
            : "Welcome!";
    }

    if (currentYear) {
        currentYear.textContent = new Date().getFullYear();
    }
}


// Log out of DearDiary
function logoutUser() {
    const confirmed = confirm(
        "Are you sure you want to log out?"
    );

    if (!confirmed) return;

    // Remove only the active login session
    localStorage.removeItem("dearDiaryCurrentUser");

    // Saved accounts and diary entries remain stored
    window.location.href = "index.html";
}


// IMPORTANT: Only ONE logout button is connected
function setupSettings() {
    setupSettingsDisplay();

    const logoutButton = getElement("logoutButton");

    if (!logoutButton) return;

    if (logoutButton.dataset.initialized === "true") return;

    logoutButton.dataset.initialized = "true";

    logoutButton.addEventListener("click", logoutUser);
}


/* ========================================
   16. MOBILE NAVIGATION
======================================== */

function setupNavigation() {
    const menuToggle = getElement("menuToggle");
    const navbar = getElement("mainNavbar");

    if (!menuToggle || !navbar) return;

    menuToggle.addEventListener("click", function () {
        navbar.classList.toggle("open");

        const isOpen = navbar.classList.contains("open");

        menuToggle.setAttribute("aria-expanded", isOpen);
        menuToggle.textContent = isOpen ? "✕" : "☰";
    });
}


/* ========================================
   17. READING PROGRESS BAR
======================================== */

function setupReadingProgress() {
    const progressBar = getElement("readingProgress");

    if (!progressBar) return;

    function updateProgress() {
        const scrollableHeight =
            document.documentElement.scrollHeight - window.innerHeight;

        if (scrollableHeight <= 0) {
            progressBar.style.width = "0%";
            return;
        }

        const progress =
            (window.scrollY / scrollableHeight) * 100;

        progressBar.style.width = progress + "%";
    }

    window.addEventListener("scroll", updateProgress);
    window.addEventListener("resize", updateProgress);

    updateProgress();
}


/* ========================================
   18. BACK TO TOP BUTTON
======================================== */

function setupBackToTop() {
    const backToTop =
        getElement("backToTop") || getElement("backTop");

    if (!backToTop) return;

    window.addEventListener("scroll", function () {
        if (window.scrollY > 300) {
            backToTop.classList.add("show");
        } else {
            backToTop.classList.remove("show");
        }
    });

    backToTop.addEventListener("click", function () {
        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    });
}


/* ========================================
   19. INITIALIZE WEBSITE
======================================== */

document.addEventListener("DOMContentLoaded", function () {
    protectPages();

    setupAuthentication();
    setupPasswordToggle();

    setupDarkMode();
    setupNavigation();

    setupDiaryForm();
    setupMemoryFilters();

    setupSettings();

    setupReadingProgress();
    setupBackToTop();

    renderDashboard();
    renderMemories();
});