import { fireEvent, render, screen } from "@testing-library/react";
import { GroupSelect } from "./GroupSelect";

const options = [
  { groupSlug: "equipe-vendas", players: 25, insufficient: false },
  { groupSlug: "rh-lideranca", players: 6, insufficient: true },
];

describe("GroupSelect", () => {
  it("offers the whole institution and every group, flagging small ones", () => {
    render(<GroupSelect value="" onChange={jest.fn()} options={options} />);

    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Grupo" }));

    expect(
      screen.getByRole("option", { name: "Toda a instituição" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("option", { name: "equipe-vendas" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("option", {
        name: "rh-lideranca (amostra insuficiente)",
      }),
    ).toBeInTheDocument();
  });

  it("reports the picked group", () => {
    const onChange = jest.fn();
    render(<GroupSelect value="" onChange={onChange} options={options} />);

    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Grupo" }));
    fireEvent.click(screen.getByRole("option", { name: "equipe-vendas" }));

    expect(onChange).toHaveBeenCalledWith("equipe-vendas");
  });

  it("keeps a selected group that the options no longer list", () => {
    render(<GroupSelect value="equipe-ti" onChange={jest.fn()} options={[]} />);
    expect(screen.getByRole("combobox", { name: "Grupo" })).toHaveTextContent(
      "equipe-ti",
    );
  });
});
