# JT Technology

> Software que resolve problemas reais de negócio: pensado com rigor, construído com engenharia sólida e feito para evoluir.

## Sumário

- [O problema que resolvemos](#o-problema-que-resolvemos)
- [O que o site faz](#o-que-o-site-faz)
- [Como funciona](#como-funciona)
- [Por que confiar](#por-que-confiar)

---

## O problema que resolvemos

Contratar software costuma virar uma caixa-preta: proposta genérica, arquitetura improvisada, prazo que não se sustenta e um sistema que nasce difícil de manter. A empresa paga por tecnologia e recebe retrabalho.

A JTT existe para inverter isso: entender o negócio antes da primeira linha de código, decidir arquitetura com clareza e entregar sistemas que continuam evoluindo depois do lançamento.

## O que o site faz

O site institucional apresenta a JTT em uma única página: posicionamento, serviços, processo de trabalho, cases, produtos e time. É a porta de entrada de quem quer conhecer a empresa antes de conversar.

![Página inicial do site da JTT](docs/assets/print-principal.png)

**Para quem procura um parceiro de tecnologia:**
- Entende o que a JTT faz: software sob medida, plataformas, integrações e soluções específicas.
- Vê o processo em cinco etapas, do entendimento à evolução.
- Conhece cases e produtos, sem métrica ou depoimento inventado.

**Para quem quer falar com a JTT:**
- Encontra o time e os canais de contato direto.

## Como funciona

1. A pessoa chega pelo topo, com o posicionamento da JTT.
2. Percorre serviços, processo, cases, produtos, diferenciais e time.
3. Chega ao contato e fala por email ou WhatsApp.

## Por que confiar

- Cases reais, sem número ou depoimento inventado.
- Engenharia focada no negócio, com arquitetura limpa e evolução de longo prazo.
- Contato direto com quem projeta e constrói.

## Publicação

Todo push em `main` passa pelo Forgejo Actions: [`.forgejo/workflows/deploy.yml`](.forgejo/workflows/deploy.yml) checa os tipos, compila e, se tudo passar, publica a imagem do [`Dockerfile`](Dockerfile) no registro de containers do Forgejo, com as tags `latest` e a do commit. A tag do commit é única: cada publicação cria uma versão nova do pacote, e é essa versão que dispara o webhook do Forgejo (evento `package`, configurado no nível da organização) que avisa o servidor da empresa. O servidor reage ao webhook e baixa a imagem, sem consultar o registro de tempos em tempos. O workflow não acessa o servidor. Ele também pode ser disparado manualmente, e o fim do log mostra o digest publicado.

Antes de publicar, o workflow roda `npm audit` (falha em vulnerabilidade alta ou crítica), checa os tipos e compila. Um segundo workflow, [`secret-scan.yml`](.forgejo/workflows/secret-scan.yml), procura segredos em todo push e pull request com o gitleaks e não usa nenhum secret.

A ordem do push importa: `latest` sobe primeiro e a tag do commit depois, porque é a tag nova que dispara o webhook e o servidor então baixa `latest`. Por isso, **uma execução vermelha exige conferir o `latest`**: se o push falhar entre as duas tags, `latest` já aponta para a imagem nova e o servidor não foi avisado. Compare o digest de `latest` com o da última tag de commit no registro, e rode o workflow de novo se forem diferentes.

| Nome | Tipo no repositório | Conteúdo |
|---|---|---|
| `REGISTRY_USERNAME` | Secret | Usuário do Forgejo que publica a imagem |
| `REGISTRY_TOKEN` | Secret | Token desse usuário com permissão de escrita em pacotes |
| `CI_DOCKER_HOST` | Variable (opcional) | Endereço do Docker usado pelo job. Padrão: `tcp://docker-in-docker:2375` |

A imagem escuta na porta 3000 e roda como o usuário 2200, com a raiz somente leitura (só `/app/.next/cache` precisa de escrita). `GMAIL_USER` e `GMAIL_APP_PASSWORD` são definidas no servidor, na execução do container, nunca no build.

## Acessar

[Acesse jttechnology.com.br](https://jttechnology.com.br).

---

<p>
  <img src="docs/assets/fundo-cinza-logo-circular.png" alt="JT Technology" width="120" align="left" />
  <br />
  <strong>JT Technology</strong><br />
  <em>Think Smarter. Build Better.</em>
</p>
