# Configuració i execució del web-album-frontend

## Descripció del projecte

**web-album-frontend** és una aplicació web moderna per a la visualització i gestió d'àlbums de fotos amb autenticació i control d'accés. Permet als usuaris visualitzar galeries d'imatges de forma segura amb login integrat.

### Funcionalitats principals

- **Autenticació d'usuaris**: Sistema de login segur per accedir a les galeries
- **Visualitzador de galeria**: Navegació per galeries d'imatges amb interfície intuïtiva
- **Carousel/Slideshow**: Visualització automàtica d'imatges en mode presentació
- **Gestió de usuaris**: Panel administratiu per gestionar els usuaris del sistema (accés restringit a administradors)
- **Imatges segures**: Soport per a imatges protegides amb control d'accés bassat en rols

### Arquitectura

L'aplicació està dividida en:

- **Frontend (React + TypeScript)**: Interfície d'usuari interactiva amb components reutilitzables
- **Backend API**: Servidor que gestiona autenticació, galeries i permisos
- **Configuració dinàmica**: La URL del servidor backend es pot canviar sense recompilar

## Requisits previs

- **Node.js**: Versió 18 o superior
- **npm**: Versió 8 o superior (inclòs amb Node.js)

## Instal·lació

### 1. Clonar el repositori
```bash
git clone https://github.com/your-username/web-album-frontend.git
cd web-album-frontend
```

### 2. Instal·lar les dependències
```bash
npm install
```

## Desenvolupament

Per executar l'aplicació en mode de desenvolupament amb hot reload:

```bash
npm run dev
```

L'aplicació estarà disponible a `http://localhost:5173` (o el port que indica la consola).

## Producció

### Compilar l'aplicació

```bash
npm run build
```

Això crearà una carpeta `dist/` amb els fitxers optimitzats per a producció.

### Visualitzar la compilació

Per previsualitzar el build de producció localment:

```bash
npm run preview
```

## Linting

Per verificar el codi amb ESLint:

```bash
npm run lint
```

## Configuració de la URL del Backend

La URL base del backend es pot canviar sense necessitat de recompilar l'aplicació.

### Com cambiar-la:

1. Obri el fitxer `public/config.json`
2. Modifica el valor de `apiBaseUrl` amb la URL del teu servidor backend

**Exemple:**

```json
{
  "apiBaseUrl": "http://localhost:5052"
}
```

### URLs possibles:

- **Localhost**: `http://localhost:5052`
- **Remote**: `http://el_meu_servidor.com/web-album-backend`

### Com es carrega:

- L'aplicació carrega `public/config.json` en el moment que s'inicia
- Si el fitxer no es pot carregar, s'utilitza `http://localhost:5052` per defecte
- Els canvis a `config.json` es veuen immediatament (es recomana recarregar la pàgina)

### Consell:

Després de canviar `config.json`, recarga la pàgina del navegador (Ctrl+F5 o Cmd+Shift+R) per assegurar-te que es carrega la nova configuració.

## Stack tecnològic

- **React 19**: Library de frontend
- **TypeScript**: Tipatge estàtic per JavaScript
- **Vite**: Bundler ultra-ràpid
- **Lucide React**: Iconografia

## Estructura del projecte

```
web-album-frontend/
├── src/
│   ├── components/       # Components React (Gallery, Login, etc.)
│   ├── services/         # Serveis API
│   ├── App.tsx           # Component principal
│   └── main.tsx          # Punt d'entrada
├── public/
│   ├── config.json       # Configuració de la URL del backend
│   └── web.config        # Configuració per IIS
├── dist/                 # Build de producció (generat)
└── package.json          # Dependències del projecte
```

## Desplegament en IIS

Per a instruccions de desplegament en IIS (Windows), consulteu [DEPLOY_IIS.md](./DEPLOY_IIS.md).
