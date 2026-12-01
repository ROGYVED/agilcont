import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { Input } from "./input";

function CampoControlado({ type }: { type: "email" | "tel" }) {
  const [value, setValue] = useState("");
  return (
    <Input
      aria-label={type}
      type={type}
      value={value}
      onChange={(event) => setValue(event.target.value)}
    />
  );
}

describe("Input com máscaras", () => {
  it("formata telefone sem perder o estado controlado", () => {
    render(<CampoControlado type="tel" />);
    const input = screen.getByRole("textbox", { name: "tel" });

    fireEvent.change(input, { target: { value: "11991005085" } });

    expect(input).toHaveValue("(11) 99100-5085");
  });

  it("normaliza e-mail em minúsculas", () => {
    render(<CampoControlado type="email" />);
    const input = screen.getByRole("textbox", { name: "email" });

    fireEvent.change(input, { target: { value: "CONTATO@EMPRESA.COM.BR" } });

    expect(input).toHaveValue("contato@empresa.com.br");
    expect(input).toHaveAttribute("inputmode", "email");
    expect(input).toHaveAttribute("autocapitalize", "none");
  });

  it("define português do Brasil nos campos de data", () => {
    render(<Input aria-label="data" type="date" />);

    expect(screen.getByLabelText("data")).toHaveAttribute("lang", "pt-BR");
  });
});
