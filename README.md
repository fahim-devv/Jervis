# JARVIS — Personal AI Voice Assistant

A responsive web app for Android phones and desktop browsers. It includes:
- Voice input using the browser's Web Speech API
- Browser commands: open popular websites, Google search, YouTube search, scroll, back, forward and refresh
- AI conversation through the Gemini API
- Camera capture and AI image description
- Optional spoken AI responses
- Futuristic responsive dashboard

## Requirements

- Node.js 18 or newer
- A Gemini API key from [Google AI Studio](https://aistudio.google.com/app/apikey)
- A modern browser. Chrome is recommended for speech recognition.

## Run locally

1. Extract the ZIP.
2. Open the project folder in a terminal.
3. Install dependencies:

   ```bash
   npm install
   ```

4. Copy `.env.example` to a new file named `.env`.
5. Open `.env` and add your Gemini API key:

   ```env
   GEMINI_API_KEY=your_real_key_here
   GEMINI_MODEL=gemini-2.5-flash
   PORT=3000
   ```

6. Start the server:

   ```bash
   npm start
   ```

7. Open `http://localhost:3000` in Chrome.

**Never put your API key in `public/app.js`, `index.html`, GitHub, or any frontend code.** The server reads it from `.env`.

## Use on Android and desktop

### Desktop
Run the server on your computer and open `http://localhost:3000` on that computer.

### Android on the same Wi-Fi
Run the server on your computer, find its local LAN IP address (for example `192.168.1.10`), then open `http://192.168.1.10:3000` on your phone. Allow the firewall prompt if shown.

Browser camera and microphone permissions generally require a secure context (HTTPS) or localhost. For reliable phone access and public hosting, deploy the app to a host with HTTPS, such as Render, Railway, or another Node.js host.

## Voice commands

Try:
- `Open YouTube`
- `Open Google`
- `Open WhatsApp`
- `Open GitHub`
- `Search Minecraft on YouTube`
- `Search weather on Google`
- `Scroll down`
- `Scroll up`
- `Go back`
- `Go forward`
- `Refresh`
- `Start camera`
- `Take a picture`
- `What can you do?`

You can also type these commands into the chat box.

## Important browser limitations

This is a website, not an operating-system agent:
- It can navigate the current browser tab to supported websites. It cannot freely open or control every installed mobile/desktop app.
- Browser speech recognition support varies by browser, device, network, and region. The page must remain open; continuous background wake-word listening is not included.
- Browsers restrict camera/microphone access to secure contexts (HTTPS or localhost) and require permission.
- The camera sends a still frame to the server only after you press **SCAN & ASK AI**. It does not continuously upload video.
- AI visual recognition can be uncertain. A photo cannot reliably establish exact chemical composition, prove an object's identity, or detect hidden properties.
- AI requests use your Gemini API key and may incur usage under Google's current terms and limits.

## Deploy

Deploy this folder as a Node.js web service:
- Build command: `npm install`
- Start command: `npm start`
- Add environment variables in the hosting dashboard:
  - `GEMINI_API_KEY`
  - `GEMINI_MODEL` (optional)
  - `PORT` (usually supplied by the host)

Use the HTTPS URL supplied by your host on your phone. Do not commit `.env`.
