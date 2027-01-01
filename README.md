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

## Site público

- `src/app/page.tsx` e `src/app/tratamentos/`: páginas. Preços e nomes vêm da base de dados; se ela falhar,
  usam-se os de `src/data/catalogo.ts`.
- `src/data/provador.ts`: cores, formas e acabamentos que a visitante pode provar. Trocar aqui pelas cores da clínica.
- `src/visual/`: mão 3D (WebGL, sem bibliotecas), sobrancelha e linhas da massagem. Só são descarregadas depois da página.
  A malha da mão gera-se com `ferramentas/mao.py` e `ferramentas/mao-empacotar.py`.
- `src/lib/contactos.ts`: WhatsApp, Instagram e mapa.
- As marcações seguem por WhatsApp. `NEXT_PUBLIC_MARCACAO=agenda` liga a agenda automática.
- `/api/pulso`: lida uma vez por dia (`vercel.json`) para o plano gratuito do Supabase não pôr a base em pausa.

## Por confirmar com a clínica

- Lista de cores de gel, e se faz folha de ouro e olho de gato (e a que preço)
- Se unhas médias e longas são sempre extensão em gel
- Fotografias reais de trabalhos
- Nome legal, NIF e email para a página de privacidade, e registo no Livro de Reclamações eletrónico
