# Buzzmeeh website

1. Install Node.js (current LTS version) from https://nodejs.org
2. Open a terminal in this folder and run:

   npm install
   npm run dev

3. Open http://localhost:3000

Before going live, run: npm run build

## Easy changes
- Contact details: lib/brand.ts
- Main accent color: --color-brand in app/globals.css
- Phone movement: the timeline under "Phone: turn, open, swap" in components/PhoneStory.tsx
- Length of the phone story: h-[800vh] in components/PhoneStory.tsx
- Light and dark colors: the two :root blocks in app/globals.css
- Photos: replace files in public/images (keep the same names)
