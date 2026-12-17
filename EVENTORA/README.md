# EVENTORA

A React + Vite starter for the EVENTORA event management marketplace.

## Requirements
- Node.js 22.12 or newer
- npm

## Open in VS Code
1. Extract the EVENTORA.zip file.
2. Open the extracted `EVENTORA` folder in VS Code.
3. Open Terminal > New Terminal.
4. Run:

```bash
npm install
npm run dev
```

Vite will show a local development URL for previewing while you build. This is only a development preview; deploy the project to Vercel for a public website.

## Production build

```bash
npm run build
```

The production files are generated in the `dist` folder.

## Deploy on Vercel
1. Push this folder to a GitHub repository.
2. Import the repository at https://vercel.com/new.
3. Select Vite as the framework.
4. Set build command to `npm run build`.
5. Set output directory to `dist`.
6. Deploy.

## Current status
The first version contains the responsive landing page only. Authentication, organizer/host profiles, enquiries, quotations, bookings and admin features will be added in later development phases.
