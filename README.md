Project: NakheelCare, a mobile-first bilingual (Arabic/English) web app for date palm farmers in Al Dhafra.

Problem: Water is scarce and over-irrigation wastes it. Pests such as the red palm weevil are often noticed too late.

What I am building (solo):
1. Farm profile: location pin, crop, number of trees, irrigation type, current daily water use.
2. Photo early warning: the farmer uploads a palm photo and Gemini AI returns a possible issue, severity, confidence and next steps. It is labelled an early warning, not a diagnosis, and suspected weevil cases are referred to the agriculture authority.
3. Smart irrigation: live weather and evapotranspiration (Open-Meteo) give a daily water recommendation and the litres saved.
4. Dashboard and history: water saved chart and a map of reports coloured by severity.
5. Arabic/English toggle with right-to-left layout.

Progress so far: farm profile, photo analysis, irrigation advice, dashboard, history, bilingual interface, Google sign-in, database security rules, and a deployed working prototype.

Next steps until 19 December: test with real date palm photos, record a demo video, add clearly labelled demo data, fix bugs, and write the final submission.

Technology: React, Node.js, Firebase (Firestore, Google sign-in), Gemini API, Open-Meteo, Leaflet. Built with Google AI Studio.

Impact: less water wasted per farm and earlier pest warning, measured as litres saved and number of early warnings.
