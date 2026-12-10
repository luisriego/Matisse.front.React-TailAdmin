import { describe, it, expect } from "vitest";
import {
  DEFAULT_SYNDIC_SHARED_TOTAL_CENTS,
  parsePtBrCurrencyToCents,
  parseRequiredCurrencyToCents,
  formatReaisFromCents,
  formatCentsToPtBr,
  formatSlipAmount,
  formatIsoDate,
  normalizeUnitToken,
  getFirstNumericValue,
  getNumericBySubstring,
  getFirstStringValue,
  collectUuidCandidates,
  syndicSharedEqualPartsByUnitId,
} from "../utils/slipPresentation";

const UUID_V4 = "550e8400-e29b-41d4-a716-446655440000";

describe("slipPresentation utils", () => {
  describe("parsePtBrCurrencyToCents", () => {
    it("convierte formato pt-BR con miles y coma decimal", () => {
      expect(parsePtBrCurrencyToCents("1.234,56")).toBe(123456);
      expect(parsePtBrCurrencyToCents("250,00")).toBe(25000);
      expect(parsePtBrCurrencyToCents("1234")).toBe(123400);
    });

    it("elimina símbolos y espacios antes de parsear", () => {
      expect(parsePtBrCurrencyToCents("R$ 1.234,56")).toBe(123456);
      expect(parsePtBrCurrencyToCents("  99,90  ")).toBe(9990);
    });

    it("trata los puntos como separadores de miles (quirk de la página)", () => {
      // "1234.56" -> puntos eliminados -> "123456" -> 12345600 cents
      expect(parsePtBrCurrencyToCents("1234.56")).toBe(12345600);
    });

    it("devuelve null para vacío, garbage o sin dígitos", () => {
      expect(parsePtBrCurrencyToCents("")).toBeNull();
      expect(parsePtBrCurrencyToCents("   ")).toBeNull();
      expect(parsePtBrCurrencyToCents("abc")).toBeNull();
      expect(parsePtBrCurrencyToCents("R$")).toBeNull();
    });
  });

  describe("parseRequiredCurrencyToCents", () => {
    it("devuelve centavos cuando el valor es válido", () => {
      expect(parseRequiredCurrencyToCents("250,00", "Taxa Extra")).toBe(25000);
    });

    it("lanza error pt-BR con el label cuando el valor es inválido", () => {
      expect(() => parseRequiredCurrencyToCents("abc", "Taxa Extra")).toThrow(
        'Valor inválido em "Taxa Extra". Use formato como 250,00.',
      );
      expect(() => parseRequiredCurrencyToCents("", "Fundo de Reserva")).toThrow(
        'Valor inválido em "Fundo de Reserva". Use formato como 250,00.',
      );
    });
  });

  describe("formatReaisFromCents", () => {
    it("formatea sin símbolo de moneda", () => {
      expect(formatReaisFromCents(12345)).toBe("123,45");
      expect(formatReaisFromCents(0)).toBe("0,00");
      expect(formatReaisFromCents(123456789)).toBe("1.234.567,89");
    });
  });

  describe("formatCentsToPtBr", () => {
    it("formatea como moneda BRL", () => {
      const out = formatCentsToPtBr(12345);
      expect(out).toContain("R$");
      expect(out).toContain("123,45");
    });

    it("devuelve guion largo para null/undefined/no-finite", () => {
      expect(formatCentsToPtBr(null)).toBe("—");
      expect(formatCentsToPtBr(undefined)).toBe("—");
      expect(formatCentsToPtBr(Number.NaN)).toBe("—");
    });
  });

  describe("formatSlipAmount", () => {
    it("formatea como moneda BRL con fallback de guion largo", () => {
      const out = formatSlipAmount(113327);
      expect(out).toContain("R$");
      expect(out).toContain("1.133,27");
      expect(formatSlipAmount(null)).toBe("—");
      expect(formatSlipAmount(Number.POSITIVE_INFINITY)).toBe("—");
    });
  });

  describe("formatIsoDate", () => {
    it("devuelve guion largo para vacío/null", () => {
      expect(formatIsoDate("")).toBe("—");
      expect(formatIsoDate(null)).toBe("—");
      expect(formatIsoDate(undefined)).toBe("—");
    });

    it("devuelve la cadena cruda cuando la fecha es inválida", () => {
      expect(formatIsoDate("no-es-fecha")).toBe("no-es-fecha");
    });

    it("formatea fechas válidas en pt-BR", () => {
      const out = formatIsoDate("2026-03-15T12:00:00");
      expect(out).toMatch(/\d{2}\/\d{2}\/2026/);
    });
  });

  describe("normalizeUnitToken", () => {
    it("elimina acentos, espacios y caracteres no alfanuméricos", () => {
      expect(normalizeUnitToken("Apto 101")).toBe("apto101");
      expect(normalizeUnitToken("Água")).toBe("agua");
      expect(normalizeUnitToken("Unidade-Bela Vista")).toBe("unidadebelavista");
      expect(normalizeUnitToken("CASA 2")).toBe("casa2");
    });

    it("devuelve cadena vacía para null/undefined/vacío", () => {
      expect(normalizeUnitToken(null)).toBe("");
      expect(normalizeUnitToken(undefined)).toBe("");
      expect(normalizeUnitToken("")).toBe("");
    });
  });

  describe("getFirstNumericValue", () => {
    it("devuelve el primer valor numérico finito entre las keys", () => {
      expect(getFirstNumericValue({ a: 5, b: 3 }, ["b", "a"])).toBe(3);
    });

    it("interpreta strings con Number() plano (sin coma decimal)", () => {
      expect(getFirstNumericValue({ x: "42" }, ["x"])).toBe(42);
      expect(getFirstNumericValue({ x: "1,5" }, ["x"])).toBeNull();
      expect(getFirstNumericValue({ x: "" }, ["x"])).toBeNull();
    });

    it("devuelve null para source indefinido o sin claves", () => {
      expect(getFirstNumericValue(undefined, ["a"])).toBeNull();
      expect(getFirstNumericValue({ a: "abc" }, ["a"])).toBeNull();
      expect(getFirstNumericValue({ a: 1 }, ["b"])).toBeNull();
    });
  });

  describe("getNumericBySubstring", () => {
    it("busca por subcadena en las keys (case-insensitive)", () => {
      expect(getNumericBySubstring({ totalCents: 100, other: 5 }, ["total"])).toBe(100);
      expect(getNumericBySubstring({ gas_cents: "250" }, ["GAS"])).toBe(250);
    });

    it("las substrings tienen prioridad sobre el orden de las keys", () => {
      // "gas" se evalúa primero aunque "totalCents" venga primero en el objeto
      expect(
        getNumericBySubstring({ totalCents: 999, gasCents: 500 }, ["gas", "total"]),
      ).toBe(500);
    });

    it("documenta el quirk: string vacío se convierte en 0", () => {
      expect(getNumericBySubstring({ gasCents: "" }, ["gas"])).toBe(0);
    });

    it("devuelve null cuando no hay coincidencia", () => {
      expect(getNumericBySubstring(undefined, ["x"])).toBeNull();
      expect(getNumericBySubstring({ a: 1 }, ["zzz"])).toBeNull();
      expect(getNumericBySubstring({ a: "abc" }, ["a"])).toBeNull();
    });
  });

  describe("getFirstStringValue", () => {
    it("devuelve el primer string no vacío recortado", () => {
      expect(getFirstStringValue({ a: "", b: "  x " }, ["a", "b"])).toBe("x");
    });

    it("devuelve null para source indefinido o sin strings", () => {
      expect(getFirstStringValue(undefined, ["a"])).toBeNull();
      expect(getFirstStringValue({ a: 5 }, ["a"])).toBeNull();
      expect(getFirstStringValue({ a: "  " }, ["a"])).toBeNull();
    });
  });

  describe("collectUuidCandidates", () => {
    it("recolecta UUIDs bajo claves id/slip", () => {
      const bucket = new Set<string>();
      collectUuidCandidates({ slipId: UUID_V4 }, bucket);
      expect(bucket.has(UUID_V4)).toBe(true);
    });

    it("recolecta UUIDs en strings sueltos y estructuras anidadas", () => {
      const bucket = new Set<string>();
      collectUuidCandidates(UUID_V4, bucket);
      collectUuidCandidates([{ nested: { slip_id: UUID_V4 } }], bucket);
      expect(bucket.size).toBe(1); // mismo UUID: el set deduplica
      expect(bucket.has(UUID_V4)).toBe(true);
    });

    it("ignora cadenas que no son UUID", () => {
      const bucket = new Set<string>();
      collectUuidCandidates({ id: "no-es-uuid", slip: "123" }, bucket);
      expect(bucket.size).toBe(0);
    });

    it("ignora null/undefined", () => {
      const bucket = new Set<string>();
      collectUuidCandidates(null, bucket);
      collectUuidCandidates(undefined, bucket);
      expect(bucket.size).toBe(0);
    });
  });

  describe("syndicSharedEqualPartsByUnitId", () => {
    it("reparte 60000 entre 3 unidades en partes iguales", () => {
      const parts = syndicSharedEqualPartsByUnitId(60000, [
        { id: "u1", unitLabel: "Apto 1" },
        { id: "u2", unitLabel: "Apto 2" },
        { id: "u3", unitLabel: "Apto 3" },
      ]);
      expect(parts).toEqual({ u1: 20000, u2: 20000, u3: 20000 });
    });

    it("asigna el resto a las primeras unidades del orden pt-BR", () => {
      const parts = syndicSharedEqualPartsByUnitId(60001, [
        { id: "u1", unitLabel: "Apto 1" },
        { id: "u2", unitLabel: "Apto 10" },
        { id: "u3", unitLabel: "Apto 2" },
      ]);
      // orden lexicográfico pt-BR: "Apto 1" < "Apto 10" < "Apto 2"
      expect(parts).toEqual({ u1: 20001, u2: 20000, u3: 20000 });
      expect(Object.values(parts).reduce((a, b) => a + b, 0)).toBe(60001);
    });

    it("desempata por id cuando los labels son iguales", () => {
      const parts = syndicSharedEqualPartsByUnitId(100, [
        { id: "b", unitLabel: "Apto 1" },
        { id: "a", unitLabel: "Apto 1" },
      ]);
      expect(parts).toEqual({ a: 50, b: 50 });
    });

    it("devuelve objeto vacío para lista vacía", () => {
      expect(syndicSharedEqualPartsByUnitId(60000, [])).toEqual({});
    });

    it("el total pactuado por defecto es R$ 600", () => {
      expect(DEFAULT_SYNDIC_SHARED_TOTAL_CENTS).toBe(60000);
    });
  });
});