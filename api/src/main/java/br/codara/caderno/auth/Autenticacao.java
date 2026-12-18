package br.codara.caderno.auth;

import static br.codara.caderno.http.ErroApi.campo;
import static br.codara.caderno.http.ErroApi.naoAutenticado;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.Base64;
import java.util.Locale;
import java.util.UUID;
import java.util.regex.Pattern;

import br.codara.caderno.http.ErroApi;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

@Service
class Autenticacao {
    private static final Pattern EMAIL = Pattern.compile("^[^\\s@]+@[^\\s@.]+(?:\\.[^\\s@.]+)+$");
    private static final Pattern TOKEN = Pattern.compile("[A-Za-z0-9_-]{43}");
    private final SecureRandom aleatorio = new SecureRandom();
    private final Usuarios usuarios;
    private final Sessoes sessoes;
    private final BCryptPasswordEncoder bcrypt;
    private final JdbcClient jdbc;
    private final TransactionTemplate transacao;
    private final ObjectProvider<EntregaRecuperacao> entrega;
    private final boolean cadastroAberto;
    private final boolean entregaTeste;
    private final String hashFalso;

    Autenticacao(Usuarios usuarios, Sessoes sessoes, BCryptPasswordEncoder bcrypt, JdbcClient jdbc,
            ObjectProvider<EntregaRecuperacao> entrega, Environment ambiente, PlatformTransactionManager gerenciador,
            @Value("${app.signup-enabled}") boolean cadastroAberto) {
        this.usuarios = usuarios;
        this.sessoes = sessoes;
        this.bcrypt = bcrypt;
        this.jdbc = jdbc;
        this.transacao = new TransactionTemplate(gerenciador);
        this.entrega = entrega;
        this.cadastroAberto = cadastroAberto;
        this.entregaTeste = ambiente.acceptsProfiles(Profiles.of("test & !prod"));
        this.hashFalso = bcrypt.encode(UUID.randomUUID().toString());
    }

    Sessoes.Sessao entrar(String email, String senha) {
        var usuario = usuarios.porEmail(emailValido(email));
        int bytes = bytes(senha);
        String candidata = bytes > 72 ? "" : senha;
        boolean confere = bcrypt.matches(candidata, usuario.map(Usuarios.Usuario::senhaHash).orElse(hashFalso));
        if (!confere || usuario.isEmpty() || bytes > 72) {
            throw new ErroApi(401, "invalid_credentials", "E-mail ou senha incorretos.");
        }
        return sessoes.criar(usuario.orElseThrow());
    }

    Sessoes.Sessao cadastrar(String email, String senha) {
        if (!cadastroAberto) {
            throw new ErroApi(403, "signup_disabled", "O cadastro está fechado.");
        }
        email = emailValido(email);
        validarSenha(senha);
        var usuario = new Usuarios.Usuario(UUID.randomUUID().toString(), email, bcrypt.encode(senha));
        try {
            usuarios.inserir(usuario);
        } catch (DuplicateKeyException erro) {
            throw new ErroApi(409, "user_already_exists", "Já existe uma conta com esse e-mail.");
        }
        return sessoes.criar(usuario);
    }

    Sessoes.UsuarioPublico conta(String id) {
        return Sessoes.publico(usuarios.porId(id).orElseThrow(ErroApi::naoAutenticado));
    }

    public void trocarSenha(String id, String nova) {
        atualizarSenha(id, nova, null);
    }

    @Transactional
    public void recuperar(String email) {
        EntregaRecuperacao destino = entregaTeste ? entrega.getIfAvailable() : null;
        if (destino == null) {
            return;
        }
        String normalizado = normalizarEmail(email);
        if (!formatoEmail(normalizado)) {
            return;
        }
        usuarios.porEmail(normalizado).ifPresent(usuario -> {
            usuarios.travar(usuario.id());
            LocalDateTime agora = agora();
            jdbc.sql("DELETE FROM tokens_recuperacao WHERE usuario_id = ? AND expira_em <= ?")
                    .params(usuario.id(), agora).update();

            byte[] bytes = new byte[32];
            aleatorio.nextBytes(bytes);
            String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
            jdbc.sql("INSERT INTO tokens_recuperacao (usuario_id, token_hash, expira_em) VALUES (?, ?, ?)")
                    .params(usuario.id(), hashToken(token), agora.plusHours(1)).update();
            destino.enviar(usuario.email(), token);
        });
    }

    public Sessoes.Sessao redefinir(String token, String nova) {
        if (!TOKEN.matcher(token).matches()) {
            throw naoAutenticado();
        }
        byte[] hash = hashToken(token);
        String id = donaDoToken(hash, agora(), false);
        return sessoes.criar(atualizarSenha(id, nova, hash));
    }

    private Usuarios.Usuario atualizarSenha(String id, String nova, byte[] token) {
        validarSenha(nova);
        String hashNovo = null;
        while (true) {
            var antes = usuarios.porId(id).orElseThrow(ErroApi::naoAutenticado);
            boolean senhaIgual = bcrypt.matches(nova, antes.senhaHash());
            if (!senhaIgual && hashNovo == null) {
                hashNovo = bcrypt.encode(nova);
            }

            String hashPreparado = hashNovo;
            var atual = transacao.execute(status -> {
                var travada = usuarios.porIdComTrava(id);
                LocalDateTime agora = agora();
                if (token != null) {
                    donaDoToken(token, agora, true);
                }
                // Se outra troca chegou primeiro, confere a nova senha com o hash que ficou no banco.
                if (!travada.senhaHash().equals(antes.senhaHash())) {
                    return null;
                }
                if (senhaIgual) {
                    throw new ErroApi(422, "same_password", "Escolha uma senha diferente da atual.");
                }
                usuarios.trocarSenha(id, hashPreparado);
                jdbc.sql("UPDATE tokens_recuperacao SET usado_em = ? WHERE usuario_id = ? AND usado_em IS NULL")
                        .params(agora, id).update();
                return travada;
            });
            if (atual != null) {
                return atual;
            }
        }
    }

    private String donaDoToken(byte[] hash, LocalDateTime agora, boolean travar) {
        String consulta = """
                SELECT usuario_id FROM tokens_recuperacao
                WHERE token_hash = ? AND usado_em IS NULL AND expira_em > ?
                """;
        return jdbc.sql(travar ? consulta + "FOR UPDATE" : consulta)
                .params(hash, agora).query(String.class).optional().orElseThrow(ErroApi::naoAutenticado);
    }

    private static void validarSenha(String senha) {
        int tamanho = bytes(senha);
        if (tamanho < 8 || tamanho > 72) {
            throw new ErroApi(422, "weak_password", "A senha precisa ter entre 8 e 72 bytes.");
        }
    }

    private static int bytes(String senha) {
        return senha.getBytes(StandardCharsets.UTF_8).length;
    }

    private static byte[] hashToken(String token) {
        try {
            return MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.US_ASCII));
        } catch (NoSuchAlgorithmException erro) {
            throw new IllegalStateException(erro);
        }
    }

    private static LocalDateTime agora() {
        return LocalDateTime.now(ZoneOffset.UTC);
    }

    private static String normalizarEmail(String email) {
        return email.strip().toLowerCase(Locale.ROOT);
    }

    private static boolean formatoEmail(String email) {
        return email.length() <= 254 && EMAIL.matcher(email).matches();
    }

    private static String emailValido(String email) {
        String normalizado = normalizarEmail(email);
        if (!formatoEmail(normalizado)) {
            throw campo("email", "informe um e-mail válido");
        }
        return normalizado;
    }
}
