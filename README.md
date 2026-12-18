# Caderno de Aulas

Sistema de gestão para professoras particulares: alunas, aulas, pagamentos e horários em um só lugar.

![Painel com o resumo de cada aluna no mês](docs/painel.webp)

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
- **Flor de cada aluna:** um lírio em ponto cruz que ganha uma pétala a cada aula dada no mês
- **Conta:** login, recuperação de senha, e backup para baixar e importar
- **Modo demonstração:** dados fictícios, sem conexão com o banco

![Tela do financeiro](docs/financeiro.webp)

## Tecnologias

| Camada | Uso |
| --- | --- |
| Front-end | React 18, Vite |
| Back-end | API Spring Boot com MySQL e login por JWT (pasta `api/`) |
| Testes | Vitest e PGlite (PostgreSQL rodando dentro dos testes) |

## Decisões técnicas

- **Cada professora só acessa os próprios dados.** A regra fica na API, que filtra toda consulta pela professora logada, e não só na tela.
  As chaves estrangeiras compostas no MySQL incluem a professora, então não dá para ligar uma aula à aluna de outra pessoa.
- **O histórico financeiro não muda sozinho.** O valor pago é gravado em cada pagamento. Reajustar a mensalidade
  ou inativar uma aluna não altera os meses anteriores.
- **Ou salva tudo, ou nada.** Salvar uma aluna com seus horários e importar um backup são transações da API no MySQL.
- **Datas sem erro de fuso.** Ler `AAAA-MM-DD` com `new Date()` fazia o dia 1º cair no mês anterior no Brasil.
- **A demo é isolada.** Ela é gerada em um build próprio, sem o código da API.

## Como rodar

Só a demonstração, sem configurar nada:

```
npm install
npm run dev:demo
```

Sistema completo (front + API):

1. Sobe a API local seguindo o `api/README.md` (MySQL no Docker e `./mvnw spring-boot:run`). Ela escuta em `127.0.0.1:8081`.
2. Roda `npm install` e `npm run dev`. O Vite repassa `/api` pra API, então não precisa configurar nada no front.
3. Entra com `ana@caderno.test` e a senha `Demo@2026`.

| Comando | O que faz |
| --- | --- |
| `npm test` | Testa o isolamento entre contas, os cálculos e a importação |
| `npm run build` | Gera o sistema em `dist` |
| `npm run build:demo` | Gera a demonstração em `dist` |

O Vite está fixado na 8.4.2 porque o Controle de Aplicativo do Windows bloqueou um componente da 8.4.4.

## Status

O front-end, a demonstração e o banco estão prontos e testados localmente.
A próxima etapa é publicar o sistema conectado à API.

## Autoria

Idealizado e desenvolvido por [Vitória Barros](https://github.com/stxrsye), com apoio de ferramentas de IA.
