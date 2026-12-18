# API do Caderno de Aulas

Pra rodar localmente, precisa de Java 25 e MySQL 8.4. Com o Docker aberto, sobe um banco local e roda a API a partir desta pasta.

```sh
docker run --rm --name caderno-mysql -p 127.0.0.1:3306:3306 \
  -e MYSQL_ROOT_PASSWORD=root-local -e MYSQL_DATABASE=caderno \
  -e MYSQL_USER=caderno -e MYSQL_PASSWORD=caderno -d mysql:8.4
docker logs -f caderno-mysql
```

Quando o MySQL estiver aceitando conexões, sai dos logs com Ctrl+C e roda:

```sh
export SPRING_DATASOURCE_PASSWORD=caderno
export JWT_SECRET="$(openssl rand -hex 32)"
./mvnw spring-boot:run
curl http://127.0.0.1:8081/api/saude
```

O Flyway cria as tabelas e carrega quatro contas fictícias. Dá pra entrar com `ana@caderno.test`, `bia@caderno.test`, `carla@caderno.test` ou `vazia@caderno.test`. A senha das quatro é `Demo@2026`. O banco `caderno` precisa existir antes da primeira subida.

```sh
./mvnw -B verify
```

Se o script estiver sem permissão no Linux, roda `chmod +x mvnw`.

O verify usa Docker e sobe um MySQL 8.4 separado pra testar. No PowerShell, usa `.\mvnw.cmd` no lugar de `./mvnw`.

## Configuração

- Banco pelo ambiente com `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME` e `SPRING_DATASOURCE_PASSWORD`. Por padrão usa `127.0.0.1:3306/caderno`, com usuária `caderno`. Define a senha no ambiente. Se mudar a URL, mantém `connectionTimeZone=UTC&forceConnectionTimeZoneToSession=true`.
- A API escuta em `127.0.0.1:8081`. Pra mudar, usa `SERVER_ADDRESS` e `SERVER_PORT`.
- Define `JWT_SECRET` com pelo menos 32 bytes em todo ambiente. Em produção, também define `SPRING_PROFILES_ACTIVE=prod`. O cadastro fica aberto e dá pra fechar com `APP_SIGNUP_ENABLED=false`.
- Em produção, o Flyway também carrega os dados fictícios. O pedido de recuperação responde 202 e o envio do link fica pra quando tiver e-mail configurado.
- A API aceita até 64 KB por requisição e até 10 MB no backup. Se uma importação demorar pra liberar a vez, tenta de novo depois do 503.
- Na placa, usa `JAVA_TOOL_OPTIONS="-Xmx384m -XX:+UseSerialGC"` como ponto de partida.
