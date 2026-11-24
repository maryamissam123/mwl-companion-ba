# mwl.companion
En mobilvenlig PWA-editor til Umbraco backoffice. Appen lader en redaktør finde en side i indholdstræet, rette indhold og sprogversioner,
gemme og publicere, og administrere medier direkte fra telefonen. Projektet er udviklet som bachelorprojekt PBA i Webudvikling, UCL.

**Demo:** (indsæt link her, når demoen er live)

## Hvad appen kan
- Finde en side i indholdstræet og redigere dens indhold
- Redigere rich text, tekstfelter, billeder og blokke i Block Grid
- Skifte sprog og vælge mellem flere Umbraco-instanser
- Gemme, publicere og afpublicere
- Oprette nye nyhedsartikler i en container, med søgning, sortering og sideinddeling
- Se, uploade, omdøbe og slette medier
- Lyst og mørkt tema, og installation på telefonen som PWA

## Arkitektur
PWA (Vue 3)  →  C#-backend (ASP.NET minimal API)  →  Umbraco Management API  →  Umbraco-database

- **Frontend** (backoffice-vue/): Vue 3, TypeScript, Pinia, Vue Router, Bootstrap 5 og TipTap til rich text. Installerbar som PWA (vite-plugin-pwa).
- **Backend** (roden): ASP.NET minimal API. Den er mellemled mellem appen og Umbraco, henter adgangstoken fra Umbraco, 
og token når aldrig frem til browseren. Den kan tale med flere Umbraco-instanser, som sættes op i konfigurationen.
- I produktion serverer backenden også den byggede frontend, så appen og API'et ligger på samme adresse.

## Mappestruktur
Mappe / fil                         Indhold
__________________________________|_____________________________________________________________________
backoffice-vue/src/components     | Vue-komponenter (indhold, media og fælles dele) 
backoffice-vue/src/stores         | Pinia-stores (indhold, media, kultur, instans, tema, UI) 
backoffice-vue/src/services       | Kald til backend-API'et 
backoffice-vue/src/views, router  | Sider og ruter 
client/                           | C#-klient til Umbraco Management API og håndtering af adgangstoken 
configuration/                    | Typede indstillinger for Umbraco-instanser 
Program.cs                        | Opsætning og API-endpoints 

## Kom i gang
### Krav
- .NET SDK 10
- Node.js 22 eller nyere
- En Umbraco-instans med en API-bruger (client credentials) til Management API

### 1. Backend
1. Kopier appsettings.Development.example.json til appsettings.Development.json.
2. Udfyld BaseUrl og ClientId for hver instans. Lad ClientSecret være en tom streng i filen.
3. Gem hemmeligheden uden for projektet med user-secrets (nøglen følger instansens navn):
   dotnet user-secrets set "Companion:Instances:Dev:ClientSecret" "<din hemmelighed>"
  
   appsettings.Development.json er ignoreret af git og må aldrig committes.
4. Sæt AllowInvalidCertificate til true kun for en lokal instans med selvsigneret certifikat.

### 2. Frontend
cd backoffice-vue
cp .env.example .env.development
npm install

### 3. Kør lokalt
I to terminaler:
dotnet run          # backend på http://localhost:64120
npm run dev         # frontend på http://localhost:5173 (kør i backoffice-vue)

### 4. Kør som produktion
Backenden serverer den byggede app, så frontend og API ligger på samme adresse:
cd backoffice-vue
cp .env.production.example .env.production   # VITE_API_BASE_URL skal være tom
npm run build
cd ..
dotnet run                                   # åbn https://localhost:64119

## Scripts (i `backoffice-vue`)
Kommando           Gør 
________________|____________________________________________
npm run dev     | Starter udviklingsserveren 
npm run build   | Typetjek og bygger appen ind i wwwroot
npm run preview | Viser den byggede app lokalt 

## Sikkerhed
- Adgangstoken til Umbraco bliver hos backenden og sendes aldrig til browseren.
- ClientSecret ligger i user-secrets, ikke i filer, der committes.
- appsettings.Development.json og .env-filer er ignoreret af git. Kun eksempelfilerne følger med.

## Kendte begrænsninger
- Ikke alle Umbraco-felttyper kan redigeres endnu. Understøttet er rich text, tekstfelter, flerlinjefelter, ja/nej, tal, ikoner og mediepicker. 
Andre felter vises med en besked om, at de endnu ikke kan redigeres.

## Oprindelse og bidrag
Projektet er udviklet som bachelorprojekt i samarbejde med MWL. Al kode i dette repo (frontend, C#-backend og konfiguration) er skrevet af forfatteren som en del af bachelorprojektet.

**Fra MWL kommer rammerne, ikke koden:**
- Adgang til MWL's Umbraco-instanser (Dev og live) og en API-bruger til Management API.
- MWL's Umbraco-opsætning, som appen er konfigureret mod: dokumenttypen og skabelonen til nyhedsartikler samt element-typerne til Block Grid 
(række, rich text og billede). Deres id'er står i backoffice-vue/src/constants/newsPage.ts og umbracoGrid.ts, og de skal udskiftes, hvis appen bruges mod en anden Umbraco-instans.
- Løbende samarbejde med MWL under udviklingen.

Appen bygger på Umbracos Management API og på open source-biblioteker (blandt andet Vue, Pinia, Bootstrap og TipTap). De er listet i backoffice-vue/package.json. 

## Licens
Alle rettigheder forbeholdes. Brug uden for bachelorprojektet kræver tilladelse fra forfatteren.