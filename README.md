# A-Simple-Message-Board-with-Express
# Message Board

A simple real-time message board built with Express and Socket.IO. Messages are kept in memory, so they are cleared whenever the server restarts. Open the board in multiple tabs to see messages and join/leave notices appear instantly.

## Run locally

```sh
npm install
npm start
```

Open [http://localhost:3001](http://localhost:3001) to use the board.

## API

- `GET /api/messages` returns all messages as JSON.
- `POST /api/messages` accepts `{ "name": "Sam", "text": "Hello!" }` and returns the created message with a timestamp. Empty names or messages receive a `400` response.

The browser uses Socket.IO for live chat. A nickname is requested when the page opens, and the name field can be edited later; other users see a rename notice. New connections receive the in-memory message history.
