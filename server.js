import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import http from "http";
import dns from "dns";
import { Server } from "socket.io";

//  LOAD ENV
dotenv.config();

// The local network's default DNS server refuses SRV queries (needed to
// resolve mongodb+srv:// hosts), even though the OS resolver handles them
// fine. Point Node's resolver at public DNS so the SRV lookup succeeds.
dns.setServers(["8.8.8.8", "1.1.1.1"]);

//  IMPORT MODELS
import Message from "./models/message.js";
import User from "./models/User.js";

//  IMPORT ROUTES
import authRoutes from "./routes/authRoutes.js";
import profileRoutes from "./routes/profileRoutes.js";
import matchRoutes from "./routes/matchRoutes.js";
import interestRoutes from "./routes/interestRoutes.js";
import planRoutes from "./routes/planRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import billingRoutes from "./routes/billingRoutes.js";
import chatRoutes from "./routes/chatRoutes.js";
import otpRoutes from "./routes/otpRoutes.js";
import routeAdmin from "./routes/routeAdmin.js";
import viewRoutes from "./routes/viewRoutes.js";
import shortlistRoutes from "./routes/shortlistRoutes.js";
import reportRoutes from "./routes/reportRoutes.js";
import blogRoutes from "./routes/blogRoutes.js";
import storyRoutes from "./routes/storyRoutes.js";
import sitemapRoutes from "./routes/sitemapRoutes.js";
import settingsRoutes, { robotsRouter } from "./routes/settingsRoutes.js";
import pushRoutes from "./routes/pushRoutes.js";
import { maintenanceMode } from "./middleware/maintenanceMode.js";

//  CREATE APP + SERVER
const app = express();
const server = http.createServer(app);

//  MIDDLEWARE
// Each white-label deployment lists its own frontend domain(s) here via
// ALLOWED_ORIGINS in .env (comma-separated) — these defaults only exist so
// the Royal Matrimony deployment keeps working if that var isn't set.
const ALLOWED_ORIGINS = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(",").map((o) => o.trim()).filter(Boolean)
  : [
      "https://mony.bazhilgroups.in",
      "http://localhost:5173",
      "https://matrimony-client-psi.vercel.app",
      "https://royalmatrimony.org",
      "https://www.royalmatrimony.org",
    ];

app.use(
  cors({
    origin: ALLOWED_ORIGINS,
    credentials: true,
  }),
);
app.use(express.json());
app.use(maintenanceMode);

//  SOCKET.IO SETUP — same allow-list as the REST API, or every deployed
//  frontend except localhost would silently fail to open a chat socket.
const io = new Server(server, {
  cors: {
    origin: ALLOWED_ORIGINS,
    credentials: true,
  },
});

let onlineUsers = {};

io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  // ✅ JOIN
  socket.on("join", (userId) => {
    socket.userId = userId.toString();

    console.log("✅ JOINED:", socket.id, socket.userId);

    onlineUsers[socket.userId] = socket.id;
  });
  // ✅ SEND MESSAGE
  socket.on("sendMessage", async (data) => {
    try {
      const { receiver, text } = data || {};
      const sender = socket.userId;

      if (!sender) {
        console.log("🚨 sender missing — WRONG SOCKET");
        return;
      }
      if (!receiver || !text?.trim()) return;

      // Chat is a premium feature (see checkPremium on GET /api/chat/:userId) —
      // enforce the same rule here so the socket path can't bypass it.
      const senderUser = await User.findById(sender).select("subscription isBlocked");
      if (!senderUser || senderUser.isBlocked) return;
      if (senderUser.subscription !== "premium") {
        socket.emit("chatError", { message: "Upgrade to premium to use chat" });
        return;
      }

      const message = await Message.create({ sender, receiver, text });

      io.to(onlineUsers[receiver]).emit("receiveMessage", message);
      io.to(onlineUsers[sender]).emit("receiveMessage", message);
    } catch (err) {
      console.error("SEND MESSAGE ERROR:", err);
    }
  });
  socket.on("disconnect", () => {
    if (socket.userId) {
      delete onlineUsers[socket.userId];
    }
    console.log("User disconnected");
  });
});

//  TEST ROUTE
app.get("/", (req, res) => {
  res.send("API is running...");
});

// ROUTES
app.use("/api/auth", authRoutes);
app.use("/api/profile", profileRoutes);
app.use("/uploads", express.static("uploads"));
app.use("/api/match", matchRoutes);
app.use("/api/interest", interestRoutes);
app.use("/api/plan", planRoutes);
app.use("/api/payment", paymentRoutes);
app.use("/api/billing", billingRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/otp", otpRoutes);
app.use("/api/views", viewRoutes);
app.use("/api/admin", routeAdmin);
app.use("/api/shortlist", shortlistRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/blogs", blogRoutes);
app.use("/api/stories", storyRoutes);
app.use("/api/sitemap.xml", sitemapRoutes);
app.use("/api/settings", settingsRoutes);
app.use("/api/robots.txt", robotsRouter);
app.use("/api/push", pushRoutes);
//  CONNECT DB
mongoose
  .connect(process.env.MONGO_URL)
  .then(() => console.log("MongoDB Connected"))
  .catch((err) => console.log(err));

//  START SERVER
const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
