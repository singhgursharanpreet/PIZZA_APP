// server/server.js
require("dotenv").config();
const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const connectDB = require("./config/db");

const authRoutes = require("./routes/authRoutes");
const pizzaRoutes = require("./routes/pizzaRoutes");

const app = express();
const PORT = 4000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(morgan("dev"));
app.use((req, res, next) => {
  console.log("BODY:", req.body);
  next();
});
git credential-manager reject https://github.com


// DB
connectDB();

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/pizzas", pizzaRoutes);

app.get("/", (req, res) => {
  res.send("🍕 Pizza API running on port 4000");
});

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
