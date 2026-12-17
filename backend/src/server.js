const fs = require("fs");
const path = require("path");
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const morgan = require("morgan");
const bodyParser = require("body-parser");
const routes = require("./routes");
const db = require("./config/db");
const User = require("./models/User");

mongoose
  .connect(db.mongoURI)
  .then(async () => {
    console.log("MongoDB connected");
    await User.ensureAdmin();
  })
  .catch((err) => console.log(err));

const app = express();

// Caddy terminates TLS and connects here over plain HTTP. Trust that one
// hop so req.protocol follows X-Forwarded-Proto and req.ip follows
// X-Forwarded-For instead of Caddy's own address.
app.set("trust proxy", 1);

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(cors());
app.use(morgan("dev"));

const buildDir = path.join(__dirname, "..", "..", "frontend", "build");
const indexHtml = path.join(buildDir, "index.html");

if (fs.existsSync(indexHtml)) {
  app.use(express.static(buildDir));
  // Browser refreshes of /users and /trackers share paths with the API and
  // do not send the auth header. Serve the app shell for those navigations.
  app.use((req, res, next) => {
    if (req.method !== "GET" && req.method !== "HEAD") {
      return next();
    }
    if (req.path === "/media" || req.path.startsWith("/media/")) {
      return next();
    }
    const accept = req.get("accept") || "";
    if (!accept.includes("text/html")) {
      return next();
    }
    return res.sendFile(indexHtml);
  });
}

app.use("/", routes);

app.listen(5000, () => {
  console.log("Server is running on port 5000");
});
