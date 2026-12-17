# Caderno de Aulas

Sistema de gestão para professoras particulares: alunas, aulas, pagamentos e horários em um só lugar.

![Painel com o resumo de cada aluna no mês](docs/painel.png)

*Os prints usam a versão de demonstração. Todas as alunas são fictícias.*

## Por que existe

Dou aulas particulares de inglês e precisava de um lugar só para acompanhar aulas dadas, mensalidades e horários.
Comecei com uma versão que guardava tudo no navegador e uso essa versão nas minhas aulas.
Este projeto é a evolução dela: com banco de dados, login e espaço separado para cada professora.

## Funcionalidades

- **Painel do mês:** aulas dadas, previstas e situação do pagamento de cada aluna
- **Alunas:** plano, mensalidade, interesses, horários fixos e histórico de aulas
- **Pagamentos e financeiro:** pago, pendente ou atrasado, e o recebido nos últimos 6 meses
- **Horários:** a semana inteira em uma tela
- **Ideias de aula:** anotações e links
- **Conta:** login, recuperação de senha, e backup para baixar e importar
- **Modo demonstração:** dados fictícios, sem conexão com o banco

![Tela do financeiro](docs/financeiro.png)

## Tecnologias

| Camada | Uso |
| --- | --- |
| Front-end | React 18, Vite |
| Back-end | Supabase: PostgreSQL, autenticação e API |
| Testes | Vitest e PGlite (PostgreSQL rodando dentro dos testes) |

## Decisões técnicas

- **Cada professora só acessa os próprios dados.** A regra fica no banco, com Row Level Security, e não só na tela.
  As chaves estrangeiras incluem a professora, então não dá para ligar uma aula à aluna de outra pessoa.
- **O histórico financeiro não muda sozinho.** O valor pago é gravado em cada pagamento. Reajustar a mensalidade
  ou inativar uma aluna não altera os meses anteriores.
- **Ou salva tudo, ou nada.** Salvar uma aluna com seus horários e importar um backup são funções transacionais no PostgreSQL.
- **Datas sem erro de fuso.** Ler `AAAA-MM-DD` com `new Date()` fazia o dia 1º cair no mês anterior no Brasil.
- **A demo é isolada.** Ela é gerada em um build próprio, sem o código do Supabase.

## Como rodar

Só a demonstração, sem configurar nada:

```
npm install
npm run dev:demo
```

Sistema completo:

1. Crie um projeto no [Supabase](https://supabase.com) e rode `supabase/migrations/0001_inicial.sql` no SQL Editor.
2. Copie `.env.example` para `.env.local` e preencha a URL e a chave **pública** do projeto.
   A chave `secret`/`service_role` nunca entra no site.
3. Rode `npm run dev`.

| Comando | O que faz |
| --- | --- |
| `npm test` | Testa o isolamento entre contas, os cálculos e a importação |
| `npm run build` | Gera o sistema em `dist` |
| `npm run build:demo` | Gera a demonstração em `dist` |

O Vite está fixado na 8.4.2 porque o Controle de Aplicativo do Windows bloqueou um componente da 8.4.4.

## Status

O front-end, a demonstração e o banco estão prontos e testados localmente.
A próxima etapa é publicar o sistema conectado ao Supabase.

## Autoria

Idealizado e desenvolvido por [Vitória Barros](https://github.com/stxrsye), com apoio de ferramentas de IA.
