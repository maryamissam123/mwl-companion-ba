# mwl.companion
En mobilvenlig editor til Umbraco backoffice. Appen lader en redaktør finde en side i indholdstræet, rette indhold og sprogversioner, gemme og publicere, og administrere medier direkte fra telefonen. Projektet er udviklet som bachelorprojekt i Webudvikling, UCL.

<!-- Demo-link og advarsel -->
## Demo
**Prøv appen:** https://mwl-companion-demo.onrender.com

> **Prototype uden login.** Demoen kører mod en testinstans med fiktivt indhold. Appen har ingen login og ingen adgangskontrol, så alle med linket kan læse og ændre i testindholdet. Den må ikke bruges mod rigtigt indhold.
>
> Demoen ligger på gratis hosting, der går i dvale efter 15 minutters inaktivitet. Første kald efter en pause kan tage cirka et minut.

> **Status:** Backenden er repoets startcommit. Frontenden (`backoffice-vue/`) er tilføjet løbende på grene med pull requests.

## Hvad appen kan
- Finde en side i indholdstræet og redigere dens indhold
- Redigere rich text, tekstfelter, billeder og blokke i Block Grid
- Skifte sprog og vælge mellem flere Umbraco-instanser
- Gemme, publicere og afpublicere
- Oprette nye nyhedsartikler i en container, med søgning, sortering og sideinddeling
- Se, uploade, omdøbe og slette medier
- Lyst og mørkt tema

## Arkitektur
```
Vue 3  →  C#-backend (ASP.NET minimal API)  →  Umbraco Management API  →  Umbraco-database
```

- **Frontend** (`backoffice-vue/`): Vue 3, TypeScript, Pinia, Vue Router, Bootstrap 5 og TipTap til rich text.
- **Backend** (roden): ASP.NET minimal API. Den er mellemled mellem appen og Umbraco, henter adgangstoken fra Umbraco, og token når aldrig frem til browseren. Den kan tale med flere Umbraco-instanser, som sættes op i konfigurationen.

## Mappestruktur

| Mappe / fil | Indhold |
|---|---|
| `backoffice-vue/src/components` | Vue-komponenter (indhold, media og fælles dele) |
| `backoffice-vue/src/stores` | Pinia-stores (indhold, media, kultur, instans, tema, UI) |
| `backoffice-vue/src/services` | Kald til backend-API'et |
| `backoffice-vue/src/views`, `router` | Sider og ruter |
| `client/` | C#-klient til Umbraco Management API og håndtering af adgangstoken |
| `configuration/` | Typede indstillinger for Umbraco-instanser |
| `Program.cs` | Opsætning og API-endpoints |
| `Dockerfile` | Bygger frontend og backend til et billede (bruges til demoen på Render) |

## Kom i gang

### Krav
- .NET SDK 10
- Node.js 22 eller nyere
- En Umbraco-instans med en API-bruger (client credentials) til Management API. Uden adgang til en Umbraco-instans starter appen, men den kan ikke vise sider.

### 1. Backend
1. Kopier `appsettings.Development.example.json` til `appsettings.Development.json`.
2. Udfyld `BaseUrl` og `ClientId` for hver instans. Lad `ClientSecret` være en tom streng i filen.
3. Gem hemmeligheden uden for projektet med user-secrets (nøglen følger instansens navn):

   ```
   dotnet user-secrets set "Companion:Instances:Dev:ClientSecret" "<din hemmelighed>"
   ```

   `appsettings.Development.json` er ignoreret af git og må aldrig committes.
4. Sæt `AllowInvalidCertificate` til `true` kun for en lokal instans med selvsigneret certifikat.

### 2. Frontend
```
cd backoffice-vue
cp .env.example .env.development
npm install
```

### 3. Kør lokalt
I to terminaler:

```
dotnet run          # backend på http://localhost:64120
npm run dev         # frontend på http://localhost:5173 (kør i backoffice-vue)
```

Genstart `npm run dev`, hvis du ændrer `.env.development`.

### 4. Kør som produktion
Backenden serverer den byggede app, så frontend og API ligger på samme adresse:

```
cd backoffice-vue
cp .env.production.example .env.production   # VITE_API_BASE_URL skal være appens fulde adresse, f.eks. https://localhost:64119
npm run build
cd ..
dotnet run                                   # åbn https://localhost:64119
```

`VITE_API_BASE_URL` skal være en **fuld adresse** (med `http://` eller `https://`), ikke tom. Ellers vises billederne i Media ikke.

### 5. Hosting af demoen (Render, Docker)
Demoen kører som en tjeneste, hvor backenden også leverer den byggede app. `Dockerfile` bygger begge dele.

1. Opret en Web Service på Render med Language **Docker** og branch `main`.
2. Sæt `VITE_API_BASE_URL` i `Dockerfile` til tjenestens egen adresse, uden `/` til sidst.
3. Sæt disse miljøvariabler på Render (dobbelt understreg mellem leddene):

   | Variabel | Værdi |
   |---|---|
   | `Companion__Instances__Demo__BaseUrl` | adressen på Umbraco-testinstansen |
   | `Companion__Instances__Demo__ClientId` | Client ID for en API-bruger, der kun bruges til demoen |
   | `Companion__Instances__Demo__ClientSecret` | tilhørende secret |
   | `Companion__Instances__Demo__AllowInvalidCertificate` | `false` |

4. Hvis tjenesten oprettes fra en offentlig repo-adresse, deployer Render ikke automatisk. Brug **Manual Deploy → Deploy latest commit** efter hver ændring.

## Scripts (i `backoffice-vue`)
| Kommando | Gør |
|---|---|
| `npm run dev` | Starter udviklingsserveren |
| `npm run build` | Typetjek og bygger appen ind i `wwwroot` |
| `npm run preview` | Viser den byggede app lokalt |

## Fejlfinding
| Problem | Løsning |
|---|---|
| `Unexpected token '<'` i konsollen, eller siden er tom | `.env.development` (udvikling) eller `.env.production` (produktion) mangler. Opret den fra eksempelfilen, og genstart `npm run dev` eller kør `npm run build` igen. |
| Der er ingen instanser at vælge | `appsettings.Development.json` mangler, eller `Instances` er tom. På Render: tjek, at miljøvariablerne hedder `Companion__Instances__<navn>__...`. |
| Fejl om login mod Umbraco | `ClientSecret` er ikke sat i user-secrets (se trin 1.3) eller i miljøvariablerne på Render. |
| Browseren advarer om certifikatet | Kør `dotnet dev-certs https --trust`. |
| Billeder i Media vises ikke, og anmodningen går til Umbraco-adressen | `VITE_API_BASE_URL` er tom eller en sti. Sæt den til appens fulde adresse, og byg igen. |
| Første kald i demoen tager længe | Gratis hosting vågner efter dvale. Vent cirka et minut. |

## Sikkerhed
- Adgangstoken til Umbraco bliver hos backenden og sendes aldrig til browseren.
- `ClientSecret` ligger i user-secrets eller miljøvariabler, ikke i filer, der committes.
- `appsettings.Development.json` og `.env`-filer er ignoreret af git. Kun eksempelfilerne følger med.
- **Backenden har ingen login eller adgangskontrol.** Endpoints er anonyme, og alle, der kan nå backenden, kan læse og ændre indhold med den API-brugers rettigheder, som nøglerne tilhører. Ændringer fremstår som lavet af API-brugeren. Brug kun appen mod en testinstans med fiktivt indhold, indtil login er på plads.

## Kendte begrænsninger
- Ikke alle Umbraco-felttyper kan redigeres endnu. Understøttet er rich text, tekstfelter, flerlinjefelter, ja/nej, tal, ikoner og mediepicker. Andre felter vises med en besked om, at de endnu ikke kan redigeres.
- Ingen login og ingen bekræftelse før publicering. Der er heller ikke en fortryd-funktion.
- Teksterne i appen er på engelsk og ligger i komponenterne.
- Id'er for dokumenttype, skabelon og blokke er faste værdier fra MWL's opsætning.
- Installation som PWA på Android og iPhone er ikke afprøvet.
- `VITE_API_BASE_URL` skal være en fuld adresse (se afsnit 4).

## Oprindelse og bidrag
Projektet er udviklet som bachelorprojekt af forfatteren i samarbejde med MWL.

**Fra MWL kommer rammerne, ikke koden:**
- Adgang til MWL's Umbraco-instanser (Dev og live) og en API-bruger til Management API.
- MWL's Umbraco-opsætning, som appen er konfigureret mod: dokumenttypen og skabelonen til nyhedsartikler samt element-typerne til Block Grid (række, rich text og billede). Deres id'er står i `backoffice-vue/src/constants/newsPage.ts` og `umbracoGrid.ts`, og de skal udskiftes, hvis appen bruges mod en anden Umbraco-instans.
- Løbende samarbejde med MWL under udviklingen.

Appen bygger på Umbracos Management API og på open source-biblioteker (blandt andet Vue, Pinia, Bootstrap og TipTap). De er listet i `backoffice-vue/package.json`.

## Licens
Alle rettigheder forbeholdes. Brug uden for bachelorprojektet kræver tilladelse fra forfatteren.