# byg frontenden (Vue)
FROM node:22-alpine AS frontend
WORKDIR /src/backoffice-vue

COPY backoffice-vue/package*.json ./
RUN npm ci
COPY backoffice-vue/ ./

# Tom adresse = appen kalder mellemleddet på samme adresse, som den selv ligger på
RUN echo "VITE_API_BASE_URL=" > .env.production

# vite.config.ts bygger til ../wwwroot, (/src/wwwroot(
RUN npm run build

# byg backenden (C#)
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS backend
WORKDIR /src
COPY . .

RUN rm -rf backoffice-vue
COPY --from=frontend /src/wwwroot ./wwwroot
RUN dotnet publish mwl.companion.csproj -c Release -o /app/publish

FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=backend /app/publish .

# Render forventer, at appen lytter på 0.0.0.0 og port 10000
ENV ASPNETCORE_URLS=http://0.0.0.0:10000
EXPOSE 10000
ENTRYPOINT ["dotnet", "mwl.companion.dll"]