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

  it("lanza un error si alguna cantidad es negativa", () => {
    const items = [
      { precio: 10, cantidad: 2 },
      { precio: 5, cantidad: -1 },
    ];
    expect(() => calcularTotal(items)).toThrowError(new Error("Cantidad inválida"));
  });

  it("acepta descuento en el límite inferior 0 sin alterar el precio", () => {
    expect(calcularTotal([{ precio: 1000, cantidad: 2, descuento: 0 }])).toBe(2000);
  });

  it("acepta descuento en el límite superior 1 (100% bonificado) devolviendo cero", () => {
    expect(calcularTotal([{ precio: 1500, cantidad: 3, descuento: 1 }])).toBe(0);
  });

  it("acepta cantidad igual a 0 en el límite sin lanzar error", () => {
    expect(calcularTotal([{ precio: 500, cantidad: 0 }])).toBe(0);
  });

  it("devuelve cero cuando el precio del producto es 0", () => {
    expect(calcularTotal([{ precio: 0, cantidad: 5 }])).toBe(0);
  });

  it("resuelve imprecisiones de punto flotante y redondea a dos decimales", () => {
    expect(
      calcularTotal([
        { precio: 0.1, cantidad: 1 },
        { precio: 0.2, cantidad: 1 },
      ])
    ).toBe(0.3);
    expect(calcularTotal([{ precio: 10.005, cantidad: 1 }])).toBe(10.01);
  });
});
