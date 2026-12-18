package br.codara.caderno.http;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.concurrent.Semaphore;
import java.util.concurrent.TimeUnit;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ReadListener;
import jakarta.servlet.ServletException;
import jakarta.servlet.ServletInputStream;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletRequestWrapper;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.web.filter.OncePerRequestFilter;
import tools.jackson.databind.json.JsonMapper;

public class LimiteCorpo extends OncePerRequestFilter {
    private static final int LIMITE_NORMAL = 64 * 1024;
    private static final int LIMITE_BACKUP = 10_000_000;
    private final Semaphore importacoes = new Semaphore(1, true);
    private final JsonMapper json;

    public LimiteCorpo(JsonMapper json) {
        this.json = json;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest requisicao, HttpServletResponse resposta, FilterChain cadeia)
            throws ServletException, IOException {
        boolean backup = "POST".equals(requisicao.getMethod()) && "/api/backup/importar".equals(requisicao.getServletPath());
        int limite = backup ? LIMITE_BACKUP : LIMITE_NORMAL;
        long tamanho = requisicao.getContentLengthLong();
        if (tamanho > limite) {
            rejeitar(resposta, backup);
            return;
        }

        // A fila fica antes da leitura do corpo, inclusive quando o tamanho vem no cabeçalho.
        if (backup && !reservarImportacao()) {
            resposta.setHeader("Retry-After", "5");
            new ErroApi(503, "importacao_em_andamento", "Tem outro backup entrando. Tente de novo em instantes.")
                    .escrever(resposta, json);
            return;
        }
        try {
            if (tamanho < 0) {
                byte[] corpo = requisicao.getInputStream().readNBytes(limite + 1);
                if (corpo.length > limite) {
                    rejeitar(resposta, backup);
                    return;
                }
                requisicao = comCorpo(requisicao, corpo);
            }
            cadeia.doFilter(requisicao, resposta);
        } finally {
            if (backup) {
                importacoes.release();
            }
        }
    }

    private boolean reservarImportacao() throws ServletException {
        try {
            return importacoes.tryAcquire(5, TimeUnit.SECONDS);
        } catch (InterruptedException erro) {
            Thread.currentThread().interrupt();
            throw new ServletException(erro);
        }
    }

    private void rejeitar(HttpServletResponse resposta, boolean backup) throws IOException {
        String limite = backup ? "10 MB" : "64 KB";
        new ErroApi(413, "corpo_muito_grande", "O corpo da requisição passa de " + limite + ".")
                .escrever(resposta, json);
    }

    private HttpServletRequestWrapper comCorpo(HttpServletRequest requisicao, byte[] corpo) {
        var bytes = new ByteArrayInputStream(corpo);
        var stream = new ServletInputStream() {
            @Override
            public boolean isFinished() {
                return bytes.available() == 0;
            }

            @Override
            public boolean isReady() {
                return true;
            }

            @Override
            public void setReadListener(ReadListener listener) {
                throw new UnsupportedOperationException();
            }

            @Override
            public int read() {
                return bytes.read();
            }

            @Override
            public int read(byte[] destino, int inicio, int tamanho) {
                return bytes.read(destino, inicio, tamanho);
            }
        };

        return new HttpServletRequestWrapper(requisicao) {
            @Override
            public ServletInputStream getInputStream() {
                return stream;
            }
        };
    }
}
