# CI do DesconfIA no runner próprio

No fim de setembro, o GitHub Actions começou a recusar os jobs do repositório. O motivo era o billing da organização. Os runners hospedados pelo GitHub são cobrados, e a cobrança estava com problema. O CI e os dois CDs pararam de rodar.

Durante oito dias, de 29/09 a 07/10, o CI ficou desligado. Cada PR passou a ser verificado na máquina de quem abria, com o `make check` rodando typecheck, lint, build e test, e o resultado colado no corpo do PR. Funcionou, mas dependia de cada pessoa lembrar de rodar.

A saída foi manter o GitHub Actions e trocar só a máquina onde os jobs rodam. O GitHub não cobra por runner self-hosted, e já existia uma VPS na Contabo, a mesma do Coolify e do Guardião da Cultura. Em 07/10 o runner entrou no ar, e o CI voltou a ser a verificação dos PRs.

## Linha do tempo

- **29/09.** Os jobs são recusados e o CI é desligado no GitHub
- **30/09.** A verificação passa a ser local, com o `make check`, na [#74](https://github.com/bolder42/desconfia/pull/74)
- **07/10.** Os workflows passam a rodar no runner da VPS, na [#160](https://github.com/bolder42/desconfia/pull/160)
- **15/10.** O runner é renomeado de `contabo-iss` para `contabo-desconfia`, na [#186](https://github.com/bolder42/desconfia/issues/186)
- **12/11.** A fila do runner acumula CD Staging de commits antigos. Os workflows ganham `concurrency` e a variable `RUNNER_LABELS`, que manda os jobs a outro runner

## Como o runner está montado

- Registrado só no repositório `bolder42/desconfia`
- Roda como serviço systemd, com o usuário `desconfia-runner`, sem sudo
- Tem Docker rootless próprio, então os jobs não enxergam os containers do Coolify e do Guardião
- Usa no máximo 3 núcleos e 5 GB de memória, para não disputar a VPS com o resto

O preço dessa solução é a concentração. CI, deploy e homologação dividem a mesma VPS, e se ela cair os três param juntos. A manutenção do runner também passa a ser do time. Se o build começar a pesar na máquina, o plano da [#148](https://github.com/bolder42/desconfia/issues/148) é mover o runner para uma VPS só dele.

Se a VPS cair, a variable `RUNNER_LABELS` manda os jobs aos runners do GitHub até ela voltar. Esses runners são cobrados. O passo a passo está em [Trocar de runner](./arquitetura.md#trocar-de-runner).

Os comandos para ver logs e reiniciar o runner estão em [Runner do CI](./arquitetura.md#runner-do-ci).
