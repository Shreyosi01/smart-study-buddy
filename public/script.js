// ===============================================================
//                    SMART STUDY BUDDY – CLEAN SCRIPT
// ===============================================================

// ===============================================================
//                        UTILITIES
// ===============================================================

const $ = (id) => document.getElementById(id);

const Storage = {
  save(key, value) {
    localStorage.setItem(key, value);
  },
  get(key) {
    return localStorage.getItem(key);
  },
  remove(key) {
    localStorage.removeItem(key);
  }
};

function redirectHome() {
  window.location.href = "/";
}

// ===============================================================
//                          THEME MODULE
// ===============================================================

const Theme = {
  init() {
    const toggle = $("themeToggle");
    if (!toggle) return;

    // Restore theme from localStorage
    const savedDark = Storage.get("ssb-dark");
    if (savedDark === "true") {
      document.documentElement.classList.add("dark");
    }

    toggle.addEventListener("click", () => {
      const isDark = document.documentElement.classList.toggle("dark");
      Storage.save("ssb-dark", isDark.toString()); // Save as string "true" or "false"
    });
  }
};

// ⭐ Delay initialization until DOM is fully ready
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => Theme.init());
} else {
  Theme.init();
}

// ===============================================================
//                        AUTH MODULE
// ===============================================================

const Auth = {
  tokenKey: "token",

  saveToken(token) {
    Storage.save(this.tokenKey, token);
  },

  getToken() {
    return Storage.get(this.tokenKey);
  },

  logout() {
    Storage.remove(this.tokenKey);
    Storage.remove("userId"); // also clear userId
    alert("Logged out!");
    window.location.href = "/login.html"; // redirect to login
  },

  isLoggedIn() {
    return !!this.getToken();
  },

  init() {
    // Connect logout button
    const logoutBtn = $("logoutBtn");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", () => this.logout());
    }
    
    this.handleLogin();
    this.handleRegister();
  },

  // ---------------- LOGIN ----------------

  handleLogin() {
  const form = $("loginForm");
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const { username, password } = form;

    const res = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: username.value.trim(),
        password: password.value.trim()
      })
    });

    const data = await res.json();
    if (!data.ok) return alert(data.error);

    // Save the token in localStorage with key "token"
    localStorage.setItem("token", data.token);

    alert("Login successful!");
    window.location.href = "/index.html";
  });
},

  // ---------------- REGISTER ----------------
  handleRegister() {
    const form = $("registerForm");
    if (!form) return;

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const { username, password } = form;

      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: username.value.trim(),
          password: password.value.trim()
        })
      });

      const data = await res.json();
      if (!data.ok) return alert(data.error);

      this.saveToken(data.token);
      alert("Registration successful!");
      redirectHome();
    });
  }
};

// ⭐ Initialize Auth after DOM is ready
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => Auth.init());
} else {
  Auth.init();
}

// ===============================================================
//                          CHATBOT MODULE
// ===============================================================

const Chatbot = {
  init() {
    const form = $("chatForm");
    if (!form) return;

    this.form = form;
    this.input = $("chatInput");
    this.window = $("chatWindow");

    form.addEventListener("submit", (e) => this.sendMessage(e));
  },

  appendMessage(content, who = "bot") {
    const msg = document.createElement("div");
    msg.className = who === "user" ? "self-end text-right" : "text-left";
    msg.innerHTML = `
      <div class="inline-block max-w-[80%] p-2 rounded-md ${
        who === "user"
          ? "bg-indigo-600 text-white"
          : "bg-gray-100 dark:bg-gray-900/60 text-gray-800 dark:text-gray-200"
      }">${content}</div>
    `;
    this.window.appendChild(msg);
    this.window.scrollTop = this.window.scrollHeight;
  },

  async sendMessage(e) {
    e.preventDefault();
    const text = this.input.value.trim();
    if (!text) return;

    const token = Auth.getToken();
    if (!token) return alert("Login required");

    this.appendMessage(text, "user");
    this.input.value = "";
    
    // Show thinking message
    const thinkingId = "thinking-" + Date.now();
    const thinkingDiv = document.createElement("div");
    thinkingDiv.id = thinkingId;
    thinkingDiv.className = "text-left";
    thinkingDiv.innerHTML = `
      <div class="inline-block max-w-[80%] p-2 rounded-md bg-gray-100 dark:bg-gray-900/60 text-gray-800 dark:text-gray-200">
        <div class="flex items-center gap-2">
          <div class="animate-spin">⏳</div>
          <span>Thinking...</span>
        </div>
      </div>
    `;
    this.window.appendChild(thinkingDiv);
    this.window.scrollTop = this.window.scrollHeight;

    try {
      console.log("📨 Sending message to AI:", text);
      
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ message: text })
      });

      console.log("📍 Response status:", res.status);
      const data = await res.json();
      console.log("📍 Response data:", data);
      
      // Remove thinking message
      const thinkingElement = document.getElementById(thinkingId);
      if (thinkingElement) {
        thinkingElement.remove();
      }
      
      // Check if response is OK
      if (!data.ok) {
        console.error("❌ API Error:", data.error);
        this.appendMessage("❌ " + (data.error || "Failed to get response from AI"));
      } else {
        console.log("✅ Success - displaying response");
        this.appendMessage(data.reply || "No response from server.");
      }
    } catch (err) {
      console.error("❌ Network/Client Error:", err);
      
      // Remove thinking message safely
      const thinkingElement = document.getElementById(thinkingId);
      if (thinkingElement) {
        thinkingElement.remove();
      }
      
      this.appendMessage("❌ Error: Unable to connect to AI service. Check console for details.");
    }
  }
};

// ⭐ Initialize Chatbot after DOM is ready
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => Chatbot.init());
} else {
  Chatbot.init();
}

// ===============================================================
//                       NOTES MODULE
// ===============================================================

const Notes = {
  init() {
    this.saveBtn = $("saveNote");
    this.input = $("noteInput");
    this.list = $("notesList");
    this.clearBtn = $("clearNotes");
    this.downloadBtn = $("downloadNotes");

    if (!this.list) return; // notes not present on this page

    if (Auth.isLoggedIn()) this.load();

    this.saveBtn?.addEventListener("click", () => this.save());
    this.clearBtn?.addEventListener("click", () => this.clearDisplay());
    this.downloadBtn?.addEventListener("click", () => this.download());
  },

  async load() {
    try {
      const res = await fetch("/api/notes", {
        headers: { Authorization: `Bearer ${Auth.getToken()}` }
      });

      const data = await res.json();
      if (!data.ok) throw new Error(data.error);

      this.list.innerHTML = data.notes
        .map(
          (n) =>
            `<div class="p-2 rounded-md bg-gray-50 dark:bg-gray-900/40 border border-gray-100 dark:border-gray-700">${n.text}</div>`
        )
        .join("");
    } catch (err) {
      this.list.innerHTML = `<div class="p-2 text-red-500">Error loading notes.</div>`;
    }
  },

  async save() {
    const text = this.input.value.trim();
    if (!text) return alert("Write something");

    try {
      const res = await fetch("/api/notes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${Auth.getToken()}`
        },
        body: JSON.stringify({ text })
      });

      const data = await res.json();
      if (!data.ok) return alert(data.error);

      this.input.value = "";
      this.load();
    } catch (err) {
      alert("Failed to save note");
    }
  },

  clearDisplay() {
    if (confirm("Clear notes from the screen? (Not deleted from database)")) {
      this.list.innerHTML = "";
    }
  },

  async download() {
    const res = await fetch("/api/notes", {
      headers: { Authorization: `Bearer ${Auth.getToken()}` }
    });

    const data = await res.json();
    if (!data.ok) return alert("Cannot download notes");

    const file = new Blob(
      [data.notes.map((n) => n.text).join("\n\n")],
      { type: "text/plain" }
    );

    const url = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = url;
    a.download = "my_notes.txt";
    a.click();
    URL.revokeObjectURL(url);
  }
};

// ⭐ Initialize Notes after DOM is ready
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => Notes.init());
} else {
  Notes.init();
}

// ===============================================================
//                         QUOTES MODULE
// ===============================================================

const Quotes = {
  quotes: [
    "Study while others are sleeping. You'll make money while they are dreaming.",
    "Practice makes permanent. Be consistent.",
    "Break problems into smaller parts — that’s half the solution.",
    "Explaining something out loud is a great way to test understanding."
  ],

  init() {
    this.text = $("quoteText");
    this.btn = $("newQuote");

    if (!this.text) return;

    this.setRandom();
    this.btn?.addEventListener("click", () => this.setRandom());
  },

  setRandom() {
    this.text.textContent =
      this.quotes[Math.floor(Math.random() * this.quotes.length)];
  }
};

// ⭐ Initialize Quotes after DOM is ready
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => Quotes.init());
} else {
  Quotes.init();
}

// ===============================================================
//              END OF CLEAN, MODULAR SCRIPT.JS
// ===============================================================
