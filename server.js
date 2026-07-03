const express = require("express");
const fileUpload = require("express-fileupload");
const fs = require("fs");
const path = require("path");

const app = express();

app.use(express.json());
app.use(fileUpload());
app.use(express.static("public"));
app.use("/files", express.static("files"));

const DB_CODES = path.join(__dirname, "db", "codes.json");
const DB_DATA = path.join(__dirname, "db", "data.json");

function read(file) {
  return JSON.parse(fs.readFileSync(file));
}

function write(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

// LOGIN BY CODE
app.post("/api/login", (req, res) => {
  const { code } = req.body;
  const codes = read(DB_CODES);

  if (codes.includes(code)) {
    res.json({ ok: true });
  } else {
    res.json({ ok: false });
  }
});

// GET DATA
app.get("/api/data", (req, res) => {
  res.json(read(DB_DATA));
});

// CREATE CODE
app.post("/api/code", (req, res) => {
  const codes = read(DB_CODES);

  const newCode =
    "KDX-" + Math.random().toString(36).substring(2, 8).toUpperCase();

  codes.push(newCode);
  write(DB_CODES, codes);

  res.json({ code: newCode });
});

// UPLOAD FILE
app.post("/api/upload", (req, res) => {
  if (!req.files || !req.files.file) {
    return res.status(400).json({ ok: false, error: "No file uploaded" });
  }

  const file = req.files.file;
  const { subject, title, date } = req.body;

  const filesDir = path.join(__dirname, "files");
  if (!fs.existsSync(filesDir)) fs.mkdirSync(filesDir);

  const fileName = Date.now() + "-" + file.name;
  const filePath = path.join("files", fileName);

  file.mv(path.join(__dirname, filePath), (err) => {
    if (err) return res.status(500).json({ ok: false, error: err.message });

    const data = read(DB_DATA);

    if (!data[subject]) data[subject] = [];

    data[subject].push({
      title,
      date,
      file: "/" + filePath.replace(/\\/g, "/"),
    });

    write(DB_DATA, data);

    res.json({ ok: true });
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () =>
  console.log("RUN: http://localhost:" + PORT)
);
