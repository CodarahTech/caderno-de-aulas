CREATE TABLE usuarios (
  id          CHAR(36) CHARACTER SET ascii COLLATE ascii_bin     NOT NULL,
  email       VARCHAR(254) COLLATE utf8mb4_0900_as_cs NOT NULL,
  senha_hash  VARCHAR(100) NOT NULL,
  criado_em   DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_usuarios_email (email)           
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE alunas (
  id               CHAR(36) CHARACTER SET ascii COLLATE ascii_bin      NOT NULL,
  professora_id    CHAR(36) CHARACTER SET ascii COLLATE ascii_bin      NOT NULL,
  nome             VARCHAR(120)  NOT NULL,
  plano            VARCHAR(8) COLLATE utf8mb4_0900_bin NOT NULL,
  valor            DECIMAL(10,2) NOT NULL DEFAULT 0,
  dia_vencimento   TINYINT UNSIGNED NOT NULL DEFAULT 5,
  inicio           DATE          NULL,
  aulas_anteriores INT           NOT NULL DEFAULT 0,
  interesses       LONGTEXT          NOT NULL DEFAULT (''),
  status           VARCHAR(8) COLLATE utf8mb4_0900_bin NOT NULL DEFAULT 'Ativa',
  criada_em        DATETIME(3)   NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_alunas_id_prof (id, professora_id),
  KEY ix_alunas_prof (professora_id, criada_em, id),
  CONSTRAINT fk_alunas_prof FOREIGN KEY (professora_id) REFERENCES usuarios (id) ON DELETE CASCADE,
  CONSTRAINT ck_alunas_nome  CHECK (CHAR_LENGTH(TRIM(nome)) BETWEEN 1 AND 120),
  CONSTRAINT ck_alunas_valor CHECK (valor >= 0),
  CONSTRAINT ck_alunas_dia CHECK (dia_vencimento BETWEEN 1 AND 31),
  CONSTRAINT ck_alunas_aulas CHECK (aulas_anteriores >= 0),
  CONSTRAINT ck_alunas_plano CHECK (plano IN ('Light', 'Standard', 'Fluency')),
  CONSTRAINT ck_alunas_status CHECK (status IN ('Ativa', 'Inativa'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- FK composta (aluna_id, professora_id): impossível ligar linha à aluna de outra professora.
CREATE TABLE horarios (
  id             CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  aluna_id       CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  professora_id  CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  dia            VARCHAR(8) COLLATE utf8mb4_0900_bin NOT NULL,
  hora           TIME     NOT NULL,
  PRIMARY KEY (id),
  KEY ix_horarios_aluna (aluna_id, professora_id),
  KEY ix_horarios_prof (professora_id),
  CONSTRAINT ck_horarios_dia CHECK (dia IN ('Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom')),
  CONSTRAINT ck_horarios_hora CHECK (hora BETWEEN '00:00:00' AND '23:59:59'),
  CONSTRAINT fk_horarios_aluna FOREIGN KEY (aluna_id, professora_id)
    REFERENCES alunas (id, professora_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE aulas (
  id             CHAR(36) CHARACTER SET ascii COLLATE ascii_bin    NOT NULL,
  aluna_id       CHAR(36) CHARACTER SET ascii COLLATE ascii_bin    NOT NULL,
  professora_id  CHAR(36) CHARACTER SET ascii COLLATE ascii_bin    NOT NULL,
  data           DATE        NOT NULL,
  observacao     LONGTEXT        NOT NULL DEFAULT (''),
  criada_em      DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY ix_aulas_prof_data (professora_id, data DESC),
  KEY ix_aulas_aluna (aluna_id, professora_id),
  CONSTRAINT fk_aulas_aluna FOREIGN KEY (aluna_id, professora_id)
    REFERENCES alunas (id, professora_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Existir a linha = "pago". O valor fica gravado (reajuste não muda o histórico).
CREATE TABLE pagamentos (
  aluna_id       CHAR(36) CHARACTER SET ascii COLLATE ascii_bin      NOT NULL,
  professora_id  CHAR(36) CHARACTER SET ascii COLLATE ascii_bin      NOT NULL,
  mes            CHAR(7)       NOT NULL,
  pago_em        DATE          NOT NULL,
  valor          DECIMAL(10,2) NOT NULL,
  PRIMARY KEY (aluna_id, mes),
  KEY ix_pagamentos_prof_mes (professora_id, mes),
  CONSTRAINT fk_pagamentos_aluna FOREIGN KEY (aluna_id, professora_id)
    REFERENCES alunas (id, professora_id) ON DELETE CASCADE,
  CONSTRAINT ck_pagamentos_mes   CHECK (mes REGEXP '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  CONSTRAINT ck_pagamentos_valor CHECK (valor >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE ideias (
  id             CHAR(36) CHARACTER SET ascii COLLATE ascii_bin  NOT NULL,
  professora_id  CHAR(36) CHARACTER SET ascii COLLATE ascii_bin  NOT NULL,
  titulo         LONGTEXT      NOT NULL DEFAULT (''),
  texto          LONGTEXT      NOT NULL DEFAULT (''),
  link           LONGTEXT      NOT NULL DEFAULT (''),
  criada_em      DATE      NOT NULL DEFAULT (CURRENT_DATE),
  PRIMARY KEY (id),
  KEY ix_ideias_prof (professora_id, criada_em, id),
  CONSTRAINT fk_ideias_prof FOREIGN KEY (professora_id) REFERENCES usuarios (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
