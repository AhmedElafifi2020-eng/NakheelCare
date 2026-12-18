# NakheelCare

**Smarter water. Healthier palms.**

NakheelCare is a mobile-first, bilingual (Arabic/English) web app for date palm farmers in Al Dhafra, UAE. It gives an early warning of pest damage or plant stress from a photo, and recommends daily irrigation from live weather data so farms can save water.

Built solo for the Tatweer Hackathon (Edition 2), Environment track.

**Live app:** https://nakheelcare.ai.studio (sign in with any Google account)

## The problem

- Water is scarce, and over-irrigation wastes it.
- Pests such as the red palm weevil are often noticed too late.
- Farmers have little quick access to experts.

## What it does

1. **Farm profile:** location pin on a map, crop, number of trees, irrigation type (drip or flood), and current daily water use.
2. **Photo early warning:** the farmer uploads a palm photo and a Gemini AI model returns a possible issue, severity, confidence, what it observed and practical next steps. Results are an early warning, not a confirmed diagnosis. Suspected red palm weevil is referred to the agriculture authority.
3. **Smart irrigation:** live weather and evapotranspiration (ET0) from Open-Meteo give a daily water recommendation for the farm, a 3-day forecast, and the litres saved compared with current use.
4. **Dashboard and history:** litres saved over time, a map of reports coloured by severity, and a log of all early warnings and irrigation advice.
5. **Arabic and English** with right-to-left layout.
6. [**PDF report:** download the history as a PDF.]

## Screenshots

<img width="783" height="723" alt="image" src="https://github.com/user-attachments/assets/9815522d-03d3-4087-b0d6-b39fc8692d97" />

<img width="914" height="727" alt="image" src="https://github.com/user-attachments/assets/3e6ea7a5-94a7-4dc1-9ccc-80aa7315b8c6" />

<img width="757" height="487" alt="image" src="https://github.com/user-attachments/assets/226e6870-b5f5-4299-9e1e-6650b451ee19" />

<img width="869" height="706" alt="image" src="https://github.com/user-attachments/assets/dbb0ad43-874f-4186-9b73-280cc5e4343a" />

<img width="920" height="723" alt="image" src="https://github.com/user-attachments/assets/fe094d47-e1a0-472d-83a6-9ab452a2a66c" />


## How the irrigation estimate works

Litres per tree per day = ET0 (mm/day) x crop factor (0.95 for mature date palm) x watered area per tree (20 m2) x irrigation efficiency (0.8 for drip, 0.6 for flood). Total = litres per tree x number of trees. The constants are editable in `src/utils/irrigation.ts`. These are estimates and should be adjusted for soil and tree age.

## How to try it

1. Open https://nakheelcare.ai.studio and sign in with Google.
2. Go to **My Farm**, enter a farm and drop the pin on the map, then save.
3. Go to **Irrigation** to see today's recommendation and save it.
4. Go to **Check** and upload one palm photo.
5. Open **Dashboard** and **History**. Use the EN / عربي button to switch language.

The photo check uses a free-tier AI quota, so please upload one photo per test. If a quota message appears, try again later.

## Testing with real people

Two people outside the team (a father and a mother, non-developers) used the live app on their own devices. They liked the palm health check and found the answers clear and correct. They asked for the history as a PDF and said farmers would use the app for that feature and to save water. [This feedback led to the PDF report feature.]

## Honest notes

- The sample history and reports in the demo are **demo data**, labelled in the app and placed around real Al Dhafra coordinates. Weather data, irrigation calculations and AI analysis are live.
- AI results are an early warning only. Always confirm suspected pest problems with the agriculture authority.
- Irrigation figures are estimates, not exact measurements.

## Tech stack

React and Vite, Node.js with Express, Firebase (Firestore with per-user security rules, Google sign-in), Gemini API (server side only), Open-Meteo, Leaflet, Recharts. Built with Google AI Studio.

Security: server endpoints require a signed-in user, are rate limited, and validate image type and size. The Gemini API key is kept on the server as a secret and is not in this repository.

## Run locally

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env` and set your own `GEMINI_API_KEY`.
3. Start with `npm run dev`.

## Next steps

Soil-moisture sensors, drone imagery, direct reporting to the authorities, and an offline mode for farms with weak signal.

## Author

Ahmed Khaled, computer science engineering student, Al Ain University.
