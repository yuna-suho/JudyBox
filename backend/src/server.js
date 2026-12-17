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

app.set("trust proxy", "loopback");
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(cors());
app.use(morgan("dev"));

app.use("/", routes);

const port = 5000;
for (const host of ["127.0.0.1", "::1"]) {
  app.listen(port, host, () => {
    const shown = host.includes(":") ? `[${host}]` : host;
    console.log(`Server is running at http://${shown}:${port}`);
  });
}
