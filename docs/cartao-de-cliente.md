# Cartão de cliente Carsill (fase 1)

Um cartão de selos no telemóvel da cliente, sem app para instalar e sem custos mensais.

## O que existe

| Endereço | Para quem | O que faz |
| --- | --- | --- |
| `/aderir` | Cliente (QR do balcão) | Cria o cartão: nome, telemóvel, email, data de nascimento e consentimento para mensagens. |
| `/cartao/<link secreto>` | Cliente | O cartão: selos x/15, prémios, QR pessoal que muda a cada minuto e "Traga uma amiga". Pode ser guardado no ecrã principal. |
| `/equipa` | Equipa (com login) | Lê o QR, dá selos, entrega prémios, anula o último movimento (até 10 min) e confirma indicações. |
| `/painel` → **Cartão** | Dona | Quem voltou e quem sumiu, ticket médio, tratamentos mais feitos, prémios por entregar, aniversários e exportação CSV. |
| `/painel` → **Regras do cartão** | Dona | Todas as regras, os prémios, os textos das mensagens e os dados legais. |
| `/painel` → **Para contactar** | Equipa | Lista do dia com mensagens prontas no WhatsApp (só clientes com consentimento). |
| `/painel` → ficha da cliente | Dona | Selos e movimentos da cliente, e o botão para apagar todos os dados dela (RGPD). |
| `/regras-cartao`, `/privacidade` | Todos | Regras do programa e política de privacidade. |
| `/balcao` | Dona | Cartaz A5 com o QR de adesão, para imprimir. |

## Como a equipa usa (no telemóvel)

1. Abrir `carsill.vercel.app/equipa` e entrar com o email e a palavra-passe do painel. Dica: guarde no ecrã principal.
2. **Ler QR do cartão**: a cliente mostra o cartão no telemóvel dela e a câmara lê o código. Se a câmara falhar, procure pelo nome ou telemóvel.
3. **Dar selos (visita paga)**: marque os tratamentos feitos. O preço vem da lista do site e pode ser corrigido (por exemplo, com desconto). O ecrã mostra quantos selos vai dar antes de confirmar. Acima de 10 selos pede uma segunda confirmação.
   - Se a cliente tiver uma marcação hoje na agenda do painel, essa marcação fica concluída com o mesmo valor. Não precisa de a fechar outra vez.
4. **Entregar prémio**: aparece quando a cliente tem 15 selos. Escolha o prémio e são gastos 15 selos, primeiro os mais antigos.
5. **Enganou-se?** O botão vermelho "Anular" fica disponível durante 10 minutos, só para o último movimento.
6. **Traga uma amiga**: na ficha de quem indicou aparece "Amigas que indicou". O botão "Confirmar" só funciona depois da primeira visita paga da amiga.
7. **Cliente antiga que pede o cartão no balcão**: procure-a pelo nome e carregue em "Ativar cartão e enviar por WhatsApp". Por segurança, o site nunca mostra um cartão que já existe a quem só sabe o número de telemóvel.
8. **Perdeu o link?** Procure a cliente e carregue em "Enviar o link do cartão por WhatsApp".

## Regras (todas editáveis em Painel → Regras do cartão)

- 1 selo por cada 10 € pagos, arredondado para baixo, com um mínimo de 1 selo por visita paga. Vários tratamentos na mesma visita somam-se antes de arredondar: 35 € + 15 € = 5 selos.
- 1 selo de boas-vindas ao aderir. Aos 15 selos a cliente ganha 1 prémio.
- Traga uma amiga: quem indica ganha 2 selos depois da primeira visita paga da amiga. A amiga começa com o selo de boas-vindas. Se quiser dar-lhe mais, mude "Selos extra para a amiga".
- No mês de aniversário (fuso de Lisboa), os selos das visitas contam a dobrar. Os selos de boas-vindas e de indicação não dobram.
- Cada selo vale 12 meses a contar da data em que foi ganho.
- Mudar uma regra só afeta os movimentos seguintes. Os selos já dados não mudam.

## Segurança e dados

- A cliente só vê o próprio cartão, através do link secreto. O cartão mostra o primeiro nome e os selos, nunca o telemóvel nem o email.
- O QR do cartão é assinado no servidor e expira ao fim de 1 minuto, por isso uma fotografia antiga não serve.
- A equipa só lê e grava dados da própria clínica. Os selos só se dão através de funções da base de dados que aplicam as regras e registam quem fez cada movimento.
- Guarda-se nome, telemóvel, email, data de nascimento e movimentos de selos. Nada sobre saúde nem localização. A base de dados está na Irlanda (UE).

## Antes de usar com clientes reais

1. Preencher o nome legal, o NIF e o email em Painel → Regras do cartão. Até lá, a privacidade e as regras mostram "[… por preencher]".
2. Criar contas no painel para quem vai usar o `/equipa`.
3. Imprimir o cartaz: abrir `/balcao`, imprimir em A5 ou guardar em PDF. O PDF já gerado está nos ficheiros do projeto.
4. Recomendado: plano Supabase Pro, para ter cópias de segurança diárias. O plano gratuito não tem cópias de segurança.

## Para quem programa

```bash
npm install
npx supabase start             # base de dados local (precisa de Docker)
psql postgresql://postgres:postgres@127.0.0.1:54322/postgres -f supabase/demo.sql   # clínica fictícia carsill-demo
npm run dev                    # com .env.local (ver abaixo)
npm test                       # testes do QR assinado
npm run test:regras            # testes das regras de selos (base local)
npm run cartaz                 # gera cartaz-balcao-a5.pdf a partir de /balcao
```

`.env.local` para desenvolvimento:

```
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=<chave publishable do "supabase start">
NEXT_PUBLIC_CLINIC_SLUG=carsill-demo
NEXT_PUBLIC_SITE_URL=http://localhost:3000
CARTAO_QR_SEGREDO=<texto aleatório com 32+ caracteres>
```

- Base de dados: `supabase/migrations/0006_cartao.sql` (só acrescenta: não muda nada do que já existia). Testes: `supabase/tests/cartao.sql`.
- Variáveis na Vercel: `CARTAO_QR_SEGREDO` (obrigatória, secreta, diferente para pré-visualização e produção) e `NEXT_PUBLIC_SITE_URL`.

## Como publicar

1. **Pré-visualização** (já feita): o ramo `cartao-fidelidade` publica numa pré-visualização da Vercel ligada à clínica fictícia `carsill-demo`. Pode experimentar à vontade.
2. **Site principal**: só depois de dizer "pode publicar". Os passos são juntar o ramo ao `main`, definir `CARTAO_QR_SEGREDO` para produção na Vercel e publicar. As tabelas do cartão já estão na base de dados. A clínica real começa com 0 cartões e as regras por omissão.
