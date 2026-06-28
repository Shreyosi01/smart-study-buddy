// ==========================================================
//                    SMART STUDY BUDDY SERVER
// ==========================================================

require("dotenv").config();

const express = require("express");
const path = require("path");
const cors = require("cors");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// Models
const User = require("./models/User");
const Note = require("./models/Note");

const app = express();
const PORT = process.env.PORT || 3000;
const ROOT = path.resolve();

// ==========================================================
//                   DATABASE CONNECTION
// ==========================================================

mongoose.connect(process.env.MONGO_URL)
  .then(() => console.log("✅ MongoDB connected"))
  .catch(err => console.error("❌ MongoDB error:", err));

app.use(express.json());
app.use(cors());

// Important — serve public folder
app.use(express.static(path.join(ROOT, "public")));

// ==========================================================
//                    AUTH MIDDLEWARE
// ==========================================================

function auth(req, res, next) {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) {
    return res.status(401).json({ ok: false, error: "No token" });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.userId;
    next();
  } catch (err) {
    return res.status(403).json({ ok: false, error: "Invalid token" });
  }
}

// ==========================================================
//                          AUTH ROUTES
// ==========================================================

app.post("/api/register", async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password)
      return res.status(400).json({ ok: false, error: "All fields required" });

    const exists = await User.findOne({ username });
    if (exists)
      return res.status(400).json({ ok: false, error: "Username taken" });

    const hashed = await bcrypt.hash(password, 10);
    const user = await User.create({ username, password: hashed });

    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET);

    res.json({ ok: true, message: "Registered", token });

  } catch (err) {
    res.status(500).json({ ok: false, error: "Registration failed" });
  }
});

app.post("/api/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    const user = await User.findOne({ username });
    if (!user)
      return res.status(400).json({ ok: false, error: "Invalid credentials" });

    const match = await bcrypt.compare(password, user.password);
    if (!match)
      return res.status(400).json({ ok: false, error: "Invalid credentials" });

    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET);

    res.json({ ok: true, message: "Login successful", token });

  } catch (err) {
    res.status(500).json({ ok: false, error: "Login error" });
  }
});

// ==========================================================
//                         NOTES ROUTES
// ==========================================================

app.get("/api/notes", auth, async (req, res) => {
  try {
    const notes = await Note.find({ userId: req.userId }).sort({ createdAt: -1 });
    res.json({ ok: true, notes });
  } catch (err) {
    res.status(500).json({ ok: false, error: "Failed to load notes" });
  }
});

app.post("/api/notes", auth, async (req, res) => {
  try {
    const { text } = req.body;
    if (!text) return res.status(400).json({ ok: false, error: "Text required" });

    await Note.create({ text, userId: req.userId });
    const notes = await Note.find({ userId: req.userId }).sort({ createdAt: -1 });

    res.json({ ok: true, notes });
  } catch (err) {
    res.status(500).json({ ok: false, error: "Note save failed" });
  }
});

// ==========================================================
//                       CHATBOT ROUTE - MOCK AI
// ==========================================================

app.post("/api/chat", async (req, res) => {
  try {
    const { message } = req.body;
    if (!message)
      return res.status(400).json({ ok: false, error: "Message required" });

    console.log("📨 Chat request received:", message.substring(0, 50) + "...");

    // ⭐ MOCK AI - Smart Study Buddy Responses
    // This provides intelligent educational responses without API key
    
    const mockResponses = {
      ohm: "Ohm's Law states that V = IR, where V is voltage, I is current, and R is resistance. In simpler terms, the voltage across a conductor is directly proportional to the current flowing through it, assuming constant temperature. This is fundamental to understanding electrical circuits!",
      
      photosynthesis: "Photosynthesis is the process by which plants convert light energy (from the sun) into chemical energy stored in glucose. The equation is: 6CO₂ + 6H₂O + light → C₆H₁₂O₆ + 6O₂. It occurs mainly in leaves and is essential for producing oxygen and food for the plant.",
      
      gravity: "Gravity is a force that attracts objects with mass. Newton's Law of Universal Gravitation states that F = G(m₁m₂)/r². Einstein's Theory of General Relativity explains gravity as a curvature of spacetime caused by mass and energy. Gravity keeps us on Earth and holds the universe together!",
      
      calculus: "Calculus is the study of change. It has two main branches: Differential Calculus (studying rates of change and slopes) and Integral Calculus (studying accumulation and areas). Key concepts include limits, derivatives, and integrals. It's used in physics, engineering, economics, and many other fields.",
      
      pythagorean: "The Pythagorean Theorem states that in a right triangle, a² + b² = c², where a and b are the lengths of the two shorter sides (legs) and c is the length of the hypotenuse (longest side). This is one of the most important theorems in mathematics and is used in many real-world applications!",
      
      default: "That's a great question! As your Smart Study Buddy, I'm here to help you learn. Try asking me about topics like physics, chemistry, mathematics, biology, history, or any other subject you're studying. I'll provide clear explanations to help you understand better!"
    };

    // Find best matching response based on keywords
    let reply = mockResponses.default;
    const messageLC = message.toLowerCase();
    
    if (messageLC.includes("ohm") || messageLC.includes("ohm's law")) {
      reply = mockResponses.ohm;
    } else if (messageLC.includes("photosynthesis")) {
      reply = mockResponses.photosynthesis;
    } else if (messageLC.includes("gravity")) {
      reply = mockResponses.gravity;
    } else if (messageLC.includes("calculus")) {
      reply = mockResponses.calculus;
    } else if (messageLC.includes("pythagorean")) {
      reply = mockResponses.pythagorean;
    } else if (messageLC.includes("hello") || messageLC.includes("hi")) {
      reply = "Hello! 👋 I'm Smart Study Buddy, your AI-powered study assistant. I'm here to help you with your studies! Ask me anything about your subjects, and I'll provide clear explanations to help you understand better.";
    } else if (messageLC.includes("help") || messageLC.includes("tips")) {
      reply = "I'm here to help you learn! You can ask me about:\n• Physics concepts (like Ohm's Law, Gravity)\n• Biology topics (like Photosynthesis)\n• Mathematics (like Calculus, Pythagorean Theorem)\n• And many other subjects!\n\nJust type your question and I'll provide a clear explanation.";
    } else if (messageLC.includes("thank")) {
      reply = "You're welcome! Keep up the great work with your studies! Feel free to ask me any other questions you have. 📚";
    }

    console.log("✅ AI Response sent successfully (Mock Mode)");
    res.json({ ok: true, reply });

  } catch (err) {
    console.error("❌ Chat API Error:", err.message);
    res.status(500).json({ ok: false, error: "Failed to get AI response" });
  }
});

// ==========================================================
//                     FRONTEND PAGE ROUTES
// ==========================================================

app.get("/", (req, res) =>
  res.sendFile(path.join(ROOT, "public", "index.html"))
);

app.get("/login", (req, res) =>
  res.sendFile(path.join(ROOT, "public", "login.html"))
);

app.get("/register", (req, res) =>
  res.sendFile(path.join(ROOT, "public", "register.html"))
);

app.get("/notes", (req, res) =>
  res.sendFile(path.join(ROOT, "public", "notes.html"))
);

// ==========================================================
//                     START SERVER
// ==========================================================

app.listen(PORT, () =>
  console.log(`🚀 Server running at http://localhost:${PORT}`)
);
