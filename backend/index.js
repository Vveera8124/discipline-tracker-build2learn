const express = require("express");
const cors = require("cors");
const { initDatabase } = require("./db/init");
const authRoutes = require("./routes/auth");
const domainRoutes = require("./routes/domains");
const habitRoutes = require("./routes/habits");
const balanceRoutes = require("./routes/balance");

const app = express();
const port = 3000;

initDatabase();

app.use(express.json());
app.use(cors());

app.get("/", (req, res) => {
  return res.send("Hello World");
});

app.use("/auth", authRoutes);
app.use("/domains", domainRoutes);
app.use("/habits", habitRoutes);
app.use("/balance", balanceRoutes);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
});

app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});
