import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import {
  buildBenchmark,
  buildMetrics,
  buildTwoPhaseMetrics,
} from "@/lib/dashboard/fixtures";
import InstitutionDashboardPage from "./page";

const fetchMock = jest.fn();

/** jsdom has no fetch Response, so the mock answers with its shape. */
function respondWith(body: unknown, status = 200) {
  return { ok: status < 400, status, json: async () => body };
}

const METRICS = "/api/institution/dashboard/metrics";
const BENCHMARK = "/api/institution/dashboard/benchmark";

function pathOf(call: unknown[]): string {
  return new URL(call[0] as string, "http://localhost").pathname;
}

/** The metrics requests only. The comparison has its own mock below. */
function metricsCalls(): unknown[][] {
  return fetchMock.mock.calls.filter((call) => pathOf(call) === METRICS);
}

function requestedQuery(call: number): Record<string, string> {
  const url = new URL(metricsCalls()[call][0] as string, "http://localhost");
  return Object.fromEntries(url.searchParams);
}

/** Answers of the comparison, the next one first, then the default. */
let benchmarkAnswers: ReturnType<typeof respondWith>[] = [];

function pick(selectName: string, optionName: string | RegExp) {
  fireEvent.mouseDown(screen.getByRole("combobox", { name: selectName }));
  fireEvent.click(screen.getByRole("option", { name: optionName }));
}

const metricsMock = jest.fn();

beforeEach(() => {
  fetchMock.mockReset();
  metricsMock.mockReset();
  benchmarkAnswers = [];
  // The metrics answers stay on `metricsMock`, as before the comparison.
  fetchMock.mockImplementation((url: string) => {
    if (pathOf([url]) === BENCHMARK) {
      return Promise.resolve(
        benchmarkAnswers.shift() ?? respondWith(buildBenchmark()),
      );
    }
    return metricsMock(url);
  });
  global.fetch = fetchMock as unknown as typeof fetch;
});

describe("InstitutionDashboardPage", () => {
  it("shows a loading state until the metrics arrive", async () => {
    let resolve: (response: ReturnType<typeof respondWith>) => void = () => {};
    metricsMock.mockReturnValue(
      new Promise<ReturnType<typeof respondWith>>((r) => {
        resolve = r;
      }),
    );

    render(<InstitutionDashboardPage />);

    expect(screen.getByLabelText("Carregando indicadores")).toBeInTheDocument();
    await act(async () => resolve(respondWith(buildMetrics())));
    expect(
      screen.queryByLabelText("Carregando indicadores"),
    ).not.toBeInTheDocument();
  });

  it("shows the KPI cards, the challenges and the funnel", async () => {
    metricsMock.mockResolvedValue(respondWith(buildMetrics()));

    render(<InstitutionDashboardPage />);

    const players = await screen.findByRole("region", {
      name: "Jogadores únicos",
    });
    expect(within(players).getByText("42")).toBeInTheDocument();
    expect(
      within(players).getByText(/identificador anônimo/),
    ).toBeInTheDocument();

    const sessions = screen.getByRole("region", { name: "Sessões iniciadas" });
    expect(within(sessions).getByText("57")).toBeInTheDocument();

    const completion = screen.getByRole("region", {
      name: "Conclusão da Fase 1",
    });
    expect(within(completion).getByText("75%")).toBeInTheDocument();
    expect(
      within(completion).getByText("30 de 40 pessoas"),
    ).toBeInTheDocument();

    const retry = screen.getByRole("region", { name: "Jogadores com retry" });
    expect(within(retry).getByText("45%")).toBeInTheDocument();
    expect(within(retry).getByText("18 pessoas")).toBeInTheDocument();

    const table = screen.getByRole("table", {
      name: "Indicadores por desafio",
    });
    const rows = within(table).getAllByRole("rowheader");
    expect(rows.map((row) => row.textContent)).toEqual([
      "Reparo de InstruçãoF1-INSTR",
      "Reparo de EvidênciasF1-EVID",
      "Reparo de VerificaçãoF1-VERIF",
      "Decisão de SupervisãoF1-SUP",
    ]);

    const funnel = screen.getByRole("region", { name: "Funil" });
    expect(within(funnel).getByText("Início da Fase 1")).toBeInTheDocument();
    expect(within(funnel).getByText("(30)")).toBeInTheDocument();
    expect(screen.getByText(/Amostra de 42 jogadores/)).toBeInTheDocument();
  });

  it("shows one funnel per phase", async () => {
    metricsMock.mockResolvedValue(respondWith(buildTwoPhaseMetrics()));

    render(<InstitutionDashboardPage />);

    const phase2 = await screen.findByRole("region", {
      name: "Funil da Fase 2",
    });
    expect(within(phase2).getByText("Reparo de Contexto")).toBeInTheDocument();
    expect(within(phase2).getByText("(22)")).toBeInTheDocument();
    expect(
      within(phase2).queryByText("Reparo de Instrução"),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "Funil da Fase 1" }),
    ).toBeInTheDocument();
  });

  it("shows the boss and the tokens", async () => {
    metricsMock.mockResolvedValue(respondWith(buildTwoPhaseMetrics()));

    render(<InstitutionDashboardPage />);

    const boss = await screen.findByRole("region", {
      name: "Vitória contra o chefe da Fase 2",
    });
    expect(within(boss).getByText("80%")).toBeInTheDocument();
    expect(within(boss).getByText("12 de 15 pessoas")).toBeInTheDocument();
    const collected = screen.getByRole("region", {
      name: "Tokens coletados na Fase 2",
    });
    expect(within(collected).getByText("2,5")).toBeInTheDocument();
    const spent = screen.getByRole("region", {
      name: "Terminal de Supervisão ligado na Fase 2",
    });
    expect(within(spent).getByText("6")).toBeInTheDocument();
  });

  it("leaves the boss section out when no phase shown has one", async () => {
    metricsMock.mockResolvedValue(respondWith(buildMetrics()));

    render(<InstitutionDashboardPage />);

    await screen.findByRole("region", { name: "Tokens de IA" });
    expect(
      screen.queryByRole("region", { name: "Luta contra o chefe" }),
    ).toBeNull();
  });

  it("still opens with a back that does not send the new lists", async () => {
    const {
      funnels: _funnels,
      bosses: _bosses,
      tokens: _tokens,
      ...old
    } = buildMetrics();
    metricsMock.mockResolvedValue(respondWith(old));

    render(<InstitutionDashboardPage />);

    await screen.findByRole("region", { name: "Jogadores únicos" });
    for (const name of ["Funil", "Luta contra o chefe", "Tokens de IA"]) {
      expect(screen.queryByRole("region", { name })).toBeNull();
    }
    expect(
      screen.getByRole("region", { name: "Diagnóstico por desafio" }),
    ).toBeInTheDocument();
  });

  it("gives every indicator one line explaining its calculation", async () => {
    metricsMock.mockResolvedValue(respondWith(buildMetrics()));

    render(<InstitutionDashboardPage />);

    await screen.findByRole("region", { name: "Jogadores únicos" });
    for (const name of [
      "Jogadores únicos",
      "Sessões iniciadas",
      "Conclusão da Fase 1",
      "Jogadores com retry",
      "Tempo mediano da Fase 1",
    ]) {
      const card = screen.getByRole("region", { name });
      expect(card.querySelector("p.MuiTypography-caption")).not.toBeNull();
    }
    const table = screen.getByRole("region", {
      name: "Diagnóstico por desafio",
    });
    expect(within(table).getAllByRole("definition")).toHaveLength(7);
  });

  it("shows the training recommendations from the back", async () => {
    metricsMock.mockResolvedValue(respondWith(buildMetrics()));
    render(<InstitutionDashboardPage />);

    const section = await screen.findByRole("region", {
      name: "Recomendações de capacitação",
    });
    expect(
      within(section).getByRole("listitem", { name: "Reparo de Instrução" }),
    ).toBeInTheDocument();
  });

  it("shows the empty state when nobody played in the period", async () => {
    metricsMock.mockResolvedValue(
      respondWith(
        buildMetrics({
          sample: { players: 0, sessions: 0, insufficient: true, minimum: 10 },
        }),
      ),
    );

    render(<InstitutionDashboardPage />);

    expect(
      await screen.findByText("Nenhuma partida no período"),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "Jogadores únicos" }),
    ).toBeNull();
  });

  it("shows amostra insuficiente instead of the numbers", async () => {
    metricsMock.mockResolvedValue(
      respondWith(
        buildMetrics({
          sample: { players: 6, sessions: 7, insufficient: true, minimum: 10 },
        }),
      ),
    );

    render(<InstitutionDashboardPage />);

    expect(await screen.findByText("Amostra insuficiente")).toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "Jogadores únicos" }),
    ).toBeNull();
    expect(screen.queryByRole("table")).toBeNull();
    expect(screen.queryByText(/Amostra de 6/)).toBeNull();
  });

  it("shows an error with a retry that requests again", async () => {
    metricsMock.mockResolvedValueOnce(respondWith({}, 502));
    metricsMock.mockResolvedValueOnce(respondWith(buildMetrics()));

    render(<InstitutionDashboardPage />);

    expect(
      await screen.findByText("Não foi possível carregar os indicadores"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("combobox", { name: "Período" }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));

    expect(
      await screen.findByRole("region", { name: "Jogadores únicos" }),
    ).toBeInTheDocument();
    expect(metricsMock).toHaveBeenCalledTimes(2);
  });

  it("asks to log in again when the session ended", async () => {
    metricsMock.mockResolvedValue(respondWith({}, 401));

    render(<InstitutionDashboardPage />);

    expect(await screen.findByText("Sua sessão terminou")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Entrar de novo" }),
    ).toHaveAttribute("href", "/login?redirect=/institution");
  });

  it("requests the last 30 days of the whole institution by default", async () => {
    metricsMock.mockResolvedValue(respondWith(buildMetrics()));

    render(<InstitutionDashboardPage />);
    await screen.findByRole("region", { name: "Jogadores únicos" });

    const query = requestedQuery(0);
    expect(query).not.toHaveProperty("group");
    expect(query).not.toHaveProperty("institutionSlug");
    const days =
      (Date.parse(query.to) - Date.parse(query.from)) / (24 * 60 * 60 * 1000);
    expect(days).toBe(29);
  });

  it("requests again when the period changes", async () => {
    metricsMock.mockResolvedValue(respondWith(buildMetrics()));

    render(<InstitutionDashboardPage />);
    await screen.findByRole("region", { name: "Jogadores únicos" });

    pick("Período", "Últimos 7 dias");

    await waitFor(() => expect(metricsMock).toHaveBeenCalledTimes(2));
    const query = requestedQuery(1);
    const days =
      (Date.parse(query.to) - Date.parse(query.from)) / (24 * 60 * 60 * 1000);
    expect(days).toBe(6);
  });

  it("waits for a complete custom period before requesting", async () => {
    metricsMock.mockResolvedValue(respondWith(buildMetrics()));

    render(<InstitutionDashboardPage />);
    await screen.findByRole("region", { name: "Jogadores únicos" });

    pick("Período", "Personalizado");
    fireEvent.change(screen.getByLabelText("De"), {
      target: { value: "2026-11-01" },
    });
    expect(metricsMock).toHaveBeenCalledTimes(1);

    fireEvent.change(screen.getByLabelText("Até"), {
      target: { value: "2026-11-10" },
    });

    await waitFor(() => expect(metricsMock).toHaveBeenCalledTimes(2));
    expect(requestedQuery(1)).toEqual({ from: "2026-11-01", to: "2026-11-10" });
  });

  it("lists the groups of the response and requests again for one group", async () => {
    metricsMock.mockResolvedValueOnce(respondWith(buildMetrics()));
    metricsMock.mockResolvedValueOnce(
      respondWith(
        buildMetrics({
          filters: {
            from: "2026-10-20",
            to: "2026-11-18",
            group: "equipe-vendas",
            phase: null,
          },
          groups: [
            { groupSlug: "equipe-vendas", players: 25, insufficient: false },
          ],
        }),
      ),
    );

    render(<InstitutionDashboardPage />);
    await screen.findByRole("region", { name: "Jogadores únicos" });

    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Grupo" }));
    expect(
      screen.getByRole("option", {
        name: "rh-lideranca (amostra insuficiente)",
      }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("option", { name: "equipe-vendas" }));

    await waitFor(() => expect(metricsMock).toHaveBeenCalledTimes(2));
    expect(requestedQuery(1).group).toBe("equipe-vendas");

    await screen.findByRole("region", { name: "Jogadores únicos" });
    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Grupo" }));
    expect(
      screen.getByRole("option", {
        name: "rh-lideranca (amostra insuficiente)",
      }),
    ).toBeInTheDocument();
  });

  describe("retry comparison", () => {
    const sectionName = "Tentativas: sua instituição e o geral";

    it("shows the comparison next to the indicators, with the same filters", async () => {
      metricsMock.mockResolvedValue(respondWith(buildMetrics()));

      render(<InstitutionDashboardPage />);

      const section = await screen.findByRole("region", { name: sectionName });
      expect(
        await within(section).findByRole("article", {
          name: "Reparo de Instrução",
        }),
      ).toBeInTheDocument();
      const benchmarkCall = fetchMock.mock.calls.find(
        (call) => pathOf(call) === BENCHMARK,
      );
      const query = Object.fromEntries(
        new URL(benchmarkCall?.[0] as string, "http://localhost").searchParams,
      );
      expect(query).toEqual(requestedQuery(0));
    });

    it("keeps the indicators when the comparison fails, and retries it", async () => {
      metricsMock.mockResolvedValue(respondWith(buildMetrics()));
      benchmarkAnswers = [respondWith({}, 502)];

      render(<InstitutionDashboardPage />);

      expect(
        await screen.findByText("Não foi possível carregar a comparação."),
      ).toBeInTheDocument();
      expect(
        screen.getByRole("region", { name: "Jogadores únicos" }),
      ).toBeInTheDocument();

      fireEvent.click(
        screen.getByRole("button", { name: "Carregar a comparação de novo" }),
      );

      expect(
        await screen.findByRole("article", { name: "Reparo de Instrução" }),
      ).toBeInTheDocument();
      expect(metricsMock).toHaveBeenCalledTimes(1);
    });

    it("says there is nothing to compare when nobody of the institution played", async () => {
      metricsMock.mockResolvedValue(respondWith(buildMetrics()));
      benchmarkAnswers = [
        respondWith(
          buildBenchmark({ institution: { players: 0, insufficient: true } }),
        ),
      ];

      render(<InstitutionDashboardPage />);

      expect(
        await screen.findByText(/não há o que comparar/),
      ).toBeInTheDocument();
      expect(screen.queryByRole("article")).toBeNull();
    });
  });
});
