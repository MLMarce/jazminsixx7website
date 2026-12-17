# Guía de Infraestructura Supabase + Cloudinary

Esta carpeta contiene toda la base de datos, políticas RLS, triggers, datos iniciales opcionales y Edge Functions necesarias para la aplicación.

## 1. Crear el proyecto en Supabase

1. Ingresá a [https://supabase.com/dashboard](https://supabase.com/dashboard) y creá un nuevo proyecto.
2. Guardá la contraseña de la base de datos y copiá desde **Project Settings -> API**:
   - `Project URL` (`NEXT_PUBLIC_SUPABASE_URL`)
   - `anon public` key (`NEXT_PUBLIC_SUPABASE_ANON_KEY`)
   - `Project Reference ID` (para vincular la CLI).
3. En **Authentication -> Providers -> Email**, desactivá **Allow new users to sign up** para impedir registros públicos (la app es de cuenta única).

## 2. Instalar y autenticar Supabase CLI

En Windows (PowerShell o npm):

```bash
npm install -g supabase
supabase login
```

Verificá la instalación:

```bash
supabase --version
```

## 3. Vincular el proyecto local con Supabase

Desde la raíz del repositorio:

```bash
supabase link --project-ref <TU_PROJECT_REF>
```

## 4. Ejecutar las migraciones

Las migraciones están en `supabase/migrations/` en orden cronológico:
1. `202612170001_initial_schema.sql` (tablas principales y cola de limpieza)
2. `202612170002_rls_policies.sql` (Row Level Security público y propietario)
3. `202612170003_storage_and_helpers.sql` (triggers `updated_at`, perfil único, settings por defecto)
4. `202612170004_indexes_and_constraints.sql` (restricciones e índices)

Ejecutalas con:

```bash
supabase db push
```

*(Opcional)* Si querés cargar los datos de demostración iniciales, ejecutá el contenido de `supabase/seed.sql` desde el **SQL Editor** de Supabase o mediante `psql`.

## 5. Crear el usuario propietario

1. En el Dashboard de Supabase, andá a **Authentication -> Users -> Add user -> Create new user**.
2. Ingresá el email y la contraseña de la modelo y marcá **Auto Confirm User**.
3. Copiá el **User UID** (`UUID`) generado.

## 6. Vincular el usuario propietario con el perfil

Si ejecutaste `seed.sql`, vinculá el perfil existente con el UID del usuario en el **SQL Editor**:

```sql
UPDATE public.profiles
SET user_id = '<USER_UID_COPIADO>'
WHERE slug = 'jazmin-sixx';
```

Si NO ejecutaste `seed.sql`, creá el perfil único inicial directamente:

```sql
INSERT INTO public.profiles (user_id, name, description, slug, is_active)
VALUES (
  '<USER_UID_COPIADO>',
  'Jazmin Sixx',
  'Modelo & creadora digital.',
  'jazmin-sixx',
  true
);
```

## 7. Configurar los secretos de Cloudinary en Supabase

Nunca coloques `CLOUDINARY_API_SECRET` en el frontend ni en `.env.local`. Configuralos como secretos de Edge Functions:

```bash
supabase secrets set \
  CLOUDINARY_CLOUD_NAME=<tu_cloud_name> \
  CLOUDINARY_API_KEY=<tu_api_key> \
  CLOUDINARY_API_SECRET=<tu_api_secret>
```

Verificá los secretos cargados:

```bash
supabase secrets list
```

## 8. Desplegar las Edge Functions

Las tres funciones (`cloudinary-upload`, `cloudinary-delete` y `cloudinary-delete-batch`) son autocontenidas en su archivo `index.ts` (sin dependencias a `_shared`), por lo que podés desplegarlas tanto por CLI como pegando el contenido de cada `index.ts` directamente desde el **Dashboard de Supabase -> Edge Functions** (manteniendo **Verify JWT with legacy/current secret** activado).

Despliegue por CLI (manteniendo verificación JWT habilitada en `supabase/config.toml`):

```bash
supabase functions deploy cloudinary-upload
supabase functions deploy cloudinary-delete
supabase functions deploy cloudinary-delete-batch
```

O todas juntas:

```bash
supabase functions deploy
```

## 9. Comprobar las políticas RLS

En el **SQL Editor** de Supabase podés verificar rápidamente:

```sql
-- Verificar que RLS está activo en todas las tablas
SELECT tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;
```

Comprobaciones recomendadas:
- Una petición `anon` a `profiles`, `services`, `service_variants`, `gallery`, `social_links`, `payment_methods`, `payment_method_images` solo retorna filas activas.
- Una petición `anon` de `INSERT/UPDATE/DELETE` falla con error de permisos RLS (`42501`).
- Un usuario autenticado que NO sea el `user_id` del perfil no puede editar ni invocar las Edge Functions de Cloudinary (devuelve `403`).

## 10. Verificar la integración con el frontend

1. Creá `.env.local` en la raíz del proyecto a partir de `.env.example`:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://<tu-project-ref>.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=<tu-anon-key>
   ```
2. Ejecutá `npm run dev` y abrí `http://localhost:3000`.
3. Ingresá a `http://localhost:3000/admin/login/` con el email y contraseña creados en el paso 5.
4. Probá editar el perfil, subir una foto de avatar y una foto a la galería para confirmar que `cloudinary-upload` y `cloudinary-delete` operan correctamente.
