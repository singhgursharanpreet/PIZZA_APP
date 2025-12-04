// server/models/Pizza.js
const mongoose = require("mongoose");

const PizzaSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    type: { type: String },          // Vegetarian, Non-Vegetarian, Vegan, Cheese Lover
    difficulty: { type: String },    // Easy, Medium, Hard
    img: { type: String },
    video: { type: String },
    ingredients: [String],
    steps: [String],
  },
  { timestamps: true }
);

module.exports = mongoose.model("Pizza", PizzaSchema);

