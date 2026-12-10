/* Conexión con la base de datos (Supabase).
   Estos dos valores son PÚBLICOS por diseño: la seguridad la dan las reglas
   (Row Level Security) definidas en supabase/schema.sql. Nunca pongas aquí
   la "service_role" ni otras claves secretas. */
window.SUPABASE_CONFIG = {
  url: "https://tisfdbwknfmgtemudnna.supabase.co",
  anonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRpc2ZkYndrbmZtZ3RlbXVkbm5hIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY5MjYwODgsImV4cCI6MjExMjUwMjA4OH0.RIxsflA8UlvD6QP_fLggI87kP81UWRhQqTbpmYC0vq0"
};
