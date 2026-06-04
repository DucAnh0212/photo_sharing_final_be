const express = require("express");
const cors = require("cors");
const session = require("express-session");
const dbConnect = require("./db/dbConnect");
const AdminRouter = require("./routes/AdminRouter");
const UserRouter = require("./routes/UserRouter");
const PhotoRouter = require("./routes/PhotoRouter");

const app = express();

dbConnect();

app.use(
  cors({
    origin: "https://jc5fsj-3000.csb.app",
    credentials: true,
  })
);
app.use(express.json());

app.set("trust proxy", 1);
app.use(
  session({
    secret: "photo-app-super-secret",
    resave: false,
    saveUninitialized: false,
    cookie: {
      sameSite: "none",
      secure: true,
    },
  })
);

app.get("/", (request, response) => {
  response.send({ message: "Hello from photo-sharing app API!" });
});

app.use("/api/admin", AdminRouter);
app.use("/images", express.static("images"));

app.use((request, response, next) => {
  if (request.session.userId) {
    next();
  } else if (request.path === "/api/user" && request.method === "POST") {
    next();
  } else {
    response.status(401).json({ message: "Unauthorized" });
  }
});

app.use("/api/user", UserRouter);
app.use("/api/photo", PhotoRouter);

app.listen(8081, () => {
  console.log("server listening on port 8081");
});
