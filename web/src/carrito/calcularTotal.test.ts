import { describe, expect, it } from "vitest";
import { calcularTotal } from "./calcularTotal";

describe("calcularTotal", () => {
  it("devuelve cero para un carrito vacío", () => {
    expect(calcularTotal([])).toBe(0);
  });

  it("aplica el descuento y redondea el total a dos decimales", () => {
    const items = [{ precio: 19.99, cantidad: 3, descuento: 0.2 }];
    expect(calcularTotal(items)).toBe(47.98);
  });

  it.each([undefined, 0])("mantiene el precio cuando el descuento es %s", (descuento) => {
    expect(calcularTotal([{ precio: 12.5, cantidad: 2, descuento }])).toBe(25);
  });

  it("devuelve cero cuando el descuento es del cien por ciento", () => {
    expect(calcularTotal([{ precio: 12.5, cantidad: 2, descuento: 1 }])).toBe(0);
  });

  it("redondea correctamente una suma que queda en medio centavo", () => {
    expect(calcularTotal([{ precio: 0.335, cantidad: 3 }])).toBe(1.01);
  });

  it("lanza un error si alguna cantidad es negativa", () => {
    const items = [
      { precio: 10, cantidad: 2 },
      { precio: 5, cantidad: -1 },
    ];
    expect(() => calcularTotal(items)).toThrowError(new Error("Cantidad inválida"));
  });

  it.each([-0.01, 1.01, Number.NaN])(
    "rechaza un descuento fuera del rango permitido: %s",
    (descuento) => {
      expect(() => calcularTotal([{ precio: 100, cantidad: 1, descuento }])).toThrowError(
        new Error("Descuento inválido"),
      );
    },
  );
});
