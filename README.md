# Jazmin Sixx — Landing Exclusiva & Panel Administrativo

Aplicación web full-stack para una única modelo, compuesta por una **landing page pública** en `/` y un **panel administrativo privado** en `/admin/`.

## Arquitectura

- **Frontend estático (Netlify)**: Next.js (App Router) + React + TypeScript + Tailwind CSS + Lucide React, configurado con `output: "export"`, `trailingSlash: true` y `images: { unoptimized: true }`. Genera únicamente archivos estáticos en `out/` sin Netlify Functions, SSR, Server Actions ni API Routes.
- **Backend y persistencia (Supabase)**: PostgreSQL con Row Level Security (RLS), Supabase Auth (cuenta propietaria única sin registro público) y Supabase Edge Functions (Deno + TypeScript).
- **Imágenes (Cloudinary)**: Almacenamiento y entrega optimizada vía Cloudinary CDN (`f_auto`, `q_auto`), con subidas directas firmadas (`cloudinary-upload`) y borrados seguros verificados en servidor (`cloudinary-delete`, `cloudinary-delete-batch`).

## Variables de entorno

### Frontend (`.env.local` / Netlify)

Copiá `.env.example` a `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

> Nunca expongas `SUPABASE_SERVICE_ROLE_KEY` ni `CLOUDINARY_API_SECRET` en el frontend.

### Secretos en Supabase Edge Functions

Configuralos mediante Supabase CLI (ver guía completa en [`supabase/README.md`](./supabase/README.md)):

```env
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

## Estructura principal

```text
├── src/
│   ├── app/
│   │   ├── page.tsx                  # Landing pública (/)
│   │   └── admin/
│   │       ├── page.tsx              # Dashboard (/admin/)
│   │       ├── login/page.tsx        # Inicio de sesión y recuperación
│   │       ├── profile/page.tsx      # Mi perfil y avatar
│   │       ├── services/page.tsx     # Servicios y variantes
│   │       ├── gallery/page.tsx      # Galería fotográfica
│   │       ├── social/page.tsx       # Redes sociales y contacto
│   │       ├── payments/page.tsx     # PayPal, Mercado Pago y Crypto + QR
│   │       └── settings/page.tsx     # Configuración visual
│   ├── components/
│   ├── contexts/
│   ├── hooks/
│   ├── lib/
│   └── types/
├── supabase/
│   ├── config.toml
│   ├── migrations/
│   ├── functions/
│   ├── seed.sql
│   └── README.md
├── netlify.toml
└── next.config.ts
```

## Desarrollo local y build estático

```bash
npm install
npm run dev
```

Para generar la exportación estática lista para Netlify:

```bash
npm run build
```

La salida estática completa queda en la carpeta `out/`.

## Despliegue en Netlify

El archivo `netlify.toml` ya define:
- **Build command**: `npm run build`
- **Publish directory**: `out`

Solo configurá `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` en **Site configuration -> Environment variables** de Netlify.
