const express = require("express");
const http = require("http");
const path = require("path");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);
const messages = [];
const port = process.env.PORT || 3001;

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

function addMessage(name, text) {
  const message = {
    name,
    text,
    time: new Date().toISOString(),
  };

  messages.push(message);
  io.emit("chat message", message);
  return message;
}

app.get("/api/messages", (req, res) => {
  res.json(messages);
});

app.post("/api/messages", (req, res) => {
  const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
  const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";

  if (!name || !text) {
    return res.status(400).json({ error: "Name and message are required." });
  }

  const message = addMessage(name, text);
  return res.status(201).json(message);
});

io.on("connection", (socket) => {
  console.log(`User connected: ${socket.id}`);

  socket.on("join", (nickname) => {
    const name = typeof nickname === "string" ? nickname.trim().slice(0, 80) : "";

    if (!name) {
      socket.emit("chat error", "A nickname is required.");
      return;
    }

    const previousName = socket.data.name;
    socket.data.name = name;

    if (!previousName) {
      socket.emit("history", messages);
      socket.broadcast.emit("notice", `${name} joined`);
    } else if (previousName !== name) {
      socket.broadcast.emit("notice", `${previousName} changed their name to ${name}`);
    }
  });

  socket.on("chat message", (payload, acknowledge) => {
    if (!socket.data.name) {
      acknowledge?.({ error: "Choose a nickname before sending a message." });
      return;
    }

    const text = typeof payload?.text === "string" ? payload.text.trim() : "";
    if (!text || text.length > 1000) {
      acknowledge?.({ error: "Messages must be between 1 and 1000 characters." });
      return;
    }

    addMessage(socket.data.name, text);
    acknowledge?.({ ok: true });
  });

  socket.on("disconnect", () => {
    console.log(`User disconnected: ${socket.id}`);
    if (socket.data.name) {
      socket.broadcast.emit("notice", `${socket.data.name} left`);
    }
  });
});

server.listen(port, () => {
  console.log(`Message board is running at http://localhost:${port}`);
});
