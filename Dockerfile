# byg frontenden (Vue)
FROM node:22-alpine AS frontend
WORKDIR /src/backoffice-vue

COPY backoffice-vue/package*.json ./
RUN npm ci
COPY backoffice-vue/ ./

RUN echo "VITE_API_BASE_URL=https://mwl-companion-demo.onrender.com" > .env.production

# vite.config.ts bygger til ../wwwroot, altså /src/wwwroot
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

ENV ASPNETCORE_URLS=http://0.0.0.0:10000
EXPOSE 10000
ENTRYPOINT ["dotnet", "mwl.companion.dll"]