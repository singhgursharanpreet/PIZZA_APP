// server/controllers/pizzaController.js
const Pizza = require("../models/Pizza");

exports.getAll = async (req, res) => {
  const q = req.query.q || "";
  const difficulty = req.query.difficulty || "";
  const type = req.query.type || "";

  const filter = {
    name: { $regex: q, $options: "i" },
    ...(difficulty ? { difficulty } : {}),
    ...(type ? { type } : {}),
  };

  const items = await Pizza.find(filter).sort({ createdAt: -1 });
  res.json({ items });
};

exports.getOne = async (req, res) => {
  const pizza = await Pizza.findById(req.params.id);
  if (!pizza) return res.status(404).json({ error: "Not found" });
  res.json(pizza);
};

exports.create = async (req, res) => {
  try {
    const pizza = await Pizza.create(req.body);
    res.json({ message: "Created", data: pizza });
  } catch (err) {
    res.status(400).json({ error: "Create failed" });
  }
};

exports.update = async (req, res) => {
  try {
    const pizza = await Pizza.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
    });
    if (!pizza) return res.status(404).json({ error: "Not found" });
    res.json({ message: "Updated", data: pizza });
  } catch (err) {
    res.status(400).json({ error: "Update failed" });
  }
};

exports.remove = async (req, res) => {
  try {
    await Pizza.findByIdAndDelete(req.params.id);
    res.json({ message: "Deleted" });
  } catch (err) {
    res.status(400).json({ error: "Delete failed" });
  }
};
