# Carsill Clinic

Site com agendamento online da Carsill Clinic (estética, Portugal). Primeira etapa de um sistema
que vai incluir lembretes por WhatsApp, mini-CRM e agente de IA. Preparado para várias clínicas
(`clinic_id` em todas as tabelas).

## Cartão de cliente

Ver [docs/cartao-de-cliente.md](docs/cartao-de-cliente.md): como a equipa usa, as regras, a segurança e como publicar.

## Correr localmente

```bash
npm install
cp .env.example .env.local   # opcional: sem Supabase corre em modo demonstração
npm run dev
```

## Base de dados (Supabase)

- `supabase/migrations/0001_agenda.sql`: tabelas, regras de segurança (RLS) e as funções
  `available_slots` (horários livres) e `book_appointment` (marcação).
- `supabase/seed.sql`: clínica, serviços e horário. Gerado a partir de `src/data/catalogo.ts`:
  `npx tsx scripts/gerar-seed.ts > supabase/seed.sql`

## Por confirmar com a clínica

- Duração de cada serviço (estimativas em `src/data/catalogo.ts`)
- Horário semanal (provisório: seg. a sáb., 10h às 19h)
- Morada, WhatsApp e Instagram (em `src/app/page.tsx`)
