# A-Simple-Message-Board-with-Express
# Message Board

A simple message board built with Express. Messages are kept in memory, so they are cleared whenever the server restarts.

## Run locally

```sh
npm install
npm start
```

Open [http://localhost:3001](http://localhost:3001) to use the board.

## API

- `GET /api/messages` returns all messages as JSON.
- `POST /api/messages` accepts `{ "name": "Sam", "text": "Hello!" }` and returns the created message with a timestamp. Empty names or messages receive a `400` response.
