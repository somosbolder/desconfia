import { MissionRegistry, MissionRequirements } from "./MissionRegistry";

/** The HUD steps of each floor of a level, from floor 1 to 4. */
function floorSteps(prefix: string): (string[] | undefined)[] {
  return [1, 2, 3, 4].map((floor) =>
    MissionRegistry[`${prefix}andar_${floor}`]?.steps.map((step) => step.text),
  );
}

describe("mission steps", () => {
  it("name the Fase 1 terminals and the switch of floor 4", () => {
    expect(floorSteps("")).toEqual([
      ["Religar o terminal de Instrução", "Consertar o terminal de Instrução"],
      ["Religar o terminal de Evidência", "Consertar o terminal de Evidência"],
      [
        "Religar o terminal de Verificação",
        "Consertar o terminal de Verificação",
      ],
      [
        "Ligar o terminal de Supervisão",
        "Decidir o que fazer com o relatório da Sof-IA",
      ],
    ]);
  });

  it("name the Fase 2 terminals, the invader and the Supervisão", () => {
    expect(floorSteps("fase_2_")).toEqual([
      ["Religar o terminal de Contexto", "Consertar o terminal de Contexto"],
      ["Religar o terminal de Clareza", "Consertar o terminal de Clareza"],
      ["Religar o terminal de Protocolo", "Consertar o terminal de Protocolo"],
      [
        "Derrubar o invasor que desligou a Supervisão",
        "Decidir o que fazer com a linha do tempo da Sof-IA",
      ],
    ]);
  });

  it("asks one info key per step", () => {
    for (const { id, requiredInfos } of MissionRequirements) {
      expect(MissionRegistry[id]?.steps.map((step) => step.infoKey)).toEqual(
        requiredInfos,
      );
    }
  });
});
