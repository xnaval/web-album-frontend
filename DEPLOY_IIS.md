# Guia de publicació en IIS 10.0

## Requisits previs

- **Windows Server 2016 o posterior** (amb IIS 10.0)
- **Node.js i npm** instal·lats (per compilar l'aplicació)
- **Accés administratiu** al servidor IIS
- **Visual C++ Redistributable** (opcional, per alguns paquets natives)

## Pas 1: Compilar l'aplicació

Primer, compila l'aplicació React per generar els fitxers estàtics:

```bash
cd C:\MyProjects\web-album-frontend
npm install
npm run build
```

Això crearà una carpeta `dist/` amb tots els fitxers compilats.

## Pas 2: Preparar la carpeta per a IIS

1. Copia la carpeta `dist/` a la ubicació on vulguis allotjar l'aplicació a IIS
   - Exemple: `C:\inetpub\wwwroot\web-album-frontend`

2. Copia el fitxer `public/config.json` a la mateixa carpeta
   - Exemple: `C:\inetpub\wwwroot\web-album-frontend\config.json`

3. Estructura final esperada:
   ```
   C:\inetpub\wwwroot\web-album-frontend\
   ├── index.html
   ├── config.json
   ├── assets/
   ├── src/
   └── vite.svg
   ```

## Pas 3: Configurar IIS Manager

### Crear un nou Sitio Web

1. Obri **IIS Manager** (inetmgr)
2. Expandixi el servidor en el panell esquerre
3. Feu clic dret sobre **Sites** > **Add Website**

### Configuracio del lloc web

- **Site name**: `web-album-frontend` (o el nom que preferguis)
- **Physical path**: `C:\inetpub\wwwroot\web-album-frontend`
- **Binding type**: `http`
- **IP address**: `All Unassigned` o la IP específica
- **Port**: `80` (o el port que preferguis, ex: 8080)
- **Host name**: Deixar en blanc o especificar (ex: `webalbum.example.com`)

### Habilitar compressió estàtica

1. Selecciona el lloc web creat
2. Feu clic doble sobre **Compression** (en Manage Website)
3. Marca **Enable static content compression**
4. Feu clic sobre **Apply**

## Pas 4: Configurar reescriptura d'URLs (important!)

Per a Single Page Applications (SPA) com aquesta, necessites configurar la reescriptura d'URLs.

### Instal·lar URL Rewrite Module

Si no està instal·lat:
1. Descarrega des de: https://www.iis.net/downloads/microsoft/url-rewrite
2. Instal·la el mòdul

### Crear el fitxer web.config

Crea un fitxer `web.config` a la carpeta principal (`C:\inetpub\wwwroot\web-album-frontend\`):

```xml
<?xml version="1.0" encoding="utf-8"?>
<configuration>
  <system.webServer>
    <rewrite>
      <rules>
        <rule name="SPA Rule" stopProcessing="true">
          <match url=".*" />
          <conditions logicalGrouping="MatchAll">
            <!-- No reescriguis fitxers ni carpetes reals -->
            <add input="{REQUEST_FILENAME}" matchType="IsFile" negate="true" />
            <add input="{REQUEST_FILENAME}" matchType="IsDirectory" negate="true" />
          </conditions>
          <!-- Redirigir totes les sol·licituds a index.html -->
          <action type="Rewrite" url="index.html" />
        </rule>
      </rules>
    </rewrite>
    
    <!-- Configuracio de cache per a fitxers estatics -->
    <staticContent>
      <!-- Assets comprimits (JS, CSS) -->
      <clientCache cacheControlMode="UseMaxAge" cacheControlMaxAge="365.00:00:00" />
    </staticContent>

    <!-- Capçaleres de seguretat (recomanat) -->
    <httpProtocol>
      <customHeaders>
        <add name="X-Content-Type-Options" value="nosniff" />
        <add name="X-Frame-Options" value="SAMEORIGIN" />
        <add name="X-XSS-Protection" value="1; mode=block" />
      </customHeaders>
    </httpProtocol>
  </system.webServer>
</configuration>
```

### Aplicar la configuració

1. Obri IIS Manager
2. Selecciona el lloc web
3. Feu doble clic sobre **URL Rewrite**
4. Verifica que la regla "SPA Rule" està aplicada

## Pas 5: Configurar permisos de carpeta

Assegura't que l'aplicació IIS tè accés a la carpeta:

1. Feu clic dret sobre la carpeta `web-album-frontend` > **Properties** > **Security**
2. Afegeix l'usuari **IUSR** (Identity de IIS) amb permisos de **Lectura i Lectura/Execució**
3. Afegeix l'usuari **IIS_IUSRS** amb els mateixos permisos

## Pas 6: Provar l'aplicació

1. Obri el navegador i accedeix a:
   - `http://localhost:8080` (si usas port 8080)
   - `http://your-server-name` (si usas port 80)
   - `http://your-ip-address` (si accedixes desde otra màquina)

2. Verifica que:
   - Es carrega correctament la pàgina
   - Els fitxers estàtics (CSS, JS) es carreguen
   - La configuració de config.json es carrega correctament

## Pas 7: Configurar config.json per a producció

Edita `C:\inetpub\wwwroot\web-album-frontend\config.json` amb la URL del teu backend:

```json
{
  "apiBaseUrl": "http://your-backend-server:5052"
}
```

## Solucionar problemes comuns

### Error 404 al navegar
- **Causa**: URL Rewrite no està configurat correctament
- **Solucio**: Verifica que `web.config` està a la carpeta correcta i URL Rewrite està instal·lat

### Fitxers estàtics no es carreguen
- **Causa**: Permisos insuficients
- **Solucio**: Verifica permisos de IUSR i IIS_IUSRS

### config.json no es carrega
- **Causa**: Fitxer no existeix o no es troba
- **Solucio**: Verifica que config.json està a la carpeta arrel del lloc web

### CORS errors amb l'API
- **Causa**: El backend no accepta sol·licituds desde el domoni IIS
- **Solucio**: Configura CORS al backend per permetre l'origen de la aplicació web

## Backup i manteniment

1. **Backup regular** de la carpeta `web-album-frontend`
2. **Monitorització** dels logs d'IIS: `C:\inetpub\logs\LogFiles\W3SVC1\`
3. **Actualitzacions**: Quan actualitzis l'aplicació, recompila i reemplaza la carpeta `dist/`

## Scripts de desplegament (opcional)

Per automatitzar el desplegament, pots crear un script PowerShell:

```powershell
# deploy.ps1
param(
    [string]$SourcePath = "C:\MyProjects\web-album-frontend",
    [string]$DeployPath = "C:\inetpub\wwwroot\web-album-frontend"
)

# Compila l'aplicació
cd $SourcePath
npm run build

# Para el lloc web IIS
Stop-WebAppPool -Name "web-album-frontend"

# Copia els fitxers compilats
Copy-Item -Path "$SourcePath\dist\*" -Destination $DeployPath -Recurse -Force

# Copia config.json
Copy-Item -Path "$SourcePath\public\config.json" -Destination $DeployPath -Force

# Inicia el lloc web IIS
Start-WebAppPool -Name "web-album-frontend"

Write-Host "Desplegament completat!"
```

Executa el script:
```powershell
.\deploy.ps1
```

## Informació adicional

- **Documentació IIS**: https://docs.microsoft.com/en-us/iis/
- **URL Rewrite docs**: https://docs.microsoft.com/en-us/iis/extensions/url-rewrite-module/using-url-rewrite-module
- **Vite docs**: https://vitejs.dev/guide/static-deploy.html

- Al index.html, afeir /album davant de src del assets
És adir quedarpa una cosa com:

<script type="module" crossorigin src="/album/assets/index-BqlmrGdG.js"></script>
