import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import cookieParser from "cookie-parser";
import os from "os";
import UserRoute from "./routes/UserRoute.js";

dotenv.config();

const app = express();
const port = process.env.PORT || 3001;

// ✅ IMPORTANT: Body parsers (this fixes req.body = undefined)
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(cors());
app.use(cookieParser());

// Get local IP
const getLocalIp = () => {
  const networkInterfaces = os.networkInterfaces();
  for (let iface in networkInterfaces) {
    for (let addr of networkInterfaces[iface]) {
      if (addr.family === "IPv4" && !addr.internal) {
        return addr.address;
      }
    }
  }
  return "127.0.0.1";
};

// Routes
app.use("/api", UserRoute);

// Start server
const host = getLocalIp();
app.listen(port, host, () => {
  console.log(`Server running at http://${host}:${port}`);
});
