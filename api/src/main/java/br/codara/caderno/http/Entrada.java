package br.codara.caderno.http;

import static br.codara.caderno.http.ErroApi.campo;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.function.Function;
import java.util.regex.Pattern;

import tools.jackson.databind.JsonNode;

public record Entrada(JsonNode json) {
    private static final Pattern UUID_V4 = Pattern.compile("[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}");
    private static final Pattern MES = Pattern.compile("[0-9]{4}-(0[1-9]|1[0-2])");
    private static final Pattern DATA = Pattern.compile("[0-9]{4}-[0-9]{2}-[0-9]{2}");
    private static final Pattern HORA = Pattern.compile("[0-9]{2}:[0-9]{2}(:[0-9]{2})?");
    private static final BigDecimal VALOR_MAXIMO = new BigDecimal("99999999.99");

    public Entrada {
        if (json == null || !json.isObject()) {
            throw campo("corpo", "use um objeto JSON");
        }
    }

    public String texto(String chave) {
        JsonNode valor = json.path(chave);
        if (!valor.isString()) {
            throw campo(chave, "informe um texto");
        }
        return valor.stringValue();
    }

    public String textoOuVazio(String chave) {
        return json.hasNonNull(chave) ? texto(chave) : "";
    }

    public String opcao(String chave, Set<String> opcoes) {
        String valor = texto(chave);
        if (!opcoes.contains(valor)) {
            throw campo(chave, "opção inválida");
        }
        return valor;
    }

    public int inteiro(String chave, int min, int max) {
        JsonNode valor = json.path(chave);
        if (!valor.isIntegralNumber() || !valor.canConvertToInt()
                || valor.intValue() < min || valor.intValue() > max) {
            throw campo(chave, "informe um inteiro entre " + min + " e " + max);
        }
        return valor.intValue();
    }

    public BigDecimal dinheiro(String chave) {
        JsonNode valor = json.path(chave);
        if (valor.isNumber()) {
            BigDecimal numero = valor.decimalValue();
            if (numero.signum() >= 0 && numero.compareTo(VALOR_MAXIMO) <= 0
                    && numero.stripTrailingZeros().scale() <= 2) {
                return numero.setScale(2, RoundingMode.UNNECESSARY);
            }
        }
        throw campo(chave, "informe um valor de 0 a 99999999,99 com até duas casas");
    }

    public LocalDate data(String chave) {
        String valor = texto(chave);
        if (DATA.matcher(valor).matches()) {
            try {
                LocalDate data = LocalDate.parse(valor);
                if (data.getYear() >= 1000) {
                    return data;
                }
            } catch (DateTimeParseException ignored) {
                // O erro abaixo também cobre datas fora do intervalo.
            }
        }
        throw campo(chave, "informe uma data válida no formato AAAA-MM-DD");
    }

    public LocalTime hora(String chave) {
        String valor = texto(chave);
        if (HORA.matcher(valor).matches()) {
            try {
                return LocalTime.parse(valor).withSecond(0);
            } catch (DateTimeParseException ignored) {
                // O erro abaixo também cobre horas fora do intervalo.
            }
        }
        throw campo(chave, "informe uma hora válida no formato HH:mm");
    }

    public boolean booleanoOuFalso(String chave) {
        JsonNode valor = json.path(chave);
        if (valor.isNull() || valor.isMissingNode()) {
            return false;
        }
        if (!valor.isBoolean()) {
            throw campo(chave, "informe true ou false");
        }
        return valor.booleanValue();
    }

    public <T> List<T> lista(String chave, Function<Entrada, T> converter) {
        JsonNode lista = json.path(chave);
        if (!lista.isArray()) {
            throw campo(chave, "informe uma lista");
        }
        List<T> itens = new ArrayList<>();
        for (JsonNode item : lista) {
            itens.add(converter.apply(new Entrada(item)));
        }
        return itens;
    }

    public static String id(String chave, String valor) {
        if (!UUID_V4.matcher(valor).matches()) {
            throw campo(chave, "informe um UUID válido");
        }
        return valor;
    }

    public static String mes(String valor) {
        if (!MES.matcher(valor).matches()) {
            throw campo("mes", "informe um mês no formato AAAA-MM");
        }
        return valor;
    }
}
