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
- **12/11.** A VPS ganha os runners `contabo-desconfia-2` e `contabo-desconfia-3`, para que Branch policy e Docs policy não esperem atrás de CI e CD
- **12/11.** O CD Staging, que levava 5 minutos em 22/10, chega a 17. O build da imagem batia no teto de memória e ia para o swap. Os tetos sobem, e o build da imagem passa a usar cache no GHCR
- **07/12.** Os serviços migram do Coolify da VPS antiga para uma VPS nova. Os workflows voltam aos runners do GitHub, e o CD deixa de chamar o webhook do Coolify

## Como os runners da VPS antiga estavam montados

Esta seção descreve os runners como estavam de 07/10 a 07/12. Ela fica como referência para os runners próprios da VPS separada.

- São três runners, `contabo-desconfia`, `contabo-desconfia-2` e `contabo-desconfia-3`, todos com a label `desconfia`
- Estão registrados só no repositório `bolder42/desconfia`
- Rodam como serviços systemd, com o mesmo usuário `desconfia-runner`, sem sudo
- Dividem um Docker rootless próprio, então os jobs não enxergam os containers do Coolify e do Guardião
- Juntos usam no máximo 3 núcleos e 3 GB de memória no `desconfia-runners.slice`. O CI roda aqui, direto no runner
- Os containers do Docker rootless têm outro limite, de 3 núcleos e 4 GB, no `user-1002.slice`. O build da imagem do CD roda aqui
- O `desconfia.slice` e o `user.slice` têm `CPUWeight=50`, metade do peso padrão. Com a CPU cheia, o `system.slice`, onde roda a produção, fica com cerca de metade da CPU, e o CI divide o resto
- As sessões SSH de root também ficam no `user.slice` e perdem prioridade quando o CI estiver pesado
- Somados, os tetos de memória ficam em 7 GB. O `system.slice`, onde rodam o Coolify e a produção, tem `MemoryLow=1536M`. Se a memória faltar, o kernel tira do CI antes de tirar da produção
- Um job que bate no teto não falha. O kernel manda parte da memória dele para o swap, e o job fica mais lento

O preço dessa solução era a concentração. CI, deploy e homologação dividiam a mesma VPS, e se ela caísse os três paravam juntos. A manutenção do runner também era do time.

## A volta aos runners do GitHub

Em 07/12, os serviços saíram do Coolify da VPS antiga para uma VPS nova, que atualiza o front e o back sozinha quando o CD publica a imagem da branch. Os runners ficaram na VPS antiga, então os workflows passaram a rodar no `ubuntu-latest` do GitHub. Esses runners são cobrados da organização.

Os runners próprios vão voltar numa VPS separada, como previa a [#148](https://github.com/bolder42/desconfia/issues/148). A variable `RUNNER_LABELS` manda os jobs para eles. O passo a passo está em [Trocar de runner](./arquitetura.md#trocar-de-runner).
