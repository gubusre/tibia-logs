# Tibia Logs

Web de análisis de cazas, ranking de habilidad y ranking de exp. No depende de Claude.

- `web/`: la página. La publica GitHub Pages en cada cambio (`.github/workflows/web.yml`).
- `web/config.js`: dirección y clave pública de Supabase. `web/nube.js`: base de datos y cuentas.
- `sql/esquema.sql`: la tabla y las reglas de qué es público y qué es privado.
- `programa/subir.py`: descarga diaria de exp (`.github/workflows/exp.yml`). `semilla/`: historial de partida.

## Puesta en marcha

1. Proyecto en Supabase y ejecutar `sql/esquema.sql`.
2. Poner la dirección y la clave pública en `web/config.js`.
3. Secreto del repositorio: `SUPABASE_SECRET` (la clave secreta). La dirección va en `.github/workflows/exp.yml`.
4. Discord: crear una aplicación, poner `https://<proyecto>.supabase.co/auth/v1/callback` en OAuth2 > Redirects
   y copiar su Client ID y Client Secret en Supabase > Authentication > Providers > Discord.
   En Authentication > URL Configuration, poner la dirección de la web.
5. Repositorio público, Settings > Pages > Source: GitHub Actions.
6. El dueño entra una vez con Discord y se le añade: `insert into duenos select id from auth.users where email = '…';`
7. Ajustes > Restaurar: cargar la copia de los datos.
8. Actions > Exp diaria > Run workflow.

`web/supabase.js` es supabase-js 2.121.0 (MIT).
