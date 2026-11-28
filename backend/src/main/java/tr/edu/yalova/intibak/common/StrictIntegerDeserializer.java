package tr.edu.yalova.intibak.common;

import tools.jackson.core.JsonParser;
import tools.jackson.core.JsonToken;
import tools.jackson.databind.DeserializationContext;
import tools.jackson.databind.ValueDeserializer;

/**
 * Sadece JSON tam sayısını kabul eder. Jackson varsayılan olarak 2026.5'i 2026'ya keser, "2026" metnini ve 2e3'ü
 * sayıya çevirir; bu alanlarda böyle bir değer sessizce kaydedilmesin diye 400 döner. Kullanım:
 * {@code @JsonDeserialize(using = StrictIntegerDeserializer.class) Integer startYear}. null yine null gelir
 * (zorunluluk @NotNull ile denetlenir).
 */
public class StrictIntegerDeserializer extends ValueDeserializer<Integer> {

    @Override
    public Integer deserialize(JsonParser parser, DeserializationContext context) {
        if (parser.currentToken() != JsonToken.VALUE_NUMBER_INT) {
            return (Integer) context.handleUnexpectedToken(Integer.class, parser);
        }
        return parser.getIntValue();
    }
}
