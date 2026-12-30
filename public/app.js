const form = document.querySelector("#message-form");
const nameInput = document.querySelector("#name");
const textInput = document.querySelector("#text");
const formStatus = document.querySelector("#form-status");
const messageList = document.querySelector("#messages");
const messageCount = document.querySelector("#message-count");
const submitButton = form.querySelector('button[type="submit"]');

const socket = io();
let nickname = window.prompt("What should we call you?")?.trim().slice(0, 80) || "Guest";
const conversation = [];
const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
let firstHistory = true;

nameInput.value = nickname;

function burst(from) {
  if (calm.matches) return;
  const box = from.getBoundingClientRect();
  const colors = ["#ffd84d", "#ff8fb1", "#8ee6c2", "#9fd0ff", "#ffffff"];
  for (let i = 0; i < 36; i++) {
    const bit = document.createElement("span");
    bit.className = "confetti";
    bit.style.left = `${box.left + box.width / 2}px`;
    bit.style.top = `${box.top + box.height / 2}px`;
    bit.style.background = colors[i % colors.length];
    document.body.append(bit);
    const x = (Math.random() - 0.5) * 320;
    const y = -60 - Math.random() * 180;
    bit.animate(
      [
        { transform: "translate(0, 0) rotate(0deg)", opacity: 1 },
        { transform: `translate(${x}px, ${y}px) rotate(260deg)`, opacity: 1, offset: 0.55 },
        { transform: `translate(${x * 1.3}px, ${y + 220}px) rotate(540deg)`, opacity: 0 },
      ],
      { duration: 900 + Math.random() * 500, easing: "cubic-bezier(.2,.7,.4,1)" },
    ).onfinish = () => bit.remove();
  }
}

function renderConversation(animateHistory = false, animatedEntry = null) {
  const messages = conversation.filter((entry) => entry.type === "message");
  messageList.replaceChildren();
  messageList.setAttribute("aria-busy", "false");
  messageCount.textContent = `${messages.length} ${messages.length === 1 ? "note" : "notes"}`;

  if (conversation.length === 0) {
    const emptyState = document.createElement("li");
    emptyState.className = "empty-state";
    emptyState.textContent = "No notes yet. Be the first to say hello.";
    messageList.append(emptyState);
    return;
  }

  const messagePositions = new Map();
  messages.forEach((message, index) => messagePositions.set(message, index));
  for (const entry of conversation) {
    if (entry.type === "notice") {
      const notice = document.createElement("li");
      notice.className = "chat-notice";
      notice.textContent = entry.text;
      messageList.prepend(notice);
      continue;
    }

    const message = entry.message;
    const index = messagePositions.get(message);
    const item = document.createElement("li");
    item.className = `message tone-${index % 4}`;
    if (animateHistory || entry === animatedEntry) {
      item.classList.add("is-new");
      if (animateHistory) {
        item.style.animationDelay = `${Math.min(messages.length - 1 - index, 8) * 80}ms`;
      }
    }

    const meta = document.createElement("div");
    meta.className = "message-meta";

    const author = document.createElement("span");
    author.className = "message-name";
    author.textContent = message.name;

    const avatar = document.createElement("span");
    avatar.className = "message-avatar";
    avatar.setAttribute("aria-hidden", "true");
    avatar.textContent = message.name.trim().charAt(0).toUpperCase() || "?";

    const time = document.createElement("time");
    time.className = "message-time";
    time.dateTime = message.time;
    time.textContent = new Date(message.time).toLocaleTimeString([], {
      hour: "numeric",
      minute: "2-digit",
    });

    const text = document.createElement("p");
    text.className = "message-text";
    text.textContent = message.text;

    const identity = document.createElement("div");
    identity.className = "message-identity";
    identity.append(avatar, author);

    meta.append(identity, time);
    item.append(meta, text);
    messageList.prepend(item);
  }
}

socket.on("connect", () => {
  formStatus.textContent = "";
  socket.emit("join", nickname);
});

socket.on("disconnect", () => {
  formStatus.textContent = "Connection lost. Reconnecting…";
});

socket.on("history", (messages) => {
  conversation.splice(0, conversation.length, ...messages.map((message) => ({
    type: "message",
    message,
  })));
  renderConversation(firstHistory);
  firstHistory = false;
});

socket.on("chat message", (message) => {
  const entry = { type: "message", message };
  conversation.push(entry);
  renderConversation(false, entry);
});

socket.on("notice", (text) => {
  const entry = { type: "notice", text };
  conversation.push(entry);
  renderConversation(false, entry);
});

socket.on("chat error", (message) => {
  formStatus.textContent = message;
});

nameInput.addEventListener("change", () => {
  const name = nameInput.value.trim().slice(0, 80);
  if (!name) {
    formStatus.textContent = "Please enter a name.";
    return;
  }

  nameInput.value = name;
  nickname = name;
  formStatus.textContent = "";
  if (socket.connected) {
    socket.emit("join", nickname);
  }
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  formStatus.textContent = "";
  submitButton.disabled = true;

  const name = nameInput.value.trim().slice(0, 80);
  if (!name) {
    formStatus.textContent = "Please enter a name.";
    submitButton.disabled = false;
    nameInput.focus();
    return;
  }
  if (name !== nickname) {
    nickname = name;
    nameInput.value = name;
    socket.emit("join", nickname);
  }

  if (!socket.connected) {
    formStatus.textContent = "Not connected yet. Please try again.";
    submitButton.disabled = false;
    return;
  }

  const text = textInput.value.trim();
  if (!text) {
    formStatus.textContent = "Please enter a message.";
    submitButton.disabled = false;
    textInput.focus();
    return;
  }

  socket.timeout(5000).emit("chat message", { text }, (error, result) => {
    submitButton.disabled = false;
    if (error) {
      formStatus.textContent = "Could not send your message. Please try again.";
      return;
    }

    if (result?.error) {
      formStatus.textContent = result.error;
      return;
    }

    textInput.value = "";
    burst(submitButton);
    textInput.focus();
  });
});

socket.on("connect_error", () => {
  formStatus.textContent = "Could not connect to the conversation. Check that the server is running.";
});
